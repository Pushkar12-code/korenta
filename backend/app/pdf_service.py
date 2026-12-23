from io import BytesIO
from datetime import date
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph
from reportlab.lib.enums import TA_LEFT, TA_JUSTIFY, TA_CENTER

from app.config import get_settings

settings = get_settings()

# Korenta Brand Palette
NAVY = colors.HexColor("#0F172A")
SLATE = colors.HexColor("#334155")
MUTED = colors.HexColor("#64748B")
BLUE = colors.HexColor("#2563EB")
BLUE_SOFT = colors.HexColor("#EFF6FF")
BLUE_BORDER = colors.HexColor("#BFDBFE")
AMBER = colors.HexColor("#F59E0B")
AMBER_DARK = colors.HexColor("#B45309")
BORDER = colors.HexColor("#CBD5E1")
BORDER_LIGHT = colors.HexColor("#E2E8F0")
BG_SOFT = colors.HexColor("#F8FAFC")
GREEN = colors.HexColor("#059669")
GREEN_SOFT = colors.HexColor("#ECFDF5")
WHITE = colors.white


def _draw_logo(c: canvas.Canvas, x: float, y: float, size: float = 34, dark_bg: bool = False):
    """Draw the crisp geometric Korenta Technologies logo mark + wordmark."""
    c.saveState()
    # Outer rounded badge
    c.setFillColor(BLUE if dark_bg else NAVY)
    c.roundRect(x, y, size, size, radius=size * 0.24, stroke=0, fill=1)

    # Geometric code-bracket / mint diamond mark inside badge
    c.setStrokeColor(WHITE)
    c.setLineWidth(size * 0.085)
    c.setLineCap(1)
    c.setLineJoin(1)
    # Left chevron '<'
    p1 = c.beginPath()
    p1.moveTo(x + size * 0.36, y + size * 0.68)
    p1.lineTo(x + size * 0.20, y + size * 0.50)
    p1.lineTo(x + size * 0.36, y + size * 0.32)
    c.drawPath(p1, stroke=1, fill=0)
    # Right chevron '>'
    p2 = c.beginPath()
    p2.moveTo(x + size * 0.64, y + size * 0.68)
    p2.lineTo(x + size * 0.80, y + size * 0.50)
    p2.lineTo(x + size * 0.64, y + size * 0.32)
    c.drawPath(p2, stroke=1, fill=0)
    # Center amber mint spark / slash dot
    c.setFillColor(AMBER)
    d = c.beginPath()
    d.moveTo(x + size * 0.50, y + size * 0.68)
    d.lineTo(x + size * 0.58, y + size * 0.50)
    d.lineTo(x + size * 0.50, y + size * 0.32)
    d.lineTo(x + size * 0.42, y + size * 0.50)
    d.close()
    c.drawPath(d, stroke=0, fill=1)

    # Wordmark: Korenta
    word_x = x + size + 10
    font_size = size * 0.56
    c.setFont("Helvetica-Bold", font_size)
    c.setFillColor(WHITE if dark_bg else NAVY)
    c.drawString(word_x, y + size * 0.44, "Koren")
    code_w = c.stringWidth("Koren", "Helvetica-Bold", font_size)
    c.setFillColor(AMBER if dark_bg else BLUE)
    c.drawString(word_x + code_w, y + size * 0.44, "ta")
    mint_w = c.stringWidth("ta", "Helvetica-Bold", font_size)
    c.setFont("Helvetica-Bold", size * 0.25)
    c.setFillColor(colors.HexColor("#CBD5E1") if dark_bg else MUTED)
    c.drawString(word_x + code_w + mint_w + 5, y + size * 0.46, "TECHNOLOGIES")

    # Tagline underneath
    c.setFont("Helvetica", size * 0.23)
    c.setFillColor(colors.HexColor("#94A3B8") if dark_bg else MUTED)
    c.drawString(word_x, y + size * 0.14, settings.TAGLINE)
    c.restoreState()


