"""Automated confirmation email sender with safe console-log fallback."""
from datetime import date
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import logging
import smtplib

from app.config import get_settings

logger = logging.getLogger("codemint.email")
settings = get_settings()


def format_duration_label(duration_days: int) -> str:
    if duration_days == 90:
        return "3 Months (90 Days)"
    if duration_days == 30:
        return "1 Month (30 Days)"
    return f"{duration_days} Days"


def send_confirmation_email(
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
    """Send internship confirmation email via SMTP or log safely to console if SMTP is unconfigured."""
    duration_label = format_duration_label(duration_days)
    workspace_url = f"{settings.FRONTEND_URL}/workspace"
    login_url = f"{settings.FRONTEND_URL}/login"
    whatsapp_url = settings.WHATSAPP_CHANNEL_URL
    subject = f"Congratulations! Your {domain_title} Internship at CodeMint is Confirmed"

    plain_text = (
        f"Dear {student_name},\n\n"
        f"Congratulations! Your virtual internship enrollment at {settings.LEGAL_NAME} "
        f"has been automatically confirmed.\n\n"
        f"Internship Summary:\n"
        f"- Reference ID: {enrollment_id}\n"
        f"- Domain: {domain_title}\n"
        f"- Duration: {duration_label}\n"
        f"- Period: {start_date.strftime('%B %d, %Y')} to {end_date.strftime('%B %d, %Y')}\n\n"
        f"How to Access Your Student Workspace:\n"
        f"1. Visit: {login_url}\n"
        f"2. Select 'Student Login'\n"
        f"3. Enter your registered Email ({to_email}) and Mobile Number ({mobile_number})\n\n"
        f"Next Steps:\n"
        f"1. Download your official Offer Letter PDF inside the workspace.\n"
        f"2. Share your Offer Letter on LinkedIn and upload the screenshot to unlock all 5 tasks.\n"
        f"3. Complete Task 1 through Task 5 and submit your GitHub & live demo proof.\n"
        f"4. Earn your Verified Certificate PDF — top performers are eligible for the "
        f"CodeMint Goodies Kit & Letter of Recommendation!\n\n"
        f"Open Workspace: {workspace_url}\n"
        f"Join Official WhatsApp Channel: {whatsapp_url}\n\n"
        f"Best Regards,\n"
        f"{settings.FOUNDER_NAME}\n"
        f"{settings.FOUNDER_TITLE}\n"
        f"{settings.SUPPORT_EMAIL} | {settings.WEBSITE_DOMAIN}\n"
    )

    html_body = f"""<!doctype html>
<html>
  <body style="margin:0;padding:0;background-color:#f8fafc;font-family:Inter,Arial,sans-serif;color:#0a0a0a;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;background-color:#f8fafc;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background:#0b1120;padding:24px 32px;border-bottom:4px solid #10b981;">
                <span style="font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-0.02em;">Code<span style="color:#10b981;">Mint</span></span>
                <span style="font-size:11px;font-weight:700;color:#cbd5e1;letter-spacing:0.12em;margin-left:8px;">TECHNOLOGIES</span>
                <div style="font-size:12px;color:#94a3b8;margin-top:4px;">{settings.TAGLINE}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <div style="display:inline-block;background:#ecfdf5;border:1px solid #10b981;color:#047857;font-size:11px;font-weight:700;padding:4px 12px;border-radius:999px;text-transform:uppercase;letter-spacing:0.06em;">
                  Auto-Approved &amp; Confirmed
                </div>
                <h1 style="font-size:22px;font-weight:800;color:#0a0a0a;margin:16px 0 8px;">
                  Dear {student_name},
                </h1>
                <p style="font-size:14px;line-height:1.7;color:#334155;margin:0 0 20px;">
                  Congratulations! Your virtual internship in <strong>{domain_title}</strong> at
                  <strong>{settings.LEGAL_NAME}</strong> is confirmed. You can immediately access
                  your Student Workspace and download your official Offer Letter PDF.
                </p>

                <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:22px;">
                  <tr>
                    <td style="padding:16px 20px;font-size:13px;line-height:1.9;color:#1e293b;">
                      <strong>Reference ID:</strong> <span style="font-family:monospace;color:#0a0a0a;font-weight:700;">{enrollment_id}</span><br/>
                      <strong>Domain:</strong> {domain_title}<br/>
                      <strong>Duration:</strong> {duration_label}<br/>
                      <strong>Period:</strong> {start_date.strftime('%B %d, %Y')} to {end_date.strftime('%B %d, %Y')}<br/>
                      <strong>Student Login:</strong> {to_email} + {mobile_number}
                    </td>
                  </tr>
                </table>

                <p style="font-size:14px;font-weight:700;color:#0a0a0a;margin:0 0 8px;">Your Next Steps:</p>
                <ol style="font-size:13px;line-height:1.75;color:#334155;padding-left:20px;margin:0 0 24px;">
                  <li>Download your official <strong>Offer Letter PDF</strong> inside your workspace.</li>
                  <li>Share it on <strong>LinkedIn</strong> and upload the screenshot to unlock all 5 milestone tasks.</li>
                  <li>Complete Task 1–5 and submit your GitHub repo &amp; live demo URL.</li>
                  <li>Receive your <strong>Verified Certificate</strong> — top performers are eligible for the <strong>CodeMint Goodies Kit</strong> &amp; <strong>Letter of Recommendation</strong>!</li>
                </ol>

                <a href="{workspace_url}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:13px 24px;border-radius:10px;margin-right:8px;margin-bottom:8px;">
                  Open Student Workspace &rarr;
                </a>
                <a href="{whatsapp_url}" style="display:inline-block;background:#0b1120;color:#10b981;text-decoration:none;font-size:13px;font-weight:700;padding:13px 22px;border-radius:10px;margin-bottom:8px;">
                  Join WhatsApp Channel &rarr;
                </a>

                <p style="font-size:13px;line-height:1.6;color:#334155;margin:28px 0 0;">
                  Best Regards,<br/>
                  <strong>{settings.FOUNDER_NAME}</strong><br/>
                  <span style="color:#64748b;">{settings.FOUNDER_TITLE}</span>
                </p>
              </td>
            </tr>
            <tr>
              <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 32px;font-size:11px;color:#64748b;text-align:center;">
                {settings.LEGAL_NAME} &bull; {settings.MSME_LABEL} &bull; {settings.SUPPORT_EMAIL} &bull; {settings.WEBSITE_DOMAIN}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>"""

    # Safe console fallback when SMTP credentials are not configured
    if not (settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASS):
        print("=" * 68)
        print("[CodeMint Email Console Fallback — SMTP not configured in .env]")
        print(f"To: {to_email}")
        print(f"Subject: {subject}")
        print("-" * 68)
        print(plain_text)
        print("=" * 68)
        return {"sent": False, "mode": "console_fallback", "subject": subject}

    from_email = settings.SMTP_FROM_EMAIL or settings.SMTP_USER
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{from_email}>"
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
        logger.info("Sent confirmation email to %s (%s)", to_email, enrollment_id)
        return {"sent": True, "mode": "smtp", "subject": subject}
    except Exception as exc:
        logger.warning("SMTP send failed for %s: %s (logged safely)", to_email, exc)
        print(f"[CodeMint Email Fallback] Failed SMTP to {to_email}: {exc}")
        return {"sent": False, "mode": "console_fallback", "error": str(exc)}
