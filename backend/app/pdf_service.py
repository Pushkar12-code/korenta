import re
from io import BytesIO
from datetime import date
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph
from reportlab.lib.enums import TA_JUSTIFY, TA_CENTER

from app.config import get_settings

settings = get_settings()

# Korenta Brand Palette (Obsidian / Navy + Gold / Amber + Emerald accent)
OBSIDIAN = colors.HexColor("#0B1120")
NAVY = colors.HexColor("#0F172A")
SLATE = colors.HexColor("#334155")
MUTED = colors.HexColor("#64748B")
BLUE = colors.HexColor("#2563EB")
GOLD = colors.HexColor("#D97706")
AMBER = colors.HexColor("#F59E0B")
AMBER_DARK = colors.HexColor("#B45309")
AMBER_SOFT = colors.HexColor("#FFFBEB")
AMBER_BORDER = colors.HexColor("#FCD34D")
BORDER = colors.HexColor("#CBD5E1")
BORDER_LIGHT = colors.HexColor("#E2E8F0")
BG_SOFT = colors.HexColor("#F8FAFC")
GREEN = colors.HexColor("#059669")
GREEN_SOFT = colors.HexColor("#ECFDF5")
WHITE = colors.white


_COLLEGE_ACRONYMS = {
    "SR", "IIT", "NIT", "IIIT", "IIITDM", "IIM", "IISC", "IISER", "VIT", "BITS",
    "BIT", "SRM", "MIT", "DTU", "NSUT", "NSIT", "JNU", "BHU", "DU", "AMU", "JMI",
    "CUSAT", "COEP", "VJTI", "PES", "RV", "RVCE", "BMS", "BMSCE", "BMSIT", "MSRIT",
    "PSG", "SSN", "KIIT", "LPU", "UPES", "NMIMS", "SIT", "KL", "KLU", "JNTU",
    "JNTUH", "JNTUK", "JNTUA", "AKTU", "VTU", "GTU", "RGPV", "SPPU", "GGSIPU",
    "IPU", "CSVTU", "MAKAUT", "WBUT", "RTU", "PTU", "KTU", "CET", "IET", "GEC",
    "MEC", "REC", "PEC", "CMRIT", "DSCE", "MNNIT", "MNIT", "MANIT", "VNIT",
    "SVNIT", "NITK", "NITT", "NITW", "NITR", "IIEST", "IGDTUW", "HBTU", "MMMUT",
    "ICT", "UDCT", "AI", "ML", "IT", "CS", "CSE", "ECE", "EEE", "ME", "CE",
    "USA", "UK", "RK", "SV", "CV", "RVS", "VV", "GL", "DY", "LNCT", "PSIT",
    "ABES", "KIET", "BBD", "NIET", "GLA", "GEU", "GEHU", "JIIT", "TIET",
}
_MINOR_WORDS = {"of", "and", "for", "in", "at", "on", "the", "to", "by"}
_TITLE_PREFIXES = {"dr": "Dr", "st": "St", "mt": "Mt", "mr": "Mr", "ms": "Ms", "prof": "Prof"}


def format_college_name(name: str) -> str:
    """Format college names cleanly so inputs like 'sr university' become 'SR University'."""
    collapsed = " ".join((name or "").strip().split())
    if not collapsed:
        return ""

    def _fmt_core(core: str, is_first: bool) -> str:
        if not core:
            return ""
        # Handle dotted abbreviations like "a.p.j." or "s.r." or "dr." or "st."
        if "." in core:
            parts = core.split(".")
            non_empty = [p for p in parts if p]
            if len(non_empty) == 1 and non_empty[0].lower() in _TITLE_PREFIXES:
                return _TITLE_PREFIXES[non_empty[0].lower()] + ("." if core.endswith(".") else "")
            if all(len(p) <= 2 for p in non_empty):
                return ".".join(p.upper() if p else "" for p in parts)
            return ".".join(_fmt_core(p, idx == 0 and is_first) for idx, p in enumerate(parts))

        upper = core.upper()
        lower = core.lower()
        if upper in _COLLEGE_ACRONYMS:
            return upper
        if lower in _TITLE_PREFIXES:
            return _TITLE_PREFIXES[lower]
        if not is_first and lower in _MINOR_WORDS:
            return lower
        # Preserve apostrophes like "Xavier's" instead of "Xavier'S"
        if "'" in core:
            head, tail = core.split("'", 1)
            return f"{head[:1].upper() + head[1:].lower()}'{tail.lower()}"
        # Preserve hyphenated compounds like "Bharati-Vidyapeeth"
        if "-" in core:
            return "-".join(_fmt_core(seg, idx == 0 and is_first) for idx, seg in enumerate(core.split("-")))
        # Uppercase unknown 2-letter alphabetic abbreviations (e.g., "rk", "sv")
        if len(core) == 2 and core.isalpha() and lower not in _MINOR_WORDS:
            return upper
        # Preserve existing multi-letter uppercase acronyms
        if len(core) >= 2 and core.isupper():
            return core
        return core[:1].upper() + core[1:].lower()

    words = collapsed.split(" ")
    formatted_words = []
    for idx, word in enumerate(words):
        m = re.match(r"^([^A-Za-z0-9]*)([A-Za-z0-9.'-]+)([^A-Za-z0-9]*)$", word)
        if not m:
            formatted_words.append(word)
            continue
        lead, core, trail = m.groups()
        formatted_words.append(f"{lead}{_fmt_core(core, idx == 0)}{trail}")
    return " ".join(formatted_words)