def _build_qr_image_reader(url: str) -> ImageReader | None:
    """Render a crisp scannable QR code PNG in-memory for certificate verification."""
    try:
        import qrcode

        qr = qrcode.QRCode(
            version=None,
            error_correction=qrcode.constants.ERROR_CORRECT_M,
            box_size=8,
            border=2,
        )
        qr.add_data(url)
        qr.make(fit=True)
        img = qr.make_image(fill_color="#0F172A", back_color="#FFFFFF")
        buf = BytesIO()
        img.save(buf, format="PNG")
        buf.seek(0)
        return ImageReader(buf)
    except Exception:
        return None


def _draw_signature_image(
    c: canvas.Canvas,
    image_path_str: str,
    center_x: float,
    baseline_y: float,
    max_width: float = 138,
    max_height: float = 40,
) -> bool:
    """Safely draw a signature PNG centered above baseline_y. Returns False if missing/invalid."""
    try:
        path = Path(image_path_str)
        if not path.is_file():
            return False
        img = ImageReader(str(path))
        iw, ih = img.getSize()
        if iw <= 0 or ih <= 0:
            return False
        scale = min(max_width / iw, max_height / ih)
        draw_w = iw * scale
        draw_h = ih * scale
        c.drawImage(
            img,
            center_x - draw_w / 2,
            baseline_y + 2,
            width=draw_w,
            height=draw_h,
            mask="auto",
            preserveAspectRatio=True,
        )
        return True
    except Exception:
        return False


