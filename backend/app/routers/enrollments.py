from datetime import date, datetime, timedelta, timezone
from io import BytesIO
from pathlib import Path
from typing import Optional
from urllib.parse import urlparse
import html
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.config import BACKEND_DIR, get_settings
from app.database import get_db
from app.email_service import send_confirmation_email
from app.github_checker import verify_github_submission
from app.models import Domain, Enrollment, Submission, TaskSubmission, User
from app.pdf_service import generate_certificate_pdf, generate_offer_letter_pdf
from app.routers.domains import serialize_domain
from app.schemas import (
    EnrollmentCreate,
    EnrollmentOut,
    SubmissionCreate,
    SubmissionOut,
    TaskSubmissionCreate,
    TaskSubmissionOut,
)

router = APIRouter(prefix="/api/enrollments", tags=["Enrollments"])

LINKEDIN_PROOFS_DIR = BACKEND_DIR / "uploads" / "linkedin_proofs"
ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
ALLOWED_CONTENT_TYPES = {"image/png", "image/jpeg", "image/jpg", "image/webp"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB


def _is_valid_linkedin_post_url(raw_url: str) -> bool:
    """Validate that a URL points to a real LinkedIn post/update or lnkd.in shortlink."""
    try:
        parsed = urlparse(raw_url)
    except Exception:
        return False
    if parsed.scheme not in ("http", "https"):
        return False
    host = (parsed.hostname or "").lower()
    path = (parsed.path or "").lower()
    if host == "linkedin.com" or host.endswith(".linkedin.com"):
        return path.startswith("/posts/") or path.startswith("/feed/update/")
    if host == "lnkd.in" or host.endswith(".lnkd.in"):
        return len(path.strip("/")) > 0
    return False


def _generate_enrollment_id(db: Session) -> str:
    year = date.today().year
    prefix = f"KR-OL-{year}-"
    existing = (
        db.query(Enrollment.enrollment_id)
        .filter(Enrollment.enrollment_id.like(f"{prefix}%"))
        .all()
    )
    max_seq = 0
    for (eid,) in existing:
        try:
            seq = int(eid.split("-")[-1])
            if seq > max_seq:
                max_seq = seq
        except (ValueError, IndexError):
            continue
    return f"{prefix}{max_seq + 1:04d}"


def required_tasks_for_duration(duration_days: int) -> int:
    """1-Month (30 days) = 5 core tasks; 3-Month (90 days) = 5 core + 1 Capstone/Major Project (6)."""
    return 6 if duration_days == 90 else 5


def compute_payment_state(enrollment: Enrollment) -> tuple[str, int, bool]:
    """Return (effective_payment_status, track_certificate_price, certificate_unlocked)."""
    cfg = get_settings()
    price = cfg.CERTIFICATE_PRICE_3M if enrollment.duration_days == 90 else cfg.CERTIFICATE_PRICE_1M
    stored = (enrollment.payment_status or "FREE").upper()
    if stored == "PAID":
        return "PAID", price, True
    if price > 0:
        return "PENDING", price, False
    return "FREE", price, True


def serialize_enrollment(enrollment: Enrollment) -> EnrollmentOut:
    latest = enrollment.submissions[0] if enrollment.submissions else None
    req_count = required_tasks_for_duration(enrollment.duration_days)
    task_subs = sorted(
        [t for t in (enrollment.task_submissions or []) if t.task_level <= req_count],
        key=lambda t: t.task_level,
    )
    verified_count = sum(1 for t in task_subs if t.status in ("AUTO_APPROVED", "APPROVED"))
    changes_count = sum(1 for t in task_subs if t.status == "CHANGES_REQUESTED")
    pay_status, cert_price, cert_unlocked = compute_payment_state(enrollment)
    domain_out = serialize_domain(enrollment.domain)
    domain_out.tasks = [t for t in domain_out.tasks if t.level <= req_count]
    return EnrollmentOut(
        id=enrollment.id,
        enrollment_id=enrollment.enrollment_id,
        duration_days=enrollment.duration_days,
        start_date=enrollment.start_date,
        end_date=enrollment.end_date,
        status=enrollment.status,
        certificate_id=enrollment.certificate_id,
        certificate_issued_at=enrollment.certificate_issued_at,
        payment_status=pay_status,
        certificate_price=cert_price,
        certificate_unlocked=cert_unlocked,
        admin_feedback=enrollment.admin_feedback,
        linkedin_shared=bool(enrollment.linkedin_shared),
        linkedin_status=enrollment.linkedin_status or "pending",
        linkedin_post_url=enrollment.linkedin_post_url,
        linkedin_screenshot_path=enrollment.linkedin_screenshot_path,
        linkedin_submitted_at=enrollment.linkedin_submitted_at,
        created_at=enrollment.created_at,
        updated_at=enrollment.updated_at,
        domain=domain_out,
        latest_submission=SubmissionOut.model_validate(latest) if latest else None,
        submission_count=len(enrollment.submissions),
        task_submissions=[TaskSubmissionOut.model_validate(t) for t in task_subs],
        required_tasks_count=req_count,
        verified_tasks_count=verified_count,
        submitted_tasks_count=len(task_subs),
        changes_requested_count=changes_count,
    )


def _get_authorized_enrollment(
    enrollment_id: int, current_user: User, db: Session
) -> Enrollment:
    enrollment = (
        db.query(Enrollment)
        .options(
            joinedload(Enrollment.user),
            joinedload(Enrollment.domain).joinedload(Domain.tasks),
            joinedload(Enrollment.submissions),
            joinedload(Enrollment.task_submissions),
        )
        .filter(Enrollment.id == enrollment_id)
        .first()
    )
    if not enrollment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Enrollment not found."
        )
    if enrollment.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this enrollment.",
        )
    return enrollment


