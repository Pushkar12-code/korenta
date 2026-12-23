"""Brevo transactional email service with SMTP and safe console-log fallbacks.

Primary transport: Brevo REST API (https://api.brevo.com/v3/smtp/email) using
the BREVO_API_KEY environment variable (never hardcoded).
"""
from __future__ import annotations

from datetime import date
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import html
import logging
import os
import smtplib

import httpx

from app.config import get_settings
from app.utils import build_linkedin_add_cert_url

logger = logging.getLogger("korenta.email")

BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email"
SENDER_EMAIL = "support@korenta.online"
SENDER_NAME = "Korenta Technologies"
PUBLIC_FALLBACK_ORIGIN = "https://www.korenta.online"


def format_duration_label(duration_days: int) -> str:
    if duration_days == 90:
        return "3 Months (90 Days)"
    if duration_days == 30:
        return "1 Month (30 Days)"
    return f"{duration_days} Days"


def _public_origin() -> str:
    settings = get_settings()
    origin = (settings.FRONTEND_URL or "").strip().rstrip("/")
    if (
        not origin
        or "codemint-frontend-eight.vercel.app" in origin
        or "korenta.vercel.app" in origin
    ):
        return PUBLIC_FALLBACK_ORIGIN
    return origin


def _escape(val: str) -> str:
    return html.escape(str(val or ""))


def _render_email_shell(
    *,
    badge_text: str,
    badge_bg: str = "#ecfdf5",
    badge_border: str = "#10b981",
    badge_color: str = "#047857",
    heading: str,
    inner_html: str,
) -> str:
    settings = get_settings()
    return f"""<!doctype html>
<html>
  <body style="margin:0;padding:0;background-color:#f8fafc;font-family:Inter,Arial,Helvetica,sans-serif;color:#0b1120;">
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="padding:32px 16px;background-color:#f8fafc;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" role="presentation" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background:#0b1120;padding:24px 32px;border-bottom:4px solid #10b981;">
                <span style="font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-0.02em;">Koren<span style="color:#10b981;">ta</span></span>
                <span style="font-size:11px;font-weight:700;color:#cbd5e1;letter-spacing:0.12em;margin-left:8px;">TECHNOLOGIES</span>
                <div style="font-size:12px;color:#94a3b8;margin-top:4px;">{_escape(settings.TAGLINE)}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <div style="display:inline-block;background:{badge_bg};border:1px solid {badge_border};color:{badge_color};font-size:11px;font-weight:700;padding:4px 12px;border-radius:999px;text-transform:uppercase;letter-spacing:0.06em;">
                  {_escape(badge_text)}
                </div>
                <h1 style="font-size:22px;font-weight:800;color:#0b1120;margin:16px 0 10px;line-height:1.3;">
                  {_escape(heading)}
                </h1>
                {inner_html}
                <p style="font-size:13px;line-height:1.6;color:#334155;margin:28px 0 0;">
                  Best Regards,<br/>
                  <strong>{_escape(settings.FOUNDER_NAME)}</strong><br/>
                  <span style="color:#64748b;">{_escape(settings.FOUNDER_TITLE)}</span>
                </p>
              </td>
            </tr>
            <tr>
              <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 32px;font-size:11px;color:#64748b;text-align:center;">
                {_escape(SENDER_NAME)} &bull; <a href="mailto:{SENDER_EMAIL}" style="color:#059669;text-decoration:none;font-weight:600;">{SENDER_EMAIL}</a> &bull; www.korenta.online
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>"""