def _draw_logo(c: canvas.Canvas, x: float, y: float, size: float = 34, dark_bg: bool = False):
    """Draw the crisp geometric Korenta Technologies logo mark + wordmark."""
    c.saveState()
    c.setFillColor(BLUE if dark_bg else OBSIDIAN)
    c.roundRect(x, y, size, size, radius=size * 0.24, stroke=0, fill=1)

    c.setStrokeColor(WHITE)
    c.setLineWidth(size * 0.085)
    c.setLineCap(1)
    c.setLineJoin(1)
    p1 = c.beginPath()
    p1.moveTo(x + size * 0.36, y + size * 0.68)
    p1.lineTo(x + size * 0.20, y + size * 0.50)
    p1.lineTo(x + size * 0.36, y + size * 0.32)
    c.drawPath(p1, stroke=1, fill=0)

    p2 = c.beginPath()
    p2.moveTo(x + size * 0.64, y + size * 0.68)
    p2.lineTo(x + size * 0.80, y + size * 0.50)
    p2.lineTo(x + size * 0.64, y + size * 0.32)
    c.drawPath(p2, stroke=1, fill=0)

    c.setFillColor(AMBER)
    d = c.beginPath()
    d.moveTo(x + size * 0.50, y + size * 0.68)
    d.lineTo(x + size * 0.58, y + size * 0.50)
    d.lineTo(x + size * 0.50, y + size * 0.32)
    d.lineTo(x + size * 0.42, y + size * 0.50)
    d.close()
    c.drawPath(d, stroke=0, fill=1)

    word_x = x + size + 10
    font_size = size * 0.56
    c.setFont("Helvetica-Bold", font_size)
    c.setFillColor(WHITE if dark_bg else OBSIDIAN)
    c.drawString(word_x, y + size * 0.44, "Koren")
    code_w = c.stringWidth("Koren", "Helvetica-Bold", font_size)
    c.setFillColor(AMBER if dark_bg else BLUE)
    c.drawString(word_x + code_w, y + size * 0.44, "ta")
    mint_w = c.stringWidth("ta", "Helvetica-Bold", font_size)
    c.setFont("Helvetica-Bold", size * 0.25)
    c.setFillColor(colors.HexColor("#CBD5E1") if dark_bg else MUTED)
    c.drawString(word_x + code_w + mint_w + 5, y + size * 0.46, "TECHNOLOGIES")

    c.setFont("Helvetica", size * 0.23)
    c.setFillColor(colors.HexColor("#94A3B8") if dark_bg else MUTED)
    c.drawString(word_x, y + size * 0.14, settings.TAGLINE)
    c.restoreState()


def _draw_shield_check(c: canvas.Canvas, cx: float, cy: float, size: float = 11, fill_color=AMBER, check_color=OBSIDIAN):
    """Draw a tiny crisp vector shield with checkmark."""
    c.saveState()
    s = size / 2.0
    p = c.beginPath()
    p.moveTo(cx, cy + s)
    p.lineTo(cx + s * 0.85, cy + s * 0.62)
    p.lineTo(cx + s * 0.72, cy - s * 0.22)
    p.lineTo(cx, cy - s)
    p.lineTo(cx - s * 0.72, cy - s * 0.22)
    p.lineTo(cx - s * 0.85, cy + s * 0.62)
    p.close()
    c.setFillColor(fill_color)
    c.drawPath(p, stroke=0, fill=1)

    c.setStrokeColor(check_color)
    c.setLineWidth(max(0.85, size * 0.12))
    c.setLineCap(1)
    c.setLineJoin(1)
    ck = c.beginPath()
    ck.moveTo(cx - s * 0.36, cy - s * 0.02)
    ck.lineTo(cx - s * 0.08, cy - s * 0.32)
    ck.lineTo(cx + s * 0.42, cy + s * 0.28)
    c.drawPath(ck, stroke=1, fill=0)
    c.restoreState()


