"""Lightweight automated GitHub repository verification for CodeMint task submissions."""
from __future__ import annotations

import json
import re
from typing import Optional
from urllib.parse import urlparse

import httpx
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import Enrollment, Submission, TaskSubmission

RESERVED_OWNERS = {
    "about",
    "apps",
    "collections",
    "contact",
    "explore",
    "features",
    "issues",
    "join",
    "login",
    "marketplace",
    "new",
    "notifications",
    "orgs",
    "pricing",
    "pulls",
    "search",
    "security",
    "settings",
    "sponsors",
    "topics",
    "trending",
}

REPO_NAME_RE = re.compile(r"^[A-Za-z0-9_.-]+$")
OWNER_NAME_RE = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$")


def parse_github_repo(url: str) -> Optional[tuple[str, str]]:
    """Extract (owner, repo) from a GitHub repository URL, or None if invalid."""
    if not url:
        return None
    raw = url.strip()
    if not (raw.startswith("http://") or raw.startswith("https://")):
        return None

    parsed = urlparse(raw)
    host = (parsed.netloc or "").lower()
    if host.startswith("www."):
        host = host[4:]
    if host != "github.com":
        return None

    parts = [p for p in (parsed.path or "").split("/") if p]
    if len(parts) < 2:
        return None

    owner = parts[0].strip()
    repo = parts[1].strip()
    if repo.endswith(".git"):
        repo = repo[:-4]

    if owner.lower() in RESERVED_OWNERS or not owner or not repo:
        return None
    if not OWNER_NAME_RE.match(owner) or not REPO_NAME_RE.match(repo):
        return None
    if repo in (".", ".."):
        return None

    return owner, repo


def normalize_github_repo(url: str) -> Optional[str]:
    parsed = parse_github_repo(url)
    if not parsed:
        return None
    owner, repo = parsed
    return f"{owner.lower()}/{repo.lower()}"


def _is_duplicate_repo(
    db: Session,
    normalized_repo: str,
    current_user_id: int,
    current_enrollment_id: int,
    current_task_level: int,
) -> bool:
    """Return True if another student already submitted this exact normalized GitHub repo."""
    # Check structured task submissions from other students
    dup_task = (
        db.query(TaskSubmission)
        .join(Enrollment, TaskSubmission.enrollment_id == Enrollment.id)
        .filter(
            TaskSubmission.normalized_repo == normalized_repo,
            Enrollment.user_id != current_user_id,
        )
        .first()
    )
    if dup_task:
        return True

    # Also check legacy whole-enrollment submissions from other students
    legacy_rows = (
        db.query(Submission.github_url)
        .join(Enrollment, Submission.enrollment_id == Enrollment.id)
        .filter(Enrollment.user_id != current_user_id)
        .all()
    )
    for (legacy_url,) in legacy_rows:
        if normalize_github_repo(legacy_url or "") == normalized_repo:
            return True

    return False


def verify_github_submission(
    db: Session,
    *,
    enrollment_id: int,
    user_id: int,
    task_level: int,
    github_url: str,
) -> dict:
    """
    Validate a submitted GitHub repository URL and return:
      {
        "status": "AUTO_APPROVED" | "CHANGES_REQUESTED" | "SUBMITTED",
        "reason": str,
        "normalized_repo": Optional[str],
        "metadata": Optional[str],
      }
    """
    parsed = parse_github_repo(github_url)
    if not parsed:
        return {
            "status": "CHANGES_REQUESTED",
            "reason": (
                "Invalid GitHub repository URL. Please provide a direct public repo link "
                "like https://github.com/username/project-name."
            ),
            "normalized_repo": None,
            "metadata": None,
        }

    owner, repo = parsed
    normalized = f"{owner.lower()}/{repo.lower()}"

    if _is_duplicate_repo(db, normalized, user_id, enrollment_id, task_level):
        return {
            "status": "CHANGES_REQUESTED",
            "reason": (
                f"Duplicate link detected: repository '{owner}/{repo}' has already been "
                "submitted by another student. Please submit your own original repository."
            ),
            "normalized_repo": normalized,
            "metadata": None,
        }

    settings = get_settings()
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "CodeMint-Task-Verifier/1.0",
    }
    if settings.GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {settings.GITHUB_TOKEN}"

    repo_api_url = f"https://api.github.com/repos/{owner}/{repo}"
    contents_api_url = f"https://api.github.com/repos/{owner}/{repo}/contents"

    try:
        with httpx.Client(timeout=6.0, follow_redirects=True) as client:
            resp = client.get(repo_api_url, headers=headers)

            if resp.status_code == 404:
                return {
                    "status": "CHANGES_REQUESTED",
                    "reason": (
                        f"Repository '{owner}/{repo}' was not found or is private (HTTP 404). "
                        "Make sure the repository exists and its visibility is set to Public."
                    ),
                    "normalized_repo": normalized,
                    "metadata": None,
                }

            if resp.status_code in (403, 429):
                return {
                    "status": "SUBMITTED",
                    "reason": (
                        "Submitted successfully! GitHub API rate limit was reached, so this task "
                        "is queued for quick manual verification."
                    ),
                    "normalized_repo": normalized,
                    "metadata": None,
                }

            if resp.status_code >= 500 or resp.status_code != 200:
                return {
                    "status": "SUBMITTED",
                    "reason": (
                        f"Submitted successfully! GitHub returned HTTP {resp.status_code}, "
                        "so this task is queued for manual review."
                    ),
                    "normalized_repo": normalized,
                    "metadata": None,
                }

            data = resp.json()
            if data.get("private"):
                return {
                    "status": "CHANGES_REQUESTED",
                    "reason": (
                        f"Repository '{owner}/{repo}' is private. "
                        "Please switch it to Public so reviewers can inspect your work."
                    ),
                    "normalized_repo": normalized,
                    "metadata": None,
                }

            size_kb = int(data.get("size") or 0)
            is_empty = False
            if size_kb == 0:
                c_resp = client.get(contents_api_url, headers=headers)
                if c_resp.status_code in (404, 409):
                    is_empty = True
                elif c_resp.status_code == 200:
                    c_json = c_resp.json()
                    if isinstance(c_json, list) and len(c_json) == 0:
                        is_empty = True

            if is_empty:
                return {
                    "status": "CHANGES_REQUESTED",
                    "reason": (
                        f"Repository '{owner}/{repo}' appears to be empty (no files/commits found). "
                        "Please push your project code and README before resubmitting."
                    ),
                    "normalized_repo": normalized,
                    "metadata": json.dumps({"size_kb": size_kb, "empty": True}),
                }

            meta = {
                "full_name": data.get("full_name", f"{owner}/{repo}"),
                "size_kb": size_kb,
                "default_branch": data.get("default_branch"),
                "language": data.get("language"),
                "stars": data.get("stargazers_count", 0),
                "pushed_at": data.get("pushed_at"),
            }
            return {
                "status": "AUTO_APPROVED",
                "reason": (
                    f"Auto-approved: '{meta['full_name']}' is public, reachable, non-empty, "
                    "and unique."
                ),
                "normalized_repo": normalized,
                "metadata": json.dumps(meta),
            }

    except (httpx.TimeoutException, httpx.RequestError):
        return {
            "status": "SUBMITTED",
            "reason": (
                "Submitted successfully! Automated GitHub check timed out, so this task is "
                "queued for manual verification."
            ),
            "normalized_repo": normalized,
            "metadata": None,
        }