def send_brevo_email(
    *,
    to_email: str,
    to_name: str,
    subject: str,
    html_body: str,
    plain_text: str,
) -> dict:
    """Send a transactional email via Brevo REST API, falling back to SMTP or console logging."""
    settings = get_settings()
    api_key = (os.getenv("BREVO_API_KEY") or settings.BREVO_API_KEY or "").strip()
    sender_email = SENDER_EMAIL
    sender_name = SENDER_NAME

    if api_key:
        payload = {
            "sender": {"name": sender_name, "email": sender_email},
            "replyTo": {"name": sender_name, "email": sender_email},
            "to": [{"email": to_email, "name": to_name or to_email}],
            "subject": subject,
            "htmlContent": html_body,
            "textContent": plain_text,
        }
        headers = {
            "api-key": api_key,
            "accept": "application/json",
            "content-type": "application/json",
        }
        try:
            with httpx.Client(timeout=15.0) as client:
                resp = client.post(BREVO_ENDPOINT, json=payload, headers=headers)
            if 200 <= resp.status_code < 300:
                message_id = None
                try:
                    message_id = resp.json().get("messageId")
                except Exception:
                    pass
                logger.info("Brevo email sent to %s (messageId=%s)", to_email, message_id)
                return {
                    "sent": True,
                    "mode": "brevo",
                    "subject": subject,
                    "message_id": message_id,
                }
            logger.warning(
                "Brevo API error %s for %s: %s",
                resp.status_code,
                to_email,
                resp.text[:300],
            )
            return {
                "sent": False,
                "mode": "brevo_error",
                "status_code": resp.status_code,
                "error": resp.text[:300],
            }
        except Exception as exc:
            logger.warning("Brevo request failed for %s: %s", to_email, exc)
            return {"sent": False, "mode": "brevo_error", "error": str(exc)}

    # Secondary fallback: SMTP if configured
    if settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASS:
        from_email = settings.SMTP_FROM_EMAIL or sender_email
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"{sender_name} <{from_email}>"
        msg["Reply-To"] = sender_email
        msg["To"] = to_email
        msg.attach(MIMEText(plain_text, "plain", "utf-8"))
        msg.attach(MIMEText(html_body, "html", "utf-8"))
        try:
            if settings.SMTP_PORT == 465:
                with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
                    server.login(settings.SMTP_USER, settings.SMTP_PASS)
                    server.sendmail(from_email, [to_email], msg.as_string())
            else:
                with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
                    server.starttls()
                    server.login(settings.SMTP_USER, settings.SMTP_PASS)
                    server.sendmail(from_email, [to_email], msg.as_string())
            logger.info("SMTP email sent to %s", to_email)
            return {"sent": True, "mode": "smtp", "subject": subject}
        except Exception as exc:
            logger.warning("SMTP send failed for %s: %s", to_email, exc)
            return {"sent": False, "mode": "console_fallback", "error": str(exc)}

    # Safe console fallback for local dev/tests when BREVO_API_KEY is unset
    print("=" * 68)
    print("[Korenta Email Console Fallback — BREVO_API_KEY not configured]")
    print(f"From: {sender_name} <{sender_email}> | Reply-To: {sender_email}")
    print(f"To: {to_email}")
    print(f"Subject: {subject}")
    print("-" * 68)
    print(plain_text)
    print("=" * 68)
    return {"sent": False, "mode": "console_fallback", "subject": subject}