def _draw_msme_badge(c: canvas.Canvas, x: float, y: float, w: float = 178, h: float = 64):
    """Draw a crisp corporate MSME Registered trust card."""
    c.saveState()
    # Outer white card
    c.setFillColor(WHITE)
    c.setStrokeColor(BORDER)
    c.setLineWidth(0.9)
    c.roundRect(x, y, w, h, 7, stroke=1, fill=1)

    # Top dark navy header band inside card
    hdr_h = 20
    c.setFillColor(OBSIDIAN)
    c.roundRect(x, y + h - hdr_h, w, hdr_h, 7, stroke=0, fill=1)
    c.rect(x, y + h - hdr_h, w, hdr_h / 2, stroke=0, fill=1)

    # Gold hairline separating header
    c.setStrokeColor(AMBER)
    c.setLineWidth(1.2)
    c.line(x, y + h - hdr_h, x + w, y + h - hdr_h)

    # Shield + header title
    _draw_shield_check(c, x + 15, y + h - hdr_h / 2, size=11, fill_color=AMBER, check_color=OBSIDIAN)
    c.setFont("Helvetica-Bold", 7.4)
    c.setFillColor(WHITE)
    c.drawString(x + 26, y + h - hdr_h / 2 - 2.6, "MSME REGISTERED")

    # Small GOI tag on top-right
    c.setFont("Helvetica-Bold", 5.8)
    c.setFillColor(AMBER)
    c.drawRightString(x + w - 10, y + h - hdr_h / 2 - 2.1, "GOVT. OF INDIA")

    # Subtitle
    c.setFont("Helvetica", 6.7)
    c.setFillColor(SLATE)
    c.drawCentredString(x + w / 2, y + 28, "Ministry of MSME, Govt. of India")

    # Registration number pill
    pill_w = w - 22
    pill_h = 16
    pill_x = x + 11
    pill_y = y + 7
    c.setFillColor(AMBER_SOFT)
    c.setStrokeColor(AMBER_BORDER)
    c.setLineWidth(0.7)
    c.roundRect(pill_x, pill_y, pill_w, pill_h, 4, stroke=1, fill=1)
    c.setFont("Helvetica-Bold", 8.0)
    c.setFillColor(OBSIDIAN)
    c.drawCentredString(x + w / 2, pill_y + 4.9, settings.MSME_UDYAM_NUMBER)
    c.restoreState()


def _draw_msme_pill(c: canvas.Canvas, cx: float, y: float, w: float = 204, h: float = 28):
    """Draw a compact horizontal MSME Registered pill badge centered at cx."""
    x = cx - w / 2
    c.saveState()
    c.setFillColor(AMBER_SOFT)
    c.setStrokeColor(AMBER)
    c.setLineWidth(0.9)
    c.roundRect(x, y, w, h, h / 2, stroke=1, fill=1)

    _draw_shield_check(c, x + 15, y + h / 2, size=12, fill_color=OBSIDIAN, check_color=AMBER)
    c.setFont("Helvetica-Bold", 6.1)
    c.setFillColor(AMBER_DARK)
    c.drawCentredString(x + 24 + (w - 30) / 2, y + 16.8, "MSME REGISTERED  •  GOVT. OF INDIA")
    c.setFont("Helvetica-Bold", 8.4)
    c.setFillColor(OBSIDIAN)
    c.drawCentredString(x + 24 + (w - 30) / 2, y + 6.0, settings.MSME_UDYAM_NUMBER)
    c.restoreState()