@router.get("/me", response_model=list[EnrollmentOut])
def get_my_enrollments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    enrollments = (
        db.query(Enrollment)
        .options(
            joinedload(Enrollment.domain).joinedload(Domain.tasks),
            joinedload(Enrollment.submissions),
            joinedload(Enrollment.task_submissions),
        )
        .filter(Enrollment.user_id == current_user.id)
        .order_by(Enrollment.created_at.desc())
        .all()
    )
    return [serialize_enrollment(e) for e in enrollments]


@router.post("", response_model=EnrollmentOut, status_code=status.HTTP_201_CREATED)
def apply_for_internship(
    payload: EnrollmentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    domain = (
        db.query(Domain)
        .options(joinedload(Domain.tasks))
        .filter(Domain.id == payload.domain_id)
        .first()
    )
    if not domain:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected domain does not exist.",
        )

    existing_active = (
        db.query(Enrollment)
        .filter(
            Enrollment.user_id == current_user.id,
            Enrollment.domain_id == payload.domain_id,
            Enrollment.status.in_(["enrolled", "submitted", "rejected", "approved"]),
        )
        .first()
    )
    if existing_active:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"You are already enrolled in {domain.title}. Open it from your workspace.",
        )

    duration_days = 30
    start_date = date.today()
    end_date = start_date + timedelta(days=duration_days)
    enrollment = Enrollment(
        enrollment_id=_generate_enrollment_id(db),
        user_id=current_user.id,
        domain_id=domain.id,
        duration_days=duration_days,
        start_date=start_date,
        end_date=end_date,
        status="enrolled",
        linkedin_shared=False,
        linkedin_status="pending",
    )
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)

    send_confirmation_email(
        to_email=current_user.email,
        student_name=current_user.name,
        mobile_number=current_user.mobile_number or "Not provided",
        domain_title=domain.title,
        duration_days=enrollment.duration_days,
        enrollment_id=enrollment.enrollment_id,
        start_date=enrollment.start_date,
        end_date=enrollment.end_date,
    )

    full = _get_authorized_enrollment(enrollment.id, current_user, db)
    return serialize_enrollment(full)