def send_offer_letter_email(
    *,
    to_email: str,
    student_name: str,
    mobile_number: str,
    domain_title: str,
    duration_days: int,
    enrollment_id: str,
    start_date: date,
    end_date: date,
) -> dict:
    """(1) Send Internship Offer Letter & Welcome email."""
    settings = get_settings()
    origin = _public_origin()
    duration_label = format_duration_label(duration_days)
    task_scope = (
        "6 milestones (5 core tasks + 1 Capstone / Major Project)"
        if duration_days == 90
        else "5 core milestone tasks"
    )
    workspace_url = f"{origin}/workspace"
    login_url = f"{origin}/login"
    whatsapp_url = settings.WHATSAPP_CHANNEL_URL
    subject = f"Your {domain_title} Internship Offer Letter — {settings.LEGAL_NAME}"

    plain_text = (
        f"Dear {student_name},\n\n"
        f"Congratulations! Your virtual internship enrollment at {settings.LEGAL_NAME} "
        f"has been confirmed.\n\n"
        f"Offer Summary:\n"
        f"- Reference ID: {enrollment_id}\n"
        f"- Domain: {domain_title}\n"
        f"- Duration: {duration_label}\n"
        f"- Milestones: {task_scope}\n"
        f"- Period: {start_date.strftime('%B %d, %Y')} to {end_date.strftime('%B %d, %Y')}\n\n"
        f"How to Access Your Student Workspace:\n"
        f"1. Visit: {login_url}\n"
        f"2. Enter your registered Email ({to_email}) and Mobile Number ({mobile_number})\n\n"
        f"Next Steps:\n"
        f"1. Download your official Offer Letter PDF inside the workspace.\n"
        f"2. Share your Offer Letter on LinkedIn and upload the screenshot to unlock your tasks.\n"
        f"3. Complete all {task_scope} and submit your GitHub repository & demo proof.\n"
        f"4. Receive your Verified Certificate PDF with QR verification.\n\n"
        f"Open Workspace: {workspace_url}\n"
        f"Join Official WhatsApp Channel: {whatsapp_url}\n\n"
        f"Best Regards,\n"
        f"{settings.FOUNDER_NAME}\n"
        f"{settings.FOUNDER_TITLE}\n"
        f"{SENDER_EMAIL} | www.korenta.online\n"
    )

    inner_html = f"""
    <p style="font-size:14px;line-height:1.7;color:#334155;margin:0 0 20px;">
      Congratulations! Your virtual internship in <strong>{_escape(domain_title)}</strong> at
      <strong>{_escape(settings.LEGAL_NAME)}</strong> is confirmed. You can immediately access
      your Student Workspace and download your official Offer Letter PDF.
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:22px;">
      <tr>
        <td style="padding:16px 20px;font-size:13px;line-height:1.9;color:#1e293b;">
          <strong>Reference ID:</strong> <span style="font-family:monospace;color:#0b1120;font-weight:700;">{_escape(enrollment_id)}</span><br/>
          <strong>Domain:</strong> {_escape(domain_title)}<br/>
          <strong>Duration:</strong> {_escape(duration_label)}<br/>
          <strong>Track Scope:</strong> {_escape(task_scope)}<br/>
          <strong>Period:</strong> {start_date.strftime('%B %d, %Y')} to {end_date.strftime('%B %d, %Y')}<br/>
          <strong>Student Login:</strong> {_escape(to_email)} + {_escape(mobile_number)}
        </td>
      </tr>
    </table>

    <p style="font-size:14px;font-weight:700;color:#0b1120;margin:0 0 8px;">Your Next Steps:</p>
    <ol style="font-size:13px;line-height:1.75;color:#334155;padding-left:20px;margin:0 0 24px;">
      <li>Download your official <strong>Offer Letter PDF</strong> inside your workspace.</li>
      <li>Share it on <strong>LinkedIn</strong> and upload the screenshot to unlock your tasks.</li>
      <li>Complete all <strong>{_escape(task_scope)}</strong> and submit your GitHub repo links.</li>
      <li>Earn your <strong>Verified Certificate PDF</strong> with a scannable QR code.</li>
    </ol>

    <a href="{workspace_url}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:13px 24px;border-radius:10px;margin-right:8px;margin-bottom:8px;">
      Open Student Workspace &rarr;
    </a>
    <a href="{whatsapp_url}" style="display:inline-block;background:#0b1120;color:#10b981;text-decoration:none;font-size:13px;font-weight:700;padding:13px 22px;border-radius:10px;margin-bottom:8px;">
      Join WhatsApp Channel &rarr;
    </a>"""

    html_body = _render_email_shell(
        badge_text="Offer Letter Confirmed",
        heading=f"Dear {student_name},",
        inner_html=inner_html,
    )
    return send_brevo_email(
        to_email=to_email,
        to_name=student_name,
        subject=subject,
        html_body=html_body,
        plain_text=plain_text,
    )
def send_confirmation_email(**kwargs) -> dict:
    """Backward-compatible alias for send_offer_letter_email."""
    return send_offer_letter_email(**kwargs)


