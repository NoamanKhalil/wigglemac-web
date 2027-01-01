#!/usr/bin/env python3
"""Render Wiggle blog share images.

The eleven original /assets/blog/{slug}.jpg files are the reference and are
never overwritten. This script draws the seven posts that had no image, in
that same layout, and writes a {slug}-dark.jpg for every post by lifting the
shadows of the default image so the art still reads on a dark page.

Comparison pages linked from Keep reading get the same treatment under
/assets/compare/.

Requires Pillow and numpy. Fonts are the OFL Space Grotesk files next to this
script.

    python3 scripts/render-blog-images.py
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
FONT_DIR = Path(__file__).resolve().parent / "fonts"
BLOG = ROOT / "assets" / "blog"
COMPARE = ROOT / "assets" / "compare"

W, H = 1200, 630
INK = (20, 18, 26)  # #14121A
CREAM = (243, 239, 230)  # #F3EFE6
BADGE = (196, 193, 204)

# Label and icon colours sampled from the original share images.
# They are the spectrum tokens, lifted so they read on ink.
ACCENT = {
    "Getting started": (119, 176, 255),
    "Asking": (249, 137, 183),
    "Models": (249, 193, 20),
    "Privacy": (81, 206, 128),
    "The app": (253, 116, 100),
    "Comparison": (196, 168, 255),
}

STRIPES = (
    (66, 133, 245),
    (148, 107, 219),
    (227, 97, 148),
    (237, 77, 61),
    (250, 189, 26),
    (56, 179, 102),
)

# Posts that already have a designed {slug}.jpg. Do not redraw them.
ORIGINALS = {
    "what-is-wiggle",
    "shake-to-open",
    "chat-screenshot-or-voice",
    "which-model",
    "your-own-key",
    "screenshots",
    "voice",
    "no-account",
    "same-spots",
    "workflow",
    "early-access",
}

# Short lines match the voice of the original cards. The page title sits
# under the image in the Keep reading card, so the image stays a line or two.
NEW_POSTS = [
    {
        "slug": "voice-ai-assistant-for-mac",
        "category": "Privacy",
        "lines": ["Not Siri.", "At the cursor."],
        "icon": "mic",
    },
    {
        "slug": "ai-assistants-for-mac",
        "category": "The app",
        "lines": ["Cursor first."],
        "icon": "tiles",
    },
    {
        "slug": "ollama-mac-app",
        "category": "Models",
        "lines": ["Ollama, at", "the cursor."],
        "icon": "chip",
    },
    {
        "slug": "cursor-gets-bigger-when-you-shake-it",
        "category": "Getting started",
        "lines": ["That growth", "is macOS."],
        "icon": "cursor",
    },
    {
        "slug": "does-chatgpt-mac-send-your-screen",
        "category": "Privacy",
        "lines": ["Attached means", "uploaded."],
        "icon": "upload",
    },
    {
        "slug": "stuck-in-a-mac-app",
        "category": "Asking",
        "lines": ["Shake where", "you're stuck."],
        "icon": "window",
    },
    {
        "slug": "automate-repetitive-clicks-mac",
        "category": "Asking",
        "lines": ["Record the clicks", "once."],
        "icon": "click",
    },
    {
        "slug": "cursor-disappeared-mac",
        "category": "Getting started",
        "lines": ["Shake to", "find it."],
        "icon": "cursor",
    },
    {
        "slug": "how-to-install-ollama-on-mac",
        "category": "Models",
        "lines": ["Install Ollama", "on a Mac."],
        "icon": "chip",
    },
]

COMPARE_CARDS = [
    {
        "slug": "chatgpt-mac",
        "category": "Comparison",
        "lines": ["A chat app,", "or the cursor."],
        "icon": "tiles",
    },
    {
        "slug": "claude-desktop",
        "category": "Comparison",
        "lines": ["Claude's app,", "or your key."],
        "icon": "key",
    },
    {
        "slug": "raycast-ai",
        "category": "Comparison",
        "lines": ["A launcher,", "or the cursor."],
        "icon": "cursor",
    },
    {
        "slug": "keyboard-maestro",
        "category": "Comparison",
        "lines": ["Macros, or", "a replay."],
        "icon": "click",
    },
]


def load_fonts():
    bold = str(FONT_DIR / "SpaceGrotesk-Bold.ttf")
    medium = str(FONT_DIR / "SpaceGrotesk-Medium.ttf")
    return {
        "label": ImageFont.truetype(medium, 27),
        "headline": ImageFont.truetype(bold, 72),
        "headline_sm": ImageFont.truetype(bold, 64),
        "badge": ImageFont.truetype(medium, 22),
    }


def background(accent):
    """Soft wash of the accent colour in the top-right, on ink.

    The centre and strength are tuned so the top-right corner matches the
    original cards (a hint of colour, not a spotlight). A fixed dither keeps
    the JPEG from banding, and stays the same every run.
    """
    yy, xx = np.mgrid[0:H, 0:W]
    dist = np.sqrt((xx - 1500) ** 2 + (yy + 200) ** 2)
    t = np.exp(-((dist / 900) ** 2)) * 0.18
    t = t[..., None]
    base = np.array(INK, dtype=np.float32)
    tint = np.array(accent, dtype=np.float32)
    arr = base * (1 - t) + tint * t
    rng = np.random.default_rng(2026)
    arr = arr + rng.uniform(-0.7, 0.7, arr.shape)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def adapt_dark(image):
    """Lift shadows so the same art separates from an ink page.

    Highlights (the cream type, the mark) stay put. The ink field moves up
    toward a slightly lighter panel, and the accent wash comes with it.
    """
    arr = np.asarray(image.convert("RGB")).astype(np.float32)
    lum = 0.2126 * arr[:, :, 0] + 0.7152 * arr[:, :, 1] + 0.0722 * arr[:, :, 2]
    scale = np.clip((210.0 - lum) / 210.0, 0, 1)[..., None]
    lift = np.array([16, 14, 23], dtype=np.float32)
    out = np.clip(arr + lift * scale, 0, 255).astype(np.uint8)
    return Image.fromarray(out, "RGB")


def paste_rgba(base, overlay, xy):
    base.paste(overlay, xy, overlay)


def draw_mark(size=46):
    """Rounded spectrum tile with the Wiggle pointer, matching the originals."""
    scale = 4
    s = size * scale
    tile = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    mask = Image.new("L", (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, s - 1, s - 1), radius=int(s * 0.22), fill=255)
    stripes = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stripes)
    for i, color in enumerate(STRIPES):
        y0 = int(round(i * s / 6))
        y1 = int(round((i + 1) * s / 6))
        sd.rectangle((0, y0, s, y1), fill=color + (255,))
    stripes.putalpha(mask)
    # Pointer, same polygon as the header cursor.
    pts = [
        (0.18, 0.16),
        (0.18, 0.78),
        (0.40, 0.64),
        (0.55, 0.88),
        (0.70, 0.83),
        (0.55, 0.60),
        (0.84, 0.60),
    ]
    cursor = [(px * s, py * s) for px, py in pts]
    cd = ImageDraw.Draw(stripes)
    cd.polygon(cursor, fill=(255, 253, 248, 255))
    return stripes.resize((size, size), Image.Resampling.LANCZOS)


def icon_layer(kind, color):
    """A 260px icon, drawn large and scaled down so the stroke stays smooth."""
    scale = 4
    side = 220 * scale
    layer = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    stroke = 14 * scale
    c = color + (255,)

    def cursor_poly(x, y, s):
        rel = [
            (0, 0),
            (0, 0.815),
            (0.289, 0.637),
            (0.489, 0.944),
            (0.689, 0.889),
            (0.494, 0.589),
            (0.889, 0.589),
        ]
        return [(x + px * s, y + py * s) for px, py in rel]

    if kind == "cursor":
        d.polygon(cursor_poly(36 * scale, 28 * scale, 150 * scale), fill=c)
    elif kind == "tiles":
        w = 52 * scale
        gap = 16 * scale
        y = 78 * scale
        x0 = 22 * scale
        for i in range(3):
            x = x0 + i * (w + gap)
            d.rounded_rectangle((x, y, x + w, y + w), radius=10 * scale, outline=c, width=stroke)
    elif kind == "mic":
        cx, head_top = 110 * scale, 28 * scale
        hw, hh = 28 * scale, 48 * scale
        d.rounded_rectangle(
            (cx - hw, head_top, cx + hw, head_top + hh * 2),
            radius=hw,
            outline=c,
            width=stroke,
        )
        arc_box = (cx - 52 * scale, head_top + 36 * scale, cx + 52 * scale, head_top + 130 * scale)
        d.arc(arc_box, 20, 160, fill=c, width=stroke)
        d.line((cx, head_top + 128 * scale, cx, head_top + 156 * scale), fill=c, width=stroke)
        d.line(
            (cx - 28 * scale, head_top + 156 * scale, cx + 28 * scale, head_top + 156 * scale),
            fill=c,
            width=stroke,
        )
    elif kind == "chip":
        box = (48 * scale, 48 * scale, 172 * scale, 172 * scale)
        d.rounded_rectangle(box, radius=28 * scale, outline=c, width=stroke)
        d.ellipse(
            (88 * scale, 88 * scale, 132 * scale, 132 * scale),
            outline=c,
            width=stroke,
        )
    elif kind == "upload":
        d.rounded_rectangle(
            (24 * scale, 64 * scale, 148 * scale, 176 * scale),
            radius=16 * scale,
            outline=c,
            width=stroke,
        )
        d.line((52 * scale, 128 * scale, 120 * scale, 128 * scale), fill=c, width=stroke)
        # Arrow sits clear of the frame, leaving toward the top-right.
        x0, y0 = 156 * scale, 78 * scale
        x1, y1 = 204 * scale, 30 * scale
        d.line((x0, y0, x1, y1), fill=c, width=stroke)
        d.line((x1 - 32 * scale, y1, x1, y1), fill=c, width=stroke)
        d.line((x1, y1, x1, y1 + 32 * scale), fill=c, width=stroke)
    elif kind == "window":
        d.rounded_rectangle(
            (28 * scale, 40 * scale, 192 * scale, 176 * scale),
            radius=16 * scale,
            outline=c,
            width=stroke,
        )
        d.line((28 * scale, 78 * scale, 192 * scale, 78 * scale), fill=c, width=stroke)
        d.polygon(cursor_poly(96 * scale, 96 * scale, 72 * scale), fill=c)
    elif kind == "click":
        d.ellipse((48 * scale, 48 * scale, 172 * scale, 172 * scale), outline=c, width=stroke)
        d.ellipse((78 * scale, 78 * scale, 142 * scale, 142 * scale), fill=c)
    elif kind == "key":
        d.ellipse((28 * scale, 68 * scale, 112 * scale, 152 * scale), outline=c, width=stroke)
        d.line((104 * scale, 110 * scale, 188 * scale, 110 * scale), fill=c, width=stroke)
        d.line((156 * scale, 110 * scale, 156 * scale, 142 * scale), fill=c, width=stroke)
        d.line((180 * scale, 110 * scale, 180 * scale, 136 * scale), fill=c, width=stroke)
    else:
        raise SystemExit(f"unknown icon {kind}")

    # Trim fully transparent edges, then fit in 220px.
    bbox = layer.getbbox()
    if bbox:
        layer = layer.crop(bbox)
    layer.thumbnail((220, 220), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (260, 260), (0, 0, 0, 0))
    canvas.paste(layer, ((260 - layer.width) // 2, (260 - layer.height) // 2), layer)
    return canvas


def render_card(spec, fonts):
    accent = ACCENT[spec["category"]]
    image = background(accent).convert("RGBA")
    draw = ImageDraw.Draw(image)
    draw.text((68, 58), spec["category"], font=fonts["label"], fill=accent)

    headline = fonts["headline"]
    widest = max(draw.textlength(line, font=headline) for line in spec["lines"])
    if widest > 640:
        headline = fonts["headline_sm"]
    y = 128
    for line in spec["lines"]:
        draw.text((68, y), line, font=headline, fill=CREAM)
        y += 96

    mark = draw_mark(46)
    paste_rgba(image, mark, (64, 516))
    draw.text((124, 527), "Wiggle blog", font=fonts["badge"], fill=BADGE)

    icon = icon_layer(spec["icon"], accent)
    paste_rgba(image, icon, (900, 168))
    return image.convert("RGB")


def save_jpg(image, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, "JPEG", quality=90, subsampling=0, optimize=True)


def write_pair(spec, folder, fonts, overwrite_default):
    default_path = folder / f"{spec['slug']}.jpg"
    dark_path = folder / f"{spec['slug']}-dark.jpg"
    if overwrite_default or not default_path.exists():
        save_jpg(render_card(spec, fonts), default_path)
        print("wrote", default_path.relative_to(ROOT))
    else:
        print("kept ", default_path.relative_to(ROOT))
    source = Image.open(default_path)
    save_jpg(adapt_dark(source), dark_path)
    print("wrote", dark_path.relative_to(ROOT))


def main():
    fonts = load_fonts()
    for spec in NEW_POSTS:
        if spec["slug"] in ORIGINALS:
            raise SystemExit(f"{spec['slug']} is an original; refusing to redraw it")
        write_pair(spec, BLOG, fonts, overwrite_default=True)
    for slug in sorted(ORIGINALS):
        default_path = BLOG / f"{slug}.jpg"
        if not default_path.exists():
            raise SystemExit(f"missing original {default_path}")
        dark_path = BLOG / f"{slug}-dark.jpg"
        save_jpg(adapt_dark(Image.open(default_path)), dark_path)
        print("wrote", dark_path.relative_to(ROOT))
    for spec in COMPARE_CARDS:
        write_pair(spec, COMPARE, fonts, overwrite_default=True)

    expected = [BLOG / f"{slug}.jpg" for slug in ORIGINALS]
    expected += [BLOG / f"{spec['slug']}.jpg" for spec in NEW_POSTS]
    expected += [BLOG / f"{slug}-dark.jpg" for slug in ORIGINALS]
    expected += [BLOG / f"{spec['slug']}-dark.jpg" for spec in NEW_POSTS]
    for path in expected:
        with Image.open(path) as im:
            if im.size != (W, H):
                raise SystemExit(f"{path} is {im.size}, expected {(W, H)}")
    print("ok", len(expected), "blog images")


if __name__ == "__main__":
    main()