def generate_offer_letter_pdf(
    *,
    enrollment_id: str,
    student_name: str,
    student_email: str,
    college_name: str,
    domain_title: str,
    duration_days: int,
    start_date: date,
    end_date: date,
    issue_date: date | None = None,
) -> BytesIO:
    """Generate a clean, single-page, executive 3-paragraph Offer Letter PDF (Cognifyz style)."""
    buffer = BytesIO()
    width, height = A4
    c = canvas.Canvas(buffer, pagesize=A4)
    c.setTitle(f"Korenta Technologies Offer Letter - {enrollment_id}")
    c.setAuthor(settings.LEGAL_NAME)

    issued = issue_date or date.today()
    margin = 58
    content_w = width - 2 * margin
    accent_yellow = colors.HexColor("#FACC15")

    # Clean white canvas
    c.setFillColor(WHITE)
    c.rect(0, 0, width, height, stroke=0, fill=1)

    # Top slim corporate accent bar (jet-black + golden yellow)
    c.setFillColor(colors.HexColor("#0A0A0A"))
    c.rect(0, height - 8, width * 0.72, 8, stroke=0, fill=1)
    c.setFillColor(accent_yellow)
    c.rect(width * 0.72, height - 8, width * 0.28, 8, stroke=0, fill=1)

    # Very subtle outer border frame
    c.saveState()
    c.setStrokeColor(colors.HexColor("#E5E7EB"))
    c.setLineWidth(0.75)
    c.rect(20, 20, width - 40, height - 40, stroke=1, fill=0)
    c.restoreState()

    # Subtle faint center watermark
    c.saveState()
    c.translate(width / 2, height / 2 - 10)
    c.rotate(32)
    c.setFont("Helvetica-Bold", 56)
    c.setFillColor(colors.HexColor("#F4F4F5"))
    c.drawCentredString(0, 0, "KORENTA")
    c.setFont("Helvetica-Bold", 15)
    c.drawCentredString(0, -24, "TECHNOLOGIES")
    c.restoreState()

    # --- Header ---
    header_y = height - 86
    _draw_logo(c, margin, header_y, size=38, dark_bg=False)

    # Right header contact line
    c.setFont("Helvetica", 8.8)
    c.setFillColor(SLATE)
    c.drawRightString(
        width - margin,
        header_y + 20,
        f"India  |  {settings.SUPPORT_EMAIL}  |  {settings.WEBSITE_DOMAIN}",
    )

    # Thin divider under header
    hdr_line_y = header_y - 18
    c.setStrokeColor(colors.HexColor("#E2E8F0"))
    c.setLineWidth(1)
    c.line(margin, hdr_line_y, width - margin, hdr_line_y)

    # --- Centered Title: INTERNSHIP OFFER LETTER ---
    title_y = hdr_line_y - 46
    c.setFont("Helvetica-Bold", 19)
    c.setFillColor(colors.HexColor("#0A0A0A"))
    c.drawCentredString(width / 2, title_y, "INTERNSHIP OFFER LETTER")

    # Accent underline bar beneath title
    bar_w = 136
    c.setFillColor(AMBER)
    c.roundRect((width - bar_w) / 2, title_y - 10, bar_w, 3.2, 1.5, stroke=0, fill=1)

    # --- Date & Ref Row ---
    meta_y = title_y - 46
    c.setFont("Helvetica-Bold", 10.2)
    c.setFillColor(colors.HexColor("#0A0A0A"))
    c.drawString(margin, meta_y, "Date: ")
    date_label_w = c.stringWidth("Date: ", "Helvetica-Bold", 10.2)
    c.setFont("Helvetica", 10.2)
    c.setFillColor(SLATE)
    c.drawString(margin + date_label_w, meta_y, issued.strftime("%B %d, %Y"))

    ref_text = f"Ref.: {enrollment_id}"
    ref_label_w = c.stringWidth("Ref.: ", "Helvetica-Bold", 10.2)
    ref_val_w = c.stringWidth(enrollment_id, "Helvetica", 10.2)
    ref_start_x = width - margin - (ref_label_w + ref_val_w)
    c.setFont("Helvetica-Bold", 10.2)
    c.setFillColor(colors.HexColor("#0A0A0A"))
    c.drawString(ref_start_x, meta_y, "Ref.: ")
    c.setFont("Helvetica", 10.2)
    c.setFillColor(SLATE)
    c.drawString(ref_start_x + ref_label_w, meta_y, enrollment_id)

    # --- Salutation ---
    y = meta_y - 44
    c.setFont("Helvetica-Bold", 11.2)
    c.setFillColor(colors.HexColor("#0A0A0A"))
    c.drawString(margin, y, f"Dear {student_name},")

    # --- 3 Clean, Warm Corporate Paragraphs ---
    body_style = ParagraphStyle(
        "CleanOfferBody",
        fontName="Helvetica",
        fontSize=11,
        leading=19.5,
        textColor=colors.HexColor("#1F2937"),
        alignment=TA_JUSTIFY,
    )

    p1 = (
        f"Congratulations! We are pleased to inform you that you have been selected for the "
        f"position of <b>{domain_title} Intern</b> at <b>{settings.LEGAL_NAME}</b>. We were "
        f"impressed by your qualifications, skills, and enthusiasm for learning, and we are "
        f"excited to have you join our team."
    )
    duration_text = (
        "3-month" if duration_days == 90 else "1-month" if duration_days == 30 else f"{duration_days}-day"
    )
    p2 = (
        f"As a <b>{domain_title} Intern</b>, you will have the opportunity to work on practical, "
        f"real-world projects and tasks over your <b>{duration_text} ({duration_days}-day)</b> virtual internship "
        f"(<b>{start_date.strftime('%B %d, %Y')}</b> to <b>{end_date.strftime('%B %d, %Y')}</b>). "
        f"Your role will involve applying your technical knowledge, building functional solutions, "
        f"and submitting your project work through the Korenta Student Workspace. We believe that "
        f"your problem-solving mindset and attention to detail will contribute meaningfully to your growth."
    )
    p3 = (
        f"We would like to take this opportunity to congratulate you once again and welcome you to "
        f"<b>{settings.LEGAL_NAME}</b>. We are confident that this internship will provide you with "
        f"valuable hands-on experience and further enhance your skills in <b>{domain_title}</b>. "
        f"Additionally, top performers demonstrating exceptional consistency and project quality "
        f"will be eligible for an exclusive <b>Korenta Goodies Kit</b> and a "
        f"<b>Letter of Recommendation</b>."
    )

    y -= 18
    for text in (p1, p2, p3):
        para = Paragraph(text, body_style)
        _, ph = para.wrap(content_w, 220)
        y -= ph
        para.drawOn(c, margin, y)
        y -= 20

    # --- Closing & Signature Section ---
    sig_top_y = max(y - 24, 212)
    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(colors.HexColor("#0A0A0A"))
    c.drawString(margin, sig_top_y, "Best Regards,")

    sig_line_y = sig_top_y - 68
    left_cx = margin + 92
    right_cx = width - margin - 92

    # Left: Founder Signature (gracefully blank if missing)
    _draw_signature_image(
        c,
        settings.FOUNDER_SIGNATURE_PATH,
        center_x=left_cx,
        baseline_y=sig_line_y,
        max_width=150,
        max_height=46,
    )
    c.setStrokeColor(colors.HexColor("#0A0A0A"))
    c.setLineWidth(0.9)
    c.line(margin, sig_line_y, margin + 184, sig_line_y)
    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(colors.HexColor("#0A0A0A"))
    c.drawString(margin, sig_line_y - 16, settings.FOUNDER_NAME)
    c.setFont("Helvetica", 9.5)
    c.setFillColor(SLATE)
    c.drawString(margin, sig_line_y - 30, settings.FOUNDER_TITLE)

    # Right: CEO Signature (Meraj Fathima)
    _draw_signature_image(
        c,
        settings.CEO_SIGNATURE_PATH,
        center_x=right_cx,
        baseline_y=sig_line_y,
        max_width=150,
        max_height=46,
    )
    c.setStrokeColor(colors.HexColor("#0A0A0A"))
    c.setLineWidth(0.9)
    c.line(width - margin - 184, sig_line_y, width - margin, sig_line_y)
    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(colors.HexColor("#0A0A0A"))
    c.drawRightString(width - margin, sig_line_y - 16, settings.CEO_NAME)
    c.setFont("Helvetica", 9.5)
    c.setFillColor(SLATE)
    c.drawRightString(width - margin, sig_line_y - 30, settings.CEO_TITLE)

    # Clean circular minimal Korenta Technologies official stamp (centered between signatures)
    stamp_x = width / 2
    stamp_y = sig_line_y - 4
    c.saveState()
    c.setStrokeColor(NAVY)
    c.setLineWidth(1.5)
    c.circle(stamp_x, stamp_y, 33, stroke=1, fill=0)
    c.setStrokeColor(AMBER)
    c.setLineWidth(0.9)
    c.circle(stamp_x, stamp_y, 28, stroke=1, fill=0)
    c.setFont("Helvetica-Bold", 5.8)
    c.setFillColor(NAVY)
    c.drawCentredString(stamp_x, stamp_y + 10, "KORENTA")
    c.setFont("Helvetica-Bold", 4.7)
    c.setFillColor(SLATE)
    c.drawCentredString(stamp_x, stamp_y + 2, "TECHNOLOGIES")
    c.setFont("Helvetica-Bold", 5.4)
    c.setFillColor(AMBER_DARK)
    c.drawCentredString(stamp_x, stamp_y - 7, "OFFICIAL SEAL")
    c.setFont("Helvetica", 4.8)
    c.setFillColor(MUTED)
    c.drawCentredString(stamp_x, stamp_y - 15, "INDIA")
    c.restoreState()

    # --- Clean Footer Strip ---
    footer_h = 46
    c.setFillColor(colors.HexColor("#F8FAFC"))
    c.rect(20, 20, width - 40, footer_h, stroke=0, fill=1)
    c.setStrokeColor(colors.HexColor("#E2E8F0"))
    c.setLineWidth(0.8)
    c.line(20, 20 + footer_h, width - 20, 20 + footer_h)

    # Official MSME (Udyam) Registration pill on left
    badge_x = margin
    badge_y = 33
    badge_w = 216
    c.setFillColor(colors.HexColor("#FEF9C3"))
    c.setStrokeColor(AMBER)
    c.setLineWidth(0.8)
    c.roundRect(badge_x, badge_y, badge_w, 20, 10, stroke=1, fill=1)
    c.setFont("Helvetica-Bold", 7.1)
    c.setFillColor(colors.HexColor("#0A0A0A"))
    c.drawCentredString(
        badge_x + badge_w / 2,
        badge_y + 6.8,
        f"MSME (Udyam) Reg. No: {settings.MSME_UDYAM_NUMBER}",
    )

    # Right footer links
    c.setFont("Helvetica-Bold", 8.8)
    c.setFillColor(colors.HexColor("#0A0A0A"))
    c.drawRightString(
        width - margin,
        39.5,
        f"{settings.WEBSITE_DOMAIN}   |   {settings.SUPPORT_EMAIL}",
    )

    c.showPage()
    c.save()
    buffer.seek(0)
    return buffer