def send_task_deadline_reminder_email(
    *,
    to_email: str,
    student_name: str,
    domain_title: str,
    enrollment_id: str,
    deadline_date: date,
    pending_tasks_count: int,
    required_tasks_count: int,
    days_remaining: int,
) -> dict:
    """(2) Send a friendly Task Deadline Reminder email to an active intern."""
    origin = _public_origin()
    workspace_url = f"{origin}/workspace"
    time_label = (
        "today"
        if days_remaining <= 0
        else "tomorrow"
        if days_remaining == 1
        else f"in {days_remaining} days"
    )
    subject = f"Reminder: {pending_tasks_count} {domain_title} task(s) due {time_label}"

    completed = max(0, required_tasks_count - pending_tasks_count)
    plain_text = (
        f"Dear {student_name},\n\n"
        f"This is a friendly reminder about your {domain_title} virtual internship "
        f"(Ref: {enrollment_id}).\n\n"
        f"Progress Summary:\n"
        f"- Completed / Verified: {completed} / {required_tasks_count} tasks\n"
        f"- Pending Tasks: {pending_tasks_count}\n"
        f"- Submission Deadline: {deadline_date.strftime('%B %d, %Y')} ({time_label})\n\n"
        f"Submit your public GitHub repository links inside the Student Workspace so your "
        f"submissions can be verified and your Certificate can be issued smoothly.\n\n"
        f"Open Workspace: {workspace_url}\n\n"
        f"Need help or facing a blocker? Simply reply to this email ({SENDER_EMAIL}).\n\n"
        f"Best Regards,\n"
        f"{SENDER_NAME}\n"
        f"{SENDER_EMAIL} | www.korenta.online\n"
    )

    inner_html = f"""
    <p style="font-size:14px;line-height:1.7;color:#334155;margin:0 0 20px;">
      This is a quick reminder that your <strong>{_escape(domain_title)}</strong> virtual internship
      deadline is approaching <strong>{_escape(time_label)}</strong>. Complete and submit your
      remaining tasks to unlock your Verified Certificate.
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#fffbeb;border:1px solid #fcd34d;border-radius:12px;margin-bottom:22px;">
      <tr>
        <td style="padding:16px 20px;font-size:13px;line-height:1.9;color:#1e293b;">
          <strong>Reference ID:</strong> <span style="font-family:monospace;font-weight:700;">{_escape(enrollment_id)}</span><br/>
          <strong>Verified Progress:</strong> {completed} / {required_tasks_count} tasks<br/>
          <strong>Remaining Tasks:</strong> <strong style="color:#b45309;">{pending_tasks_count}</strong><br/>
          <strong>Deadline:</strong> {deadline_date.strftime('%B %d, %Y')} ({_escape(time_label)})
        </td>
      </tr>
    </table>

    <p style="font-size:13px;line-height:1.7;color:#334155;margin:0 0 22px;">
      Make sure each submitted GitHub repository is <strong>public</strong>, non-empty, includes a
      clear <code>README.md</code>, and is uniquely yours.
    </p>

    <a href="{workspace_url}" style="display:inline-block;background:#0b1120;color:#10b981;text-decoration:none;font-size:13px;font-weight:700;padding:13px 24px;border-radius:10px;">
      Submit Pending Tasks &rarr;
    </a>"""

    html_body = _render_email_shell(
        badge_text="Task Deadline Reminder",
        badge_bg="#fffbeb",
        badge_border="#f59e0b",
        badge_color="#b45309",
        heading=f"Hi {student_name}, your deadline is {time_label}",
        inner_html=inner_html,
    )
    return send_brevo_email(
        to_email=to_email,
        to_name=student_name,
        subject=subject,
        html_body=html_body,
        plain_text=plain_text,
    )