@router.post("/{enrollment_id}/linkedin-proof", response_model=EnrollmentOut)
async def upload_linkedin_proof(
    enrollment_id: int,
    screenshot: UploadFile = File(...),
    post_url: Optional[str] = Form(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    enrollment = _get_authorized_enrollment(enrollment_id, current_user, db)
    if enrollment.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the enrolled student can upload LinkedIn proof.",
        )

    original_name = screenshot.filename or ""
    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload a PNG, JPG, JPEG, or WEBP image screenshot.",
        )
    if screenshot.content_type and screenshot.content_type.lower() not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image file type. Allowed: PNG, JPG, JPEG, WEBP.",
        )

    clean_url = (post_url or "").strip()
    if not clean_url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="LinkedIn Post URL is required to unlock your tasks.",
        )
    if not _is_valid_linkedin_post_url(clean_url):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Please enter a valid LinkedIn post URL containing "
                "linkedin.com/posts/, linkedin.com/feed/update/, or lnkd.in/."
            ),
        )

    contents = await screenshot.read()
    if not contents:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded screenshot file is empty.",
        )
    if len(contents) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Screenshot must be smaller than 5 MB.",
        )

    LINKEDIN_PROOFS_DIR.mkdir(parents=True, exist_ok=True)
    safe_filename = f"{enrollment.enrollment_id}_{uuid.uuid4().hex[:10]}{ext}"
    target_path = LINKEDIN_PROOFS_DIR / safe_filename
    target_path.write_bytes(contents)

    # Remove previous uploaded screenshot if replacing
    if enrollment.linkedin_screenshot_path and enrollment.linkedin_screenshot_path.startswith(
        "/uploads/linkedin_proofs/"
    ):
        old_name = Path(enrollment.linkedin_screenshot_path).name
        old_file = LINKEDIN_PROOFS_DIR / old_name
        if old_file.is_file() and old_file != target_path:
            try:
                old_file.unlink()
            except OSError:
                pass

    enrollment.linkedin_shared = True
    enrollment.linkedin_status = "submitted"
    enrollment.linkedin_post_url = clean_url
    enrollment.linkedin_screenshot_path = f"/uploads/linkedin_proofs/{safe_filename}"
    enrollment.linkedin_submitted_at = datetime.now(timezone.utc)
    db.commit()

    refreshed = _get_authorized_enrollment(enrollment.id, current_user, db)
    return serialize_enrollment(refreshed)