def generate_certificate_pdf(
    *,
    certificate_id: str,
    enrollment_id: str,
    student_name: str,
    college_name: str,
    domain_title: str,
    duration_days: int,
    start_date: date,
    end_date: date,
    issue_date: date,
) -> BytesIO:
    """Generate a prestigious landscape A4 Certificate of Completion PDF for Korenta Technologies."""
    buffer = BytesIO()
    width, height = landscape(A4)
    c = canvas.Canvas(buffer, pagesize=landscape(A4))
    c.setTitle(f"Korenta Technologies Certificate - {certificate_id}")
    c.setAuthor(settings.LEGAL_NAME)

    # Clean white base
    c.setFillColor(WHITE)
    c.rect(0, 0, width, height, stroke=0, fill=1)

    # Top & Bottom corporate accent bands
    c.saveState()
    c.setFillColor(NAVY)
    c.rect(0, height - 18, width, 18, stroke=0, fill=1)
    c.rect(0, 0, width, 18, stroke=0, fill=1)
    c.setFillColor(BLUE)
    c.rect(0, height - 24, width * 0.65, 6, stroke=0, fill=1)
    c.rect(width * 0.35, 18, width * 0.65, 6, stroke=0, fill=1)
    c.setFillColor(AMBER)
    c.rect(width * 0.65, height - 24, width * 0.35, 6, stroke=0, fill=1)
    c.rect(0, 18, width * 0.35, 6, stroke=0, fill=1)

    # Subtle diagonal watermark band
    c.setFillColor(BG_SOFT)
    p = c.beginPath()
    p.moveTo(0, height * 0.25)
    p.lineTo(width, height * 0.55)
    p.lineTo(width, height * 0.85)
    p.lineTo(0, height * 0.55)
    p.close()
    c.drawPath(p, stroke=0, fill=1)
    c.restoreState()

    # Double ornate frame
    c.setStrokeColor(NAVY)
    c.setLineWidth(2.2)
    c.rect(34, 42, width - 68, height - 84, stroke=1, fill=0)
    c.setStrokeColor(AMBER)
    c.setLineWidth(0.9)
    c.rect(42, 50, width - 84, height - 100, stroke=1, fill=0)

    # Corner accents
    corner_len = 22
    c.setStrokeColor(BLUE)
    c.setLineWidth(2.5)
    for cx, cy, dx, dy in [
        (42, height - 50, corner_len, -corner_len),
        (width - 42, height - 50, -corner_len, -corner_len),
        (42, 50, corner_len, corner_len),
        (width - 42, 50, -corner_len, corner_len),
    ]:
        c.line(cx, cy, cx + dx, cy)
        c.line(cx, cy, cx, cy + dy)

    # Top Header: Korenta Technologies logo left, Verified Cert ID pill right
    _draw_logo(c, 68, height - 114, size=36, dark_bg=False)

    pill_w, pill_h = 210, 38
    pill_x = width - 68 - pill_w
    pill_y = height - 113
    c.setFillColor(GREEN_SOFT)
    c.setStrokeColor(GREEN)
    c.setLineWidth(1)
    c.roundRect(pill_x, pill_y, pill_w, pill_h, 19, stroke=1, fill=1)
    c.setFont("Helvetica-Bold", 7.2)
    c.setFillColor(GREEN)
    c.drawCentredString(pill_x + pill_w / 2, pill_y + 23, "VERIFIED CERTIFICATE ID")
    c.setFont("Helvetica-Bold", 11.8)
    c.setFillColor(NAVY)
    c.drawCentredString(pill_x + pill_w / 2, pill_y + 8.5, certificate_id)

    # Title
    center_x = width / 2
    c.setFont("Helvetica-Bold", 9.5)
    c.setFillColor(AMBER_DARK)
    c.drawCentredString(
        center_x,
        height - 150,
        f"{settings.LEGAL_NAME.upper()}  •  MSME (UDYAM) REG. NO: {settings.MSME_UDYAM_NUMBER}",
    )

    c.setFont("Times-Bold", 36)
    c.setFillColor(NAVY)
    c.drawCentredString(center_x, height - 192, "Certificate of Completion")

    # Divider with amber diamond
    c.setStrokeColor(BORDER_LIGHT)
    c.setLineWidth(1.2)
    c.line(center_x - 200, height - 206, center_x - 14, height - 206)
    c.line(center_x + 14, height - 206, center_x + 200, height - 206)
    c.setFillColor(AMBER)
    d = c.beginPath()
    d.moveTo(center_x, height - 200)
    d.lineTo(center_x + 7, height - 206)
    d.lineTo(center_x, height - 212)
    d.lineTo(center_x - 7, height - 206)
    d.close()
    c.drawPath(d, stroke=0, fill=1)

    # Recipient presentation
    c.setFont("Helvetica", 10.5)
    c.setFillColor(MUTED)
    c.drawCentredString(center_x, height - 234, "THIS CERTIFICATE IS PROUDLY PRESENTED TO")

    c.setFont("Times-BoldItalic", 32)
    c.setFillColor(BLUE)
    c.drawCentredString(center_x, height - 274, student_name)

    name_w = min(max(c.stringWidth(student_name, "Times-BoldItalic", 32) + 60, 260), 540)
    c.setStrokeColor(NAVY)
    c.setLineWidth(1)
    c.line(center_x - name_w / 2, height - 282, center_x + name_w / 2, height - 282)

    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(SLATE)
    c.drawCentredString(center_x, height - 301, college_name)

    # Achievement statement
    statement_style = ParagraphStyle(
        "CertStatement",
        fontName="Helvetica",
        fontSize=11.6,
        leading=17.8,
        textColor=SLATE,
        alignment=TA_CENTER,
    )
    duration_label = (
        "3-Month (90 Days)" if duration_days == 90 else "1-Month (30 Days)" if duration_days == 30 else f"{duration_days}-Day"
    )
    statement = Paragraph(
        f"for successfully completing the <b>{duration_label} Virtual Internship</b> in "
        f"<b><font color='#0F172A'>{domain_title}</font></b> at <b>{settings.LEGAL_NAME}</b>, "
        f"conducted from <b>{start_date.strftime('%B %d, %Y')}</b> to "
        f"<b>{end_date.strftime('%B %d, %Y')}</b>. The intern fulfilled all assigned milestone tasks, "
        f"submitted verifiable proof of work, and demonstrated strong technical execution.",
        statement_style,
    )
    st_w = width - 200
    _, st_h = statement.wrap(st_w, 120)
    statement.drawOn(c, (width - st_w) / 2, height - 318 - st_h)

    # Bottom Signature Strip: Founder Left | Award Seal Center | CEO Right
    base_y = 114
    left_cx = 168
    right_cx = width - 168

    # Left: Founder Signature (Pushkar Kumar)
    _draw_signature_image(
        c,
        settings.FOUNDER_SIGNATURE_PATH,
        center_x=left_cx,
        baseline_y=base_y + 8,
        max_width=152,
        max_height=44,
    )

    c.setStrokeColor(NAVY)
    c.setLineWidth(1)
    c.line(left_cx - 94, base_y + 8, left_cx + 94, base_y + 8)
    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(NAVY)
    c.drawCentredString(left_cx, base_y - 7, settings.FOUNDER_NAME)
    c.setFont("Helvetica-Bold", 7.8)
    c.setFillColor(BLUE)
    c.drawCentredString(left_cx, base_y - 19, settings.FOUNDER_TITLE.upper())

    # Center: Official Gold Award Seal
    c.saveState()
    c.setFillColor(NAVY)
    c.circle(center_x, base_y + 16, 46, stroke=0, fill=1)
    c.setStrokeColor(AMBER)
    c.setLineWidth(2.6)
    c.circle(center_x, base_y + 16, 41, stroke=1, fill=0)
    c.setStrokeColor(WHITE)
    c.setLineWidth(0.7)
    c.circle(center_x, base_y + 16, 36, stroke=1, fill=0)

    c.setFont("Helvetica-Bold", 5.6)
    c.setFillColor(AMBER)
    c.drawCentredString(center_x, base_y + 31, "AUTHENTIC")
    c.setFont("Helvetica-Bold", 10.2)
    c.setFillColor(WHITE)
    c.drawCentredString(center_x, base_y + 16, "Korenta")
    c.setFont("Helvetica-Bold", 6.2)
    c.setFillColor(colors.HexColor("#93C5FD"))
    c.drawCentredString(center_x, base_y + 4, "EST. 2026")
    c.setFont("Helvetica-Bold", 5.4)
    c.setFillColor(colors.HexColor("#CBD5E1"))
    c.drawCentredString(center_x, base_y - 7, "VERIFIED")
    c.restoreState()

    # Right: CEO Signature (Meraj Fathima)
    _draw_signature_image(
        c,
        settings.CEO_SIGNATURE_PATH,
        center_x=right_cx,
        baseline_y=base_y + 8,
        max_width=152,
        max_height=44,
    )

    c.setStrokeColor(NAVY)
    c.setLineWidth(1)
    c.line(right_cx - 94, base_y + 8, right_cx + 94, base_y + 8)
    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(NAVY)
    c.drawCentredString(right_cx, base_y - 7, settings.CEO_NAME)
    c.setFont("Helvetica-Bold", 7.8)
    c.setFillColor(BLUE)
    c.drawCentredString(right_cx, base_y - 19, settings.CEO_TITLE.upper())

    # Verification QR Code (top-right below the Verified Certificate ID pill)
    verify_url = f"https://www.korenta.online/verify?id={certificate_id}"
    qr_reader = _build_qr_image_reader(verify_url)
    if qr_reader is not None:
        qr_size = 64
        qr_x = width - 68 - qr_size
        qr_y = pill_y - qr_size - 16
        c.saveState()
        c.setFillColor(WHITE)
        c.setStrokeColor(BORDER)
        c.setLineWidth(0.9)
        c.roundRect(qr_x - 5, qr_y - 14, qr_size + 10, qr_size + 19, 8, stroke=1, fill=1)
        c.drawImage(
            qr_reader,
            qr_x,
            qr_y,
            width=qr_size,
            height=qr_size,
            preserveAspectRatio=True,
            mask="auto",
        )
        c.setFont("Helvetica-Bold", 5.8)
        c.setFillColor(MUTED)
        c.drawCentredString(qr_x + qr_size / 2, qr_y - 8.5, "SCAN TO VERIFY")
        c.restoreState()

    # Verification Footer inside frame
    c.setFont("Helvetica", 7.6)
    c.setFillColor(MUTED)
    c.drawCentredString(
        center_x,
        61,
        f"Issued: {issue_date.strftime('%B %d, %Y')}   •   Ref: {enrollment_id}   •   Verify at: {verify_url}   •   {settings.SUPPORT_EMAIL}",
    )

    c.showPage()
    c.save()
    buffer.seek(0)
    return buffer