def _draw_qr_code(c: canvas.Canvas, url: str, x: float, y: float, size: float) -> bool:
    """Draw a crisp scannable QR code using qrcode (PNG) with ReportLab vector fallback."""
    try:
        import qrcode

        qr = qrcode.QRCode(
            version=None,
            error_correction=qrcode.constants.ERROR_CORRECT_M,
            box_size=8,
            border=1,
        )
        qr.add_data(url)
        qr.make(fit=True)
        img = qr.make_image(fill_color="#0B1120", back_color="#FFFFFF")
        buf = BytesIO()
        img.save(buf, format="PNG")
        buf.seek(0)
        c.drawImage(
            ImageReader(buf),
            x,
            y,
            width=size,
            height=size,
            preserveAspectRatio=True,
            mask="auto",
        )
        return True
    except Exception:
        pass

    try:
        from reportlab.graphics import renderPDF
        from reportlab.graphics.barcode.qr import QrCodeWidget
        from reportlab.graphics.shapes import Drawing

        widget = QrCodeWidget(url, barLevel="M", barFillColor=OBSIDIAN, barBorder=1)
        bounds = widget.getBounds()
        bw = bounds[2] - bounds[0]
        bh = bounds[3] - bounds[1]
        if bw <= 0 or bh <= 0:
            return False
        d = Drawing(
            size,
            size,
            transform=[size / bw, 0, 0, size / bh, -bounds[0] * size / bw, -bounds[1] * size / bh],
        )
        d.add(widget)
        renderPDF.draw(d, c, x, y)
        return True
    except Exception:
        return False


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
    """Generate a clean, single-page, authoritative executive Offer Letter PDF."""
    buffer = BytesIO()
    width, height = A4
    c = canvas.Canvas(buffer, pagesize=A4)
    c.setTitle(f"Korenta Technologies Offer Letter - {enrollment_id}")
    c.setAuthor(settings.LEGAL_NAME)

    issued = issue_date or date.today()
    margin = 54
    content_w = width - 2 * margin
    verify_url = f"{settings.PUBLIC_VERIFY_BASE_URL}?ref={enrollment_id}"

    # Clean white canvas
    c.setFillColor(WHITE)
    c.rect(0, 0, width, height, stroke=0, fill=1)

    # Top slim corporate accent bar (obsidian + amber gold)
    c.setFillColor(OBSIDIAN)
    c.rect(0, height - 8, width * 0.72, 8, stroke=0, fill=1)
    c.setFillColor(AMBER)
    c.rect(width * 0.72, height - 8, width * 0.28, 8, stroke=0, fill=1)

    # Subtle outer border frame
    c.saveState()
    c.setStrokeColor(BORDER_LIGHT)
    c.setLineWidth(0.75)
    c.rect(20, 20, width - 40, height - 40, stroke=1, fill=0)
    c.restoreState()

    # Subtle centered background watermark (~4.5% true opacity)
    c.saveState()
    c.translate(width / 2, height / 2 - 12)
    c.rotate(30)
    c.setFillColor(NAVY)
    try:
        c.setFillAlpha(0.045)
    except AttributeError:
        c.setFillColor(colors.HexColor("#F4F5F7"))
    c.setFont("Helvetica-Bold", 62)
    c.drawCentredString(0, 8, "KORENTA")
    c.setFont("Helvetica-Bold", 15.5)
    c.drawCentredString(0, -16, "TECHNOLOGIES")
    c.restoreState()

    # --- Header ---
    header_y = height - 84
    _draw_logo(c, margin, header_y, size=36, dark_bg=False)

    # Right header contact line
    c.setFont("Helvetica", 8.5)
    c.setFillColor(SLATE)
    c.drawRightString(
        width - margin,
        header_y + 19,
        f"India  |  {settings.SUPPORT_EMAIL}  |  {settings.WEBSITE_DOMAIN}",
    )

    # Thin divider under header
    hdr_line_y = header_y - 16
    c.setStrokeColor(BORDER_LIGHT)
    c.setLineWidth(1)
    c.line(margin, hdr_line_y, width - margin, hdr_line_y)

    # --- Centered Title: INTERNSHIP OFFER LETTER ---
    title_y = hdr_line_y - 42
    c.setFont("Helvetica-Bold", 18.5)
    c.setFillColor(OBSIDIAN)
    c.drawCentredString(width / 2, title_y, "INTERNSHIP OFFER LETTER")

    bar_w = 132
    c.setFillColor(AMBER)
    c.roundRect((width - bar_w) / 2, title_y - 10, bar_w, 3.0, 1.5, stroke=0, fill=1)

    # --- Date / Ref + Scannable Verify QR Band ---
    band_top_y = title_y - 26
    qr_box_w = 60
    qr_box_h = 70
    qr_box_x = width - margin - qr_box_w
    qr_box_y = band_top_y - qr_box_h

    # Left: Date & Ref stacked cleanly
    c.setFont("Helvetica-Bold", 10.0)
    c.setFillColor(OBSIDIAN)
    c.drawString(margin, band_top_y - 24, "Date: ")
    date_label_w = c.stringWidth("Date: ", "Helvetica-Bold", 10.0)
    c.setFont("Helvetica", 10.0)
    c.setFillColor(SLATE)
    c.drawString(margin + date_label_w, band_top_y - 24, issued.strftime("%B %d, %Y"))

    c.setFont("Helvetica-Bold", 10.0)
    c.setFillColor(OBSIDIAN)
    c.drawString(margin, band_top_y - 44, "Ref.: ")
    ref_label_w = c.stringWidth("Ref.: ", "Helvetica-Bold", 10.0)
    c.setFont("Helvetica-Bold", 10.0)
    c.setFillColor(NAVY)
    c.drawString(margin + ref_label_w, band_top_y - 44, enrollment_id)

    # Right: Neat Scan-to-Verify QR code box
    qr_size = 48
    qr_img_x = qr_box_x + (qr_box_w - qr_size) / 2
    qr_img_y = qr_box_y + 16
    c.saveState()
    c.setFillColor(WHITE)
    c.setStrokeColor(BORDER)
    c.setLineWidth(0.8)
    c.roundRect(qr_box_x, qr_box_y, qr_box_w, qr_box_h, 6, stroke=1, fill=1)
    _draw_qr_code(c, verify_url, qr_img_x, qr_img_y, qr_size)
    c.setFont("Helvetica-Bold", 5.2)
    c.setFillColor(MUTED)
    c.drawCentredString(qr_box_x + qr_box_w / 2, qr_box_y + 6.5, "SCAN TO VERIFY")
    c.restoreState()

    # Hairline separator under metadata band
    meta_bottom_y = qr_box_y - 12
    c.setStrokeColor(BORDER_LIGHT)
    c.setLineWidth(0.75)
    c.line(margin, meta_bottom_y, width - margin, meta_bottom_y)

    # --- Salutation ---
    y = meta_bottom_y - 34
    c.setFont("Helvetica-Bold", 11.2)
    c.setFillColor(OBSIDIAN)
    c.drawString(margin, y, f"Dear {student_name},")

    # --- 3 Clean Corporate Paragraphs ---
    body_style = ParagraphStyle(
        "CleanOfferBody",
        fontName="Helvetica",
        fontSize=10.6,
        leading=18.8,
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
        y -= 18

    # --- Single Authoritative Signatory | Official Seal | MSME Badge ---
    sig_top_y = max(y - 26, 222)
    c.setFont("Helvetica-Bold", 10.2)
    c.setFillColor(OBSIDIAN)
    c.drawString(margin, sig_top_y, f"For {settings.LEGAL_NAME}")

    sig_line_y = sig_top_y - 62
    sig_line_w = 192
    left_cx = margin + sig_line_w / 2

    # Left: Pushkar Kumar Signature
    _draw_signature_image(
        c,
        settings.FOUNDER_SIGNATURE_PATH,
        center_x=left_cx,
        baseline_y=sig_line_y,
        max_width=152,
        max_height=46,
    )
    c.setStrokeColor(OBSIDIAN)
    c.setLineWidth(0.95)
    c.line(margin, sig_line_y, margin + sig_line_w, sig_line_y)

    c.setFont("Helvetica-Bold", 10.8)
    c.setFillColor(OBSIDIAN)
    c.drawString(margin, sig_line_y - 15, settings.FOUNDER_NAME)
    c.setFont("Helvetica-Bold", 8.0)
    c.setFillColor(SLATE)
    c.drawString(margin, sig_line_y - 27, "Founder & Authorized Signatory")
    c.setFont("Helvetica", 8.0)
    c.setFillColor(MUTED)
    c.drawString(margin, sig_line_y - 38, settings.LEGAL_NAME)

    # Center/Right: Two matching minimal circular stamps (Official Seal + MSME Registered)
    pair_center = ((margin + sig_line_w) + (width - margin)) / 2
    seal_offset = 48
    stamp_x = pair_center - seal_offset
    msme_stamp_x = pair_center + seal_offset
    stamp_y = sig_line_y - 6

    # Korenta Technologies Official Seal
    c.saveState()
    c.setStrokeColor(OBSIDIAN)
    c.setLineWidth(1.4)
    c.circle(stamp_x, stamp_y, 33, stroke=1, fill=0)
    c.setStrokeColor(AMBER)
    c.setLineWidth(0.9)
    c.circle(stamp_x, stamp_y, 28, stroke=1, fill=0)
    c.setFont("Helvetica-Bold", 5.8)
    c.setFillColor(OBSIDIAN)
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

    # Matching Minimal Circular MSME Registered Stamp (no reg number inside)
    c.saveState()
    c.setStrokeColor(OBSIDIAN)
    c.setLineWidth(1.4)
    c.circle(msme_stamp_x, stamp_y, 33, stroke=1, fill=0)
    c.setStrokeColor(AMBER)
    c.setLineWidth(0.9)
    c.circle(msme_stamp_x, stamp_y, 28, stroke=1, fill=0)
    c.setFont("Helvetica-Bold", 7.4)
    c.setFillColor(OBSIDIAN)
    c.drawCentredString(msme_stamp_x, stamp_y + 7, "MSME")
    c.setFont("Helvetica-Bold", 5.8)
    c.setFillColor(AMBER_DARK)
    c.drawCentredString(msme_stamp_x, stamp_y - 2.5, "REGISTERED")
    c.setFont("Helvetica", 4.6)
    c.setFillColor(MUTED)
    c.drawCentredString(msme_stamp_x, stamp_y - 11.5, "GOVT. OF INDIA")
    c.restoreState()

    # --- Clean Footer Strip with Top Divider & Proper Bottom Margin ---
    footer_h = 44
    c.setFillColor(BG_SOFT)
    c.rect(20, 20, width - 40, footer_h, stroke=0, fill=1)
    c.setStrokeColor(BORDER)
    c.setLineWidth(0.75)
    c.line(20, 20 + footer_h, width - 20, 20 + footer_h)

    website_www = (
        settings.WEBSITE_DOMAIN
        if settings.WEBSITE_DOMAIN.startswith("www.")
        else f"www.{settings.WEBSITE_DOMAIN}"
    )
    c.setFont("Helvetica", 7.6)
    c.setFillColor(MUTED)
    c.drawCentredString(
        width / 2,
        39,
        f"{settings.LEGAL_NAME}  •  MSME (Udyam) Reg: {settings.MSME_UDYAM_NUMBER}  •  {website_www}  •  {settings.SUPPORT_EMAIL}",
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
    center_x = width / 2
    verify_url = f"{settings.PUBLIC_VERIFY_BASE_URL}?id={certificate_id}"

    c = canvas.Canvas(buffer, pagesize=landscape(A4))
    c.setTitle(f"Korenta Technologies Certificate - {certificate_id}")
    c.setAuthor(settings.LEGAL_NAME)

    # Clean white base
    c.setFillColor(WHITE)
    c.rect(0, 0, width, height, stroke=0, fill=1)

    # Top & Bottom obsidian + gold/emerald accent bands
    c.saveState()
    c.setFillColor(OBSIDIAN)
    c.rect(0, height - 18, width, 18, stroke=0, fill=1)
    c.rect(0, 0, width, 18, stroke=0, fill=1)
    c.setFillColor(GOLD)
    c.rect(0, height - 23, width * 0.32, 5, stroke=0, fill=1)
    c.rect(width * 0.68, 18, width * 0.32, 5, stroke=0, fill=1)
    c.setFillColor(AMBER)
    c.rect(width * 0.32, height - 23, width * 0.68, 5, stroke=0, fill=1)
    c.rect(0, 18, width * 0.68, 5, stroke=0, fill=1)

    # Subtle diagonal ambient stripe
    c.setFillColor(BG_SOFT)
    p = c.beginPath()
    p.moveTo(0, height * 0.24)
    p.lineTo(width, height * 0.54)
    p.lineTo(width, height * 0.84)
    p.lineTo(0, height * 0.54)
    p.close()
    c.drawPath(p, stroke=0, fill=1)

    # Faint centered watermark (~2.8% opacity)
    c.translate(center_x, height / 2 - 10)
    c.rotate(22)
    c.setFillColor(OBSIDIAN)
    try:
        c.setFillAlpha(0.028)
    except AttributeError:
        c.setFillColor(colors.HexColor("#F1F5F9"))
    c.setFont("Helvetica-Bold", 82)
    c.drawCentredString(0, 0, "KORENTA")
    c.restoreState()

    # Double corporate border (Obsidian outer + Gold inner)
    c.setStrokeColor(OBSIDIAN)
    c.setLineWidth(2.4)
    c.rect(34, 40, width - 68, height - 80, stroke=1, fill=0)
    c.setStrokeColor(GOLD)
    c.setLineWidth(1.0)
    c.rect(43, 49, width - 86, height - 98, stroke=1, fill=0)

    # Refined corner ornaments + gold diamond dots
    corner_len = 24
    c.setStrokeColor(OBSIDIAN)
    c.setLineWidth(2.2)
    for cx, cy, dx, dy in [
        (43, height - 49, corner_len, -corner_len),
        (width - 43, height - 49, -corner_len, -corner_len),
        (43, 49, corner_len, corner_len),
        (width - 43, 49, -corner_len, corner_len),
    ]:
        c.line(cx, cy, cx + dx, cy)
        c.line(cx, cy, cx, cy + dy)
        c.saveState()
        c.setFillColor(AMBER)
        dot_x = cx + (6 if dx > 0 else -6)
        dot_y = cy + (6 if dy > 0 else -6)
        dd = c.beginPath()
        dd.moveTo(dot_x, dot_y + 3)
        dd.lineTo(dot_x + 3, dot_y)
        dd.lineTo(dot_x, dot_y - 3)
        dd.lineTo(dot_x - 3, dot_y)
        dd.close()
        c.drawPath(dd, stroke=0, fill=1)
        c.restoreState()

    # --- Top Header: Logo Left | MSME Pill Center | Unified Verification Card Right ---
    _draw_logo(c, 64, height - 102, size=34, dark_bg=False)

    # Center MSME Registered pill
    _draw_msme_pill(c, center_x, height - 99, w=206, h=29)

    # Right: Neatly Aligned Unified Verification Box (Cert ID + QR Code)
    vbox_w = 204
    vbox_h = 62
    vbox_x = width - 64 - vbox_w
    vbox_y = height - 118

    c.saveState()
    c.setFillColor(WHITE)
    c.setStrokeColor(BORDER)
    c.setLineWidth(1.0)
    c.roundRect(vbox_x, vbox_y, vbox_w, vbox_h, 8, stroke=1, fill=1)

    # Subtle green accent strip along left edge of verification card
    c.setFillColor(GREEN)
    c.roundRect(vbox_x, vbox_y, 5, vbox_h, 4, stroke=0, fill=1)
    c.rect(vbox_x + 3, vbox_y, 2, vbox_h, stroke=0, fill=1)

    # Left section: Certificate ID info
    text_left_x = vbox_x + 14
    c.setFont("Helvetica-Bold", 6.0)
    c.setFillColor(GREEN)
    c.drawString(text_left_x, vbox_y + 44, "VERIFIED CERTIFICATE ID")

    c.setFont("Helvetica-Bold", 11.4)
    c.setFillColor(OBSIDIAN)
    c.drawString(text_left_x, vbox_y + 27, certificate_id)

    c.setFont("Helvetica", 6.1)
    c.setFillColor(MUTED)
    c.drawString(text_left_x, vbox_y + 13, "korenta.online/verify")

    # Vertical hairline divider before QR code
    qr_div_x = vbox_x + vbox_w - 62
    c.setStrokeColor(BORDER_LIGHT)
    c.setLineWidth(0.8)
    c.line(qr_div_x, vbox_y + 8, qr_div_x, vbox_y + vbox_h - 8)

    # Right section: Scannable QR Code + label
    qr_size = 44
    qr_x = qr_div_x + (62 - qr_size) / 2
    qr_y = vbox_y + 13
    _draw_qr_code(c, verify_url, qr_x, qr_y, qr_size)
    c.setFont("Helvetica-Bold", 4.9)
    c.setFillColor(MUTED)
    c.drawCentredString(qr_div_x + 31, vbox_y + 5.5, "SCAN TO VERIFY")
    c.restoreState()

    # --- Main Certificate Title ---
    c.setFont("Helvetica-Bold", 8.8)
    c.setFillColor(AMBER_DARK)
    c.drawCentredString(
        center_x,
        height - 150,
        f"{settings.LEGAL_NAME.upper()}   •   OFFICIAL INTERNSHIP CREDENTIAL",
    )

    c.setFont("Times-Bold", 38)
    c.setFillColor(OBSIDIAN)
    c.drawCentredString(center_x, height - 194, "Certificate of Completion")

    # Divider with gold diamond
    c.setStrokeColor(AMBER_BORDER)
    c.setLineWidth(1.0)
    c.line(center_x - 210, height - 208, center_x - 14, height - 208)
    c.line(center_x + 14, height - 208, center_x + 210, height - 208)
    c.setFillColor(AMBER)
    d = c.beginPath()
    d.moveTo(center_x, height - 202)
    d.lineTo(center_x + 7, height - 208)
    d.lineTo(center_x, height - 214)
    d.lineTo(center_x - 7, height - 208)
    d.close()
    c.drawPath(d, stroke=0, fill=1)

    # --- Recipient Editorial Hierarchy ---
    c.setFont("Helvetica", 10.0)
    c.setFillColor(MUTED)
    c.drawCentredString(center_x, height - 237, "THIS CERTIFICATE IS PROUDLY PRESENTED TO")

    c.setFont("Times-BoldItalic", 36)
    c.setFillColor(OBSIDIAN)
    c.drawCentredString(center_x, height - 280, student_name)

    name_w = min(max(c.stringWidth(student_name, "Times-BoldItalic", 36) + 72, 280), 560)
    c.setStrokeColor(GOLD)
    c.setLineWidth(1.1)
    c.line(center_x - name_w / 2, height - 290, center_x + name_w / 2, height - 290)
    c.setStrokeColor(OBSIDIAN)
    c.setLineWidth(0.5)
    c.line(center_x - name_w / 2 + 24, height - 293, center_x + name_w / 2 - 24, height - 293)

    formatted_college = format_college_name(college_name)
    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(SLATE)
    c.drawCentredString(center_x, height - 313, formatted_college)

    # --- Achievement Statement ---
    statement_style = ParagraphStyle(
        "CertStatement",
        fontName="Helvetica",
        fontSize=11.4,
        leading=17.6,
        textColor=SLATE,
        alignment=TA_CENTER,
    )
    duration_label = (
        "3-Month (90 Days)" if duration_days == 90 else "1-Month (30 Days)" if duration_days == 30 else f"{duration_days}-Day"
    )
    statement = Paragraph(
        f"for successfully completing the <b>{duration_label} Virtual Internship</b> in "
        f"<b><font color='#0B1120'>{domain_title}</font></b> at <b>{settings.LEGAL_NAME}</b>, "
        f"conducted from <b>{start_date.strftime('%B %d, %Y')}</b> to "
        f"<b>{end_date.strftime('%B %d, %Y')}</b>. The intern fulfilled all assigned milestone tasks, "
        f"submitted verifiable proof of work, and demonstrated strong technical execution.",
        statement_style,
    )
    st_w = width - 208
    _, st_h = statement.wrap(st_w, 120)
    statement.drawOn(c, (width - st_w) / 2, height - 329 - st_h)

    # --- Bottom Signature Strip: Founder Left | Award Seal Center | CHRO Right ---
    base_y = 114
    left_cx = 172
    right_cx = width - 172

    # Left: Founder Signature (Pushkar Kumar)
    _draw_signature_image(
        c,
        settings.FOUNDER_SIGNATURE_PATH,
        center_x=left_cx,
        baseline_y=base_y + 8,
        max_width=152,
        max_height=44,
    )
    c.setStrokeColor(OBSIDIAN)
    c.setLineWidth(1)
    c.line(left_cx - 96, base_y + 8, left_cx + 96, base_y + 8)
    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(OBSIDIAN)
    c.drawCentredString(left_cx, base_y - 7, settings.FOUNDER_NAME)
    c.setFont("Helvetica-Bold", 7.8)
    c.setFillColor(GOLD)
    c.drawCentredString(left_cx, base_y - 19, settings.FOUNDER_TITLE.upper())

    # Center: Official Gold Award Seal
    c.saveState()
    c.setFillColor(OBSIDIAN)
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

    # Right: CHRO Signature (Meraj Fathima)
    _draw_signature_image(
        c,
        settings.CEO_SIGNATURE_PATH,
        center_x=right_cx,
        baseline_y=base_y + 8,
        max_width=152,
        max_height=44,
    )
    c.setStrokeColor(OBSIDIAN)
    c.setLineWidth(1)
    c.line(right_cx - 96, base_y + 8, right_cx + 96, base_y + 8)
    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(OBSIDIAN)
    c.drawCentredString(right_cx, base_y - 7, settings.CHRO_NAME)
    c.setFont("Helvetica-Bold", 7.8)
    c.setFillColor(GOLD)
    c.drawCentredString(right_cx, base_y - 19, settings.CHRO_TITLE.upper())

    # --- Verification Footer inside frame ---
    c.setFont("Helvetica", 7.4)
    c.setFillColor(MUTED)
    c.drawCentredString(
        center_x,
        61,
        f"Issued: {issue_date.strftime('%B %d, %Y')}   •   Ref: {enrollment_id}   •   MSME (Udyam): {settings.MSME_UDYAM_NUMBER}   •   Verify: {verify_url}   •   {settings.SUPPORT_EMAIL}",
    )

    c.showPage()
    c.save()
    buffer.seek(0)
    return buffer