def send_completion_certificate_email(
    *,
    to_email: str,
    student_name: str,
    domain_title: str,
    duration_days: int,
    enrollment_id: str,
    certificate_id: str,
    issue_date: date | None = None,
) -> dict:
    """(3) Send Internship Completion & Verified Certificate email."""
    origin = _public_origin()
    issued = issue_date or date.today()
    duration_label = format_duration_label(duration_days)
    verify_url = f"{origin}/verify?id={certificate_id}"
    workspace_url = f"{origin}/workspace"
    linkedin_url = build_linkedin_add_cert_url(
        domain_title=domain_title,
        cert_id=certificate_id,
        issue_date=issued,
        frontend_url=origin,
    )
    subject = f"Congratulations! Your {domain_title} Certificate ({certificate_id}) is Ready"

    plain_text = (
        f"Dear {student_name},\n\n"
        f"Congratulations on successfully completing your {duration_label} virtual internship "
        f"in {domain_title} at {SENDER_NAME}!\n\n"
        f"Certificate Details:\n"
        f"- Certificate ID: {certificate_id}\n"
        f"- Reference ID: {enrollment_id}\n"
        f"- Domain: {domain_title}\n"
        f"- Issue Date: {issued.strftime('%B %d, %Y')}\n"
        f"- Public Verification Link: {verify_url}\n\n"
        f"Download your Certificate PDF inside your workspace: {workspace_url}\n"
        f"Add directly to your LinkedIn Licenses & Certifications: {linkedin_url}\n\n"
        f"Best Regards,\n"
        f"{SENDER_NAME}\n"
        f"{SENDER_EMAIL} | www.korenta.online\n"
    )

    inner_html = f"""
    <p style="font-size:14px;line-height:1.7;color:#334155;margin:0 0 20px;">
      Congratulations! You have successfully completed your <strong>{_escape(duration_label)}</strong>
      virtual internship in <strong>{_escape(domain_title)}</strong> at
      <strong>{_escape(SENDER_NAME)}</strong>. Your verified credential is now live and ready to
      download and share.
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#ecfdf5;border:1px solid #6ee7b7;border-radius:12px;margin-bottom:22px;">
      <tr>
        <td style="padding:16px 20px;font-size:13px;line-height:1.9;color:#064e3b;">
          <strong>Certificate ID:</strong> <span style="font-family:monospace;font-size:14px;font-weight:800;color:#0b1120;">{_escape(certificate_id)}</span><br/>
          <strong>Reference ID:</strong> <span style="font-family:monospace;">{_escape(enrollment_id)}</span><br/>
          <strong>Domain:</strong> {_escape(domain_title)}<br/>
          <strong>Issue Date:</strong> {issued.strftime('%B %d, %Y')}<br/>
          <strong>Verify Online:</strong> <a href="{verify_url}" style="color:#059669;font-weight:700;">{_escape(verify_url)}</a>
        </td>
      </tr>
    </table>

    <a href="{workspace_url}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:13px 22px;border-radius:10px;margin-right:8px;margin-bottom:8px;">
      Download Certificate PDF &rarr;
    </a>
    <a href="{linkedin_url}" style="display:inline-block;background:#0a66c2;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:13px 20px;border-radius:10px;margin-right:8px;margin-bottom:8px;">
      Add to LinkedIn Profile &rarr;
    </a>
    <a href="{verify_url}" style="display:inline-block;background:#0b1120;color:#10b981;text-decoration:none;font-size:13px;font-weight:700;padding:13px 20px;border-radius:10px;margin-bottom:8px;">
      Verify Credential
    </a>"""

    html_body = _render_email_shell(
        badge_text="Verified Certificate Issued",
        heading=f"Congratulations, {student_name}!",
        inner_html=inner_html,
    )
    return send_brevo_email(
        to_email=to_email,
        to_name=student_name,
        subject=subject,
        html_body=html_body,
        plain_text=plain_text,
    )


def send_admin_otp_email(
    *,
    to_email: str,
    to_name: str,
    otp_code: str,
    expires_minutes: int = 5,
) -> dict:
    """Send a 6-digit Admin Panel 2FA OTP email via Brevo API / SMTP / console fallback."""
    spaced_code = " ".join(otp_code)
    subject = "Your Korenta Admin Panel Login OTP"
    plain_text = (
        f"Hello {to_name},\n\n"
        f"Your 6-digit one-time password (OTP) to sign in to the Korenta Admin Panel is:\n\n"
        f"    {otp_code}\n\n"
        f"This code expires in {expires_minutes} minutes and can only be used once.\n"
        f"If you did not attempt to sign in, ignore this email and change your admin password.\n\n"
        f"{SENDER_NAME}\n"
        f"{SENDER_EMAIL} | www.korenta.online\n"
    )
    inner_html = f"""
    <p style="font-size:14px;line-height:1.7;color:#334155;margin:0 0 18px;">
      Hello <strong>{_escape(to_name)}</strong>, use the 6-digit one-time password below to
      complete your sign-in to the <strong>Korenta Admin Panel</strong>.
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#0b1120;border:2px solid #10b981;border-radius:14px;margin-bottom:20px;">
      <tr>
        <td align="center" style="padding:22px 16px;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.16em;color:#10b981;text-transform:uppercase;margin-bottom:8px;">
            One-Time Verification Code
          </div>
          <div style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:800;letter-spacing:0.22em;color:#ffffff;">
            {_escape(spaced_code)}
          </div>
          <div style="font-size:12px;color:#94a3b8;margin-top:8px;">
            Expires in <strong style="color:#f8fafc;">{expires_minutes} minutes</strong> &bull; Single use only
          </div>
        </td>
      </tr>
    </table>

    <p style="font-size:12px;line-height:1.6;color:#64748b;margin:0;">
      If you did not request this login code, please ignore this email and rotate your administrator password immediately.
    </p>"""

    html_body = _render_email_shell(
        badge_text="Admin 2FA Security Code",
        badge_bg="#fef3c7",
        badge_border="#f59e0b",
        badge_color="#92400e",
        heading="Verify Your Admin Login",
        inner_html=inner_html,
    )
    return send_brevo_email(
        to_email=to_email,
        to_name=to_name,
        subject=subject,
        html_body=html_body,
        plain_text=plain_text,
    )
