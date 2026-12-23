"""Generate realistic transparent PNG digital signatures for Korenta leadership.

Outputs:
- backend/assets/founder_signature.png -> Pushkar Kumar (Founder)
- backend/assets/ceo_signature.png     -> Meraj Fathima (CHRO)
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ASSETS_DIR = Path(__file__).resolve().parent.parent / "assets"
FOUNDER_PATH = ASSETS_DIR / "founder_signature.png"
CEO_PATH = ASSETS_DIR / "ceo_signature.png"

FOUNDER_FONTS = [
    r"C:\Windows\Fonts\VLADIMIR.TTF",
    r"C:\Windows\Fonts\FREESCPT.TTF",
    r"C:\Windows\Fonts\LHANDW.TTF",
    r"C:\Windows\Fonts\segoesc.ttf",
]

CEO_FONTS = [
    r"C:\Windows\Fonts\FREESCPT.TTF",
    r"C:\Windows\Fonts\BRUSHSCI.TTF",
    r"C:\Windows\Fonts\LHANDW.TTF",
    r"C:\Windows\Fonts\segoesc.ttf",
    r"C:\Windows\Fonts\VLADIMIR.TTF",
]


def _pick_font(candidates: list[str], size: int):
    for fp in candidates:
        if Path(fp).is_file():
            try:
                return ImageFont.truetype(fp, size=size)
            except Exception:
                continue
    return None


def _render_signature(
    *,
    text: str,
    output_path: Path,
    font_candidates: list[str],
    font_size: int,
    shear: float,
    ink_color: tuple[int, int, int, int],
    accent_ink: tuple[int, int, int, int],
    flourish_style: str = "swoop",
) -> Path:
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    w, h = 1280, 380
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    font = _pick_font(font_candidates, size=font_size)
    if font is not None:
        bbox = draw.textbbox((0, 0), text, font=font)
        tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]
        tx = (w - tw) / 2 - bbox[0]
        ty = (h - th) / 2 - bbox[1] - 30

        temp = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        tdraw = ImageDraw.Draw(temp)
        tdraw.text((tx, ty), text, font=font, fill=ink_color)

        slanted = temp.transform(
            (w, h),
            Image.AFFINE,
            (1, shear, -shear * h * 0.52, 0, 1, 0),
            resample=Image.BICUBIC,
        )
        img.alpha_composite(slanted)
    else:
        pts = [
            (160, 210), (220, 120), (290, 190), (360, 145), (430, 195),
            (520, 130), (610, 190), (700, 145), (790, 190), (880, 140),
            (980, 185), (1080, 165),
        ]
        draw.line(pts, fill=ink_color, width=10, joint="curve")

    # Distinct fountain-pen underline flourish
    flourish_pts = []
    steps = 120
    for i in range(steps + 1):
        t = i / steps
        x = 180 + t * 920
        if flourish_style == "double_arc":
            y = 276 - math.sin(t * math.pi) * 10 + math.sin(t * math.pi * 2) * 5
        else:
            y = 274 + math.sin(t * math.pi * 1.15) * 10 - (t ** 2) * 18
        flourish_pts.append((x, y))

    for i in range(len(flourish_pts) - 1):
        t = i / len(flourish_pts)
        stroke_w = max(2, int(7.0 * (1 - 0.62 * abs(t - 0.38))))
        draw.line([flourish_pts[i], flourish_pts[i + 1]], fill=accent_ink, width=stroke_w)

    bbox = img.getbbox()
    if bbox:
        pad = 18
        img = img.crop(
            (
                max(0, bbox[0] - pad),
                max(0, bbox[1] - pad),
                min(w, bbox[2] + pad),
                min(h, bbox[3] + pad),
            )
        )

    target_w = 600
    target_h = max(1, int(img.height * (target_w / img.width)))
    img = img.resize((target_w, target_h), Image.Resampling.LANCZOS)
    img.save(output_path, "PNG")
    return output_path


def generate_all_signatures():
    f_out = _render_signature(
        text="Pushkar Kumar",
        output_path=FOUNDER_PATH,
        font_candidates=FOUNDER_FONTS,
        font_size=168,
        shear=0.14,
        ink_color=(15, 23, 42, 245),
        accent_ink=(30, 41, 59, 210),
        flourish_style="swoop",
    )
    c_out = _render_signature(
        text="Meraj Fathima",
        output_path=CEO_PATH,
        font_candidates=CEO_FONTS,
        font_size=196,
        shear=0.17,
        ink_color=(18, 24, 38, 245),
        accent_ink=(30, 41, 59, 200),
        flourish_style="double_arc",
    )
    return f_out, c_out


if __name__ == "__main__":
    f_path, c_path = generate_all_signatures()
    print(f"Founder signature: {f_path} ({f_path.stat().st_size} bytes)")
    print(f"CEO signature:     {c_path} ({c_path.stat().st_size} bytes)")