@router.post("/{enrollment_id}/tasks/{task_level}/submit", response_model=EnrollmentOut)
def submit_single_task(
    enrollment_id: int,
    task_level: int,
    payload: TaskSubmissionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Submit or resubmit an individual milestone task (1-5 for 1-Month, 1-6 for 3-Month) with automated GitHub verification."""
    enrollment = _get_authorized_enrollment(enrollment_id, current_user, db)
    if enrollment.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the enrolled student can submit task proof.",
        )
    max_level = required_tasks_for_duration(enrollment.duration_days)
    if task_level < 1 or task_level > max_level:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Task level must be between 1 and {max_level} for your {enrollment.duration_days}-day track.",
        )
    if not enrollment.linkedin_shared:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please share your Offer Letter on LinkedIn and upload your screenshot first to unlock tasks.",
        )
    if enrollment.status == "approved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This internship is already approved and certified.",
        )

    existing_task = (
        db.query(TaskSubmission)
        .filter(
            TaskSubmission.enrollment_id == enrollment.id,
            TaskSubmission.task_level == task_level,
        )
        .first()
    )
    if existing_task and existing_task.status == "APPROVED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Task {task_level} has already been approved by an administrator.",
        )

    result = verify_github_submission(
        db,
        enrollment_id=enrollment.id,
        user_id=current_user.id,
        task_level=task_level,
        github_url=payload.github_url,
    )
    now = datetime.now(timezone.utc)

    if existing_task:
        existing_task.github_url = payload.github_url
        existing_task.normalized_repo = result["normalized_repo"]
        existing_task.demo_url = payload.demo_url
        existing_task.linkedin_url = payload.linkedin_url
        existing_task.summary = payload.summary
        existing_task.status = result["status"]
        existing_task.verification_reason = result["reason"]
        existing_task.repo_metadata = result["metadata"]
        existing_task.checked_at = now
        existing_task.submitted_at = now
    else:
        db.add(
            TaskSubmission(
                enrollment_id=enrollment.id,
                task_level=task_level,
                github_url=payload.github_url,
                normalized_repo=result["normalized_repo"],
                demo_url=payload.demo_url,
                linkedin_url=payload.linkedin_url,
                summary=payload.summary,
                status=result["status"],
                verification_reason=result["reason"],
                repo_metadata=result["metadata"],
                checked_at=now,
                submitted_at=now,
            )
        )

    if enrollment.status in ("enrolled", "rejected"):
        enrollment.status = "submitted"
        enrollment.admin_feedback = None

    db.commit()
    refreshed = _get_authorized_enrollment(enrollment.id, current_user, db)
    return serialize_enrollment(refreshed)


@router.post("/{enrollment_id}/submit", response_model=EnrollmentOut)
def submit_tasks(
    enrollment_id: int,
    payload: SubmissionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    enrollment = _get_authorized_enrollment(enrollment_id, current_user, db)
    if enrollment.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the enrolled student can submit task proof.",
        )
    if not enrollment.linkedin_shared:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please share your Offer Letter on LinkedIn and upload your screenshot first to unlock tasks.",
        )
    if enrollment.status == "approved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This internship is already approved and certified.",
        )

    submission = Submission(
        enrollment_id=enrollment.id,
        github_url=payload.github_url,
        demo_url=payload.demo_url,
        notes=payload.notes,
    )
    db.add(submission)
    enrollment.status = "submitted"
    enrollment.admin_feedback = None
    db.commit()

    refreshed = _get_authorized_enrollment(enrollment.id, current_user, db)
    return serialize_enrollment(refreshed)


@router.get("/{enrollment_id}/offer-letter")
def download_offer_letter(
    enrollment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    enrollment = _get_authorized_enrollment(enrollment_id, current_user, db)
    pdf_buffer = generate_offer_letter_pdf(
        enrollment_id=enrollment.enrollment_id,
        student_name=enrollment.user.name,
        student_email=enrollment.user.email,
        college_name=enrollment.user.college_name,
        domain_title=enrollment.domain.title,
        duration_days=enrollment.duration_days,
        start_date=enrollment.start_date,
        end_date=enrollment.end_date,
        issue_date=enrollment.created_at.date() if enrollment.created_at else date.today(),
    )
    filename = f"Korenta_Offer_Letter_{enrollment.enrollment_id}.pdf"
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{enrollment_id}/certificate")
def download_certificate(
    enrollment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    enrollment = _get_authorized_enrollment(enrollment_id, current_user, db)
    if enrollment.status != "approved" or not enrollment.certificate_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Certificate is available only after your submission is approved.",
        )

    pay_status, cert_price, cert_unlocked = compute_payment_state(enrollment)
    if current_user.role != "admin" and not cert_unlocked:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=f"Locked - ₹{cert_price} required to unlock certificate (payment_status: {pay_status}).",
        )

    issue_date = (
        enrollment.certificate_issued_at.date()
        if enrollment.certificate_issued_at
        else date.today()
    )
    pdf_buffer = generate_certificate_pdf(
        certificate_id=enrollment.certificate_id,
        enrollment_id=enrollment.enrollment_id,
        student_name=enrollment.user.name,
        college_name=enrollment.user.college_name,
        domain_title=enrollment.domain.title,
        duration_days=enrollment.duration_days,
        start_date=enrollment.start_date,
        end_date=enrollment.end_date,
        issue_date=issue_date,
    )
    filename = f"Korenta_Certificate_{enrollment.certificate_id}.pdf"
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{enrollment_id}/report-template")
def download_report_template(
    enrollment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Download an editable, college-submission-ready Internship Report Template (.doc)."""
    enrollment = _get_authorized_enrollment(enrollment_id, current_user, db)
    u = enrollment.user
    d = enrollment.domain
    duration_label = (
        "3 Months (90 Days)"
        if enrollment.duration_days == 90
        else "1 Month (30 Days)"
        if enrollment.duration_days == 30
        else f"{enrollment.duration_days} Days"
    )
    latest_sub = enrollment.submissions[0] if enrollment.submissions else None
    esc = html.escape

    req_count = required_tasks_for_duration(enrollment.duration_days)
    scoped_tasks = [t for t in sorted(d.tasks, key=lambda x: x.level) if t.level <= req_count]
    tasks_html = "".join(
        f"""
        <h3>Task {t.level}: {esc(t.title)}</h3>
        <p><strong>Objective:</strong> {esc(t.description)}</p>
        <p><strong>Deliverables:</strong> {esc(t.deliverables)}</p>
        <p><strong>My Implementation Summary:</strong> [Describe architecture, tools used, key challenges solved, and outcomes here.]</p>
        <p><strong>Screenshots / Output Links:</strong> [Paste screenshots or GitHub folder link here.]</p>
        <hr style="border:none;border-top:1px solid #e2e8f0;margin:14px 0;" />
        """
        for t in scoped_tasks
    )

    doc_html = f"""<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Internship Report - {esc(d.title)}</title>
<style>
  body {{ font-family: Calibri, Arial, sans-serif; color: #0B1120; line-height: 1.55; margin: 36px; }}
  h1 {{ font-size: 22pt; color: #0B1120; margin-bottom: 4px; }}
  h2 {{ font-size: 14pt; color: #059669; border-bottom: 2px solid #10B981; padding-bottom: 4px; margin-top: 24px; }}
  h3 {{ font-size: 11.5pt; color: #0B1120; margin-bottom: 4px; }}
  table {{ width: 100%; border-collapse: collapse; margin: 14px 0; }}
  td, th {{ border: 1px solid #cbd5e1; padding: 8px 10px; font-size: 10.5pt; text-align: left; }}
  th {{ background: #ecfdf5; color: #047857; width: 32%; }}
</style>
</head>
<body>
  <div style="text-align:center;margin-bottom:28px;">
    <p style="font-size:10pt;font-weight:bold;color:#059669;letter-spacing:1.5px;margin:0;">KORENTA TECHNOLOGIES &bull; VERIFIED VIRTUAL INTERNSHIP</p>
    <h1>VIRTUAL INTERNSHIP REPORT</h1>
    <p style="font-size:13pt;color:#334155;margin-top:4px;"><strong>{esc(d.title)}</strong></p>
    <p style="font-size:10.5pt;color:#64748b;">Submitted in partial fulfillment of academic internship requirements</p>
  </div>

  <h2>1. Student &amp; Internship Details</h2>
  <table>
    <tr><th>Student Name</th><td>{esc(u.name)}</td></tr>
    <tr><th>University Roll No. / USN</th><td>[Enter Roll No. / Registration ID]</td></tr>
    <tr><th>College / University</th><td>{esc(u.college_name)}</td></tr>
    <tr><th>Degree &amp; Branch</th><td>{esc(u.degree_branch or '[Enter Degree & Branch]')}</td></tr>
    <tr><th>Year / Semester</th><td>{esc(u.year_semester or '[Enter Year / Semester]')}</td></tr>
    <tr><th>Email &amp; Mobile</th><td>{esc(u.email)} | {esc(u.mobile_number or '[Enter Mobile]')}</td></tr>
    <tr><th>Organization</th><td>Korenta Technologies (support@korenta.online | www.korenta.online)</td></tr>
    <tr><th>Internship Domain</th><td>{esc(d.title)}</td></tr>
    <tr><th>Reference / Enrollment ID</th><td>{esc(enrollment.enrollment_id)}</td></tr>
    <tr><th>Duration &amp; Dates</th><td>{esc(duration_label)} ({enrollment.start_date.strftime('%d %b %Y')} to {enrollment.end_date.strftime('%d %b %Y')})</td></tr>
    <tr><th>Verified Certificate ID</th><td>{esc(enrollment.certificate_id or '[Pending Approval]')}</td></tr>
    <tr><th>GitHub Repository URL</th><td>{esc(latest_sub.github_url if latest_sub else '[Paste GitHub Repo URL]')}</td></tr>
    <tr><th>Live Demo / Drive Link</th><td>{esc(latest_sub.demo_url if latest_sub else '[Paste Live Demo URL]')}</td></tr>
  </table>

  <h2>2. Executive Summary &amp; Learning Objectives</h2>
  <p>This report documents the hands-on project work completed during my {esc(duration_label)} virtual internship in <strong>{esc(d.title)}</strong> at <strong>Korenta Technologies</strong>. Over the course of the program, I completed {req_count} structured milestone tasks covering practical skills such as {esc(d.skills.replace(',', ', '))}.</p>

  <h2>3. Completed Milestone Tasks (Task 1 to Task {req_count})</h2>
  {tasks_html}

  <h2>4. Key Learnings &amp; Outcomes</h2>
  <ul>
    <li>[Key technical skill #1 gained during the internship]</li>
    <li>[Key tool, framework, or deployment workflow mastered]</li>
    <li>[Major challenge encountered and how you solved it]</li>
  </ul>

  <h2>5. Student Declaration</h2>
  <p>I hereby declare that the project work and documentation presented in this internship report are my original work completed under the <strong>Korenta Technologies</strong> virtual internship program.</p>

  <table style="border:none;margin-top:34px;">
    <tr>
      <td style="border:none;width:50%;"><strong>Student Signature:</strong> ______________________<br/><br/>{esc(u.name)}</td>
      <td style="border:none;width:50%;text-align:right;"><strong>Faculty Guide Signature:</strong> ______________________<br/><br/>Department of {esc(u.degree_branch or '[Branch]')}</td>
    </tr>
  </table>
</body>
</html>"""

    filename = f"Korenta_Internship_Report_Template_{enrollment.enrollment_id}.doc"
    return StreamingResponse(
        BytesIO(doc_html.encode("utf-8")),
        media_type="application/msword",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
