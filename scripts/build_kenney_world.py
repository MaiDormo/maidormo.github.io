#!/usr/bin/env python3
"""
Build MaiDormo Valley pixel assets from the CC0 Kenney Tiny Town tileset
(asset-raw/kenney_tiny-town.zip) with gentle Warm Zine color harmony +
matching 16x16 Kenney-style character sprites (4-frame walk cycle).

Outputs under public/world/:
  - kenney_town.png  (192x176, 12x11 tiles, palette-harmonized CC0 Tiny Town)
  - characters.png   (192x32, 12x2 sprites, 16x16 each)
"""
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
import colorsys
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ZIP_PATH = ROOT / "asset-raw" / "kenney_tiny-town.zip"
OUT = ROOT / "public" / "world"
OUT.mkdir(parents=True, exist_ok=True)


def hx(h: str, a: int = 255) -> tuple[int, int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def harmonize_kenney(img: Image.Image) -> Image.Image:
    """
    Gently warm-grade Kenney Tiny Town toward the site's Warm Zine palette
    (#f6f3ec paper, #171512 ink, #c2470b international orange) without
    destroying Kenney's crisp hand-crafted contrast.
    """
    src = img.convert("RGBA")
    out = Image.new("RGBA", src.size)
    px_in = src.load()
    px_out = out.load()

    for y in range(src.height):
        for x in range(src.width):
            r, g, b, a = px_in[x, y]
            if a == 0:
                px_out[x, y] = (0, 0, 0, 0)
                continue

            rf, gf, bf = r / 255.0, g / 255.0, b / 255.0
            h, s, v = colorsys.rgb_to_hsv(rf, gf, bf)
            deg = h * 360.0

            # Slightly tame neon meadow lime into warm sunlit sage-green
            if 68 <= deg <= 150 and s > 0.22:
                s *= 0.80
                deg -= 6.0  # slight warm olive shift
                v = min(1.0, v * 0.99)
            # Nudge terracotta/red roofs closer to signature international orange (#c2470b)
            elif (deg <= 24 or deg >= 342) and s > 0.35:
                deg = 16.0 if deg <= 24 else 14.0
                s = min(1.0, s * 1.04)
            # Slightly soften warm dirt/orange paths so they look cohesive
            elif 24 < deg < 55 and s > 0.3:
                s *= 0.92
                v = min(1.0, v * 1.02)

            nr, ng, nb = colorsys.hsv_to_rgb((deg % 360.0) / 360.0, s, v)
            # Very subtle warm-paper lift on bright whites/greys
            nr = min(1.0, nr * 1.01 + 0.012 * (1 - s))
            ng = min(1.0, ng * 1.00 + 0.008 * (1 - s))
            nb = max(0.0, nb * 0.97)
            px_out[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)

    return out


# Kenney-matched character palette (exact dark plum-espresso outline!)
T = (0, 0, 0, 0)
K = {
    "out": hx("#33212d"),       # Kenney Tiny Town outline color
    "skin_hi": hx("#f7d6b5"),
    "skin": hx("#eab98a"),
    "skin_lo": hx("#cc9164"),
    "hair_hi": hx("#5c4338"),
    "hair": hx("#3c2a24"),
    "accent_hi": hx("#e56527"),
    "accent": hx("#c2470b"),
    "accent_lo": hx("#8e3005"),
    "coat_hi": hx("#595652"),
    "coat": hx("#3d3a36"),
    "coat_lo": hx("#272421"),
    "slate_hi": hx("#8ea6b5"),
    "slate": hx("#698190"),
    "slate_lo": hx("#4a5f6d"),
    "sage_hi": hx("#86a678"),
    "sage": hx("#628357"),
    "sage_lo": hx("#46623f"),
    "cream": hx("#f8f4ea"),
    "paper": hx("#e8e0cf"),
    "gold": hx("#e8b85c"),
    "boots": hx("#3b2822"),
    "shadow": hx("#231920", 72),
}


def put(im: Image.Image, x: int, y: int, c: tuple[int, int, int, int]):
    if 0 <= x < im.width and 0 <= y < im.height and c != T:
        im.putpixel((x, y), c)


def fill(im: Image.Image, x: int, y: int, w: int, h: int, c: tuple[int, int, int, int]):
    for j in range(y, y + h):
        for i in range(x, x + w):
            put(im, i, j, c)


def draw_kenney_char(
    im: Image.Image,
    ox: int,
    oy: int,
    direction: str,
    phase: int,  # 0=idle, 1=stepL, 2=stepR
    body: str,
    body_hi: str,
    scarf: str,
    hat: str | None = None,
):
    """Draw a chunky, cute 16x16 villager matching Kenney Tiny Town's Sample.png style."""
    bob = -1 if phase in (1, 2) else 0
    O = K["out"]

    # Ground oval shadow
    fill(im, ox + 4, oy + 14, 8, 2, K["shadow"])
    fill(im, ox + 5, oy + 13, 6, 1, K["shadow"])

    # Rounded head outline (y = 2..8 + bob)
    fill(im, ox + 5, oy + 1 + bob, 6, 1, O)
    fill(im, ox + 4, oy + 2 + bob, 8, 6, O)
    fill(im, ox + 5, oy + 2 + bob, 6, 5, K["skin"])
    fill(im, ox + 5, oy + 2 + bob, 5, 2, K["skin_hi"])
    fill(im, ox + 5, oy + 6 + bob, 6, 1, K["skin_lo"])

    # Hair or runner cap
    if hat:
        fill(im, ox + 4, oy + 1 + bob, 8, 3, O)
        fill(im, ox + 5, oy + 1 + bob, 6, 2, K[hat])
        fill(im, ox + 6, oy + 1 + bob, 3, 1, K["accent_hi"])
        if direction == "right":
            fill(im, ox + 10, oy + 3 + bob, 3, 1, O)
            fill(im, ox + 10, oy + 2 + bob, 2, 1, K[hat])
        elif direction == "down":
            fill(im, ox + 5, oy + 3 + bob, 6, 1, K["accent_lo"])
    else:
        fill(im, ox + 5, oy + 1 + bob, 6, 2, K["hair"])
        fill(im, ox + 6, oy + 1 + bob, 3, 1, K["hair_hi"])
        put(im, ox + 4, oy + 2 + bob, O)
        put(im, ox + 11, oy + 2 + bob, O)
        if direction == "up":
            fill(im, ox + 5, oy + 2 + bob, 6, 5, K["hair"])
            fill(im, ox + 6, oy + 2 + bob, 4, 2, K["hair_hi"])
        elif direction == "right":
            fill(im, ox + 5, oy + 2 + bob, 3, 4, K["hair"])

    # Expressive tiny eyes
    if direction == "down":
        put(im, ox + 6, oy + 5 + bob, O)
        put(im, ox + 9, oy + 5 + bob, O)
    elif direction == "right":
        put(im, ox + 9, oy + 5 + bob, O)

    # Rounded torso + scarf (y = 8..12 + bob)
    fill(im, ox + 4, oy + 8 + bob, 8, 5, O)
    fill(im, ox + 5, oy + 8 + bob, 6, 4, K[body])
    fill(im, ox + 5, oy + 9 + bob, 2, 2, K[body_hi])
    # Scarf band right under chin
    fill(im, ox + 5, oy + 8 + bob, 6, 1, K[scarf])
    if direction == "right":
        put(im, ox + 4, oy + 9 + bob, K[scarf])
        put(im, ox + 3, oy + 9 + bob, O)
    elif direction == "down":
        put(im, ox + 8, oy + 9 + bob, K[scarf])

    # Tiny arms swinging gently
    arm_l_y = 9 + bob + (1 if phase == 2 else 0)
    arm_r_y = 9 + bob + (1 if phase == 1 else 0)
    if direction in ("down", "up"):
        fill(im, ox + 3, oy + arm_l_y, 2, 3, O)
        put(im, ox + 4, oy + arm_l_y + 1, K[body])
        fill(im, ox + 11, oy + arm_r_y, 2, 3, O)
        put(im, ox + 11, oy + arm_r_y + 1, K[body])

    # Feet cleanly attached to torso (no 1px gap on bob!)
    if phase == 0:
        fill(im, ox + 5, oy + 12, 2, 3, O)
        fill(im, ox + 9, oy + 12, 2, 3, O)
        put(im, ox + 5, oy + 13, K["boots"])
        put(im, ox + 9, oy + 13, K["boots"])
    elif phase == 1:
        fill(im, ox + 4, oy + 11, 3, 2, O)
        fill(im, ox + 9, oy + 12, 3, 2, O)
        put(im, ox + 5, oy + 11, K["boots"])
        put(im, ox + 10, oy + 12, K["boots"])
    else:
        fill(im, ox + 5, oy + 12, 3, 2, O)
        fill(im, ox + 9, oy + 11, 3, 2, O)
        put(im, ox + 6, oy + 12, K["boots"])
        put(im, ox + 10, oy + 11, K["boots"])


def build_characters() -> Image.Image:
    # 12 columns x 2 rows of 16x16 sprites
    im = Image.new("RGBA", (12 * 16, 2 * 16), T)

    # Row 0: Player (Elia — charcoal hoodie + international orange scarf)
    # 0..2: down (idle, stepL, stepR)
    # 3..5: up
    # 6..8: right (flipped for left)
    for idx, (d, p) in enumerate([
        ("down", 0), ("down", 1), ("down", 2),
        ("up", 0), ("up", 1), ("up", 2),
        ("right", 0), ("right", 1), ("right", 2),
    ]):
        draw_kenney_char(im, idx * 16, 0, d, p, "coat", "coat_hi", "accent")

    # Row 1:
    # 0..1: Town Guide NPC (slate jacket + gold scarf, subtle idle breathe)
    draw_kenney_char(im, 0 * 16, 16, "down", 0, "slate", "slate_hi", "gold")
    draw_kenney_char(im, 1 * 16, 16, "down", 1, "slate", "slate_hi", "gold")
    # 2..4: City Runner NPC (sage athletic tee + orange cap, 3 frames: idle, stepL, stepR)
    draw_kenney_char(im, 2 * 16, 16, "right", 0, "sage", "sage_hi", "cream", hat="accent")
    draw_kenney_char(im, 3 * 16, 16, "right", 1, "sage", "sage_hi", "cream", hat="accent")
    draw_kenney_char(im, 4 * 16, 16, "right", 2, "sage", "sage_hi", "cream", hat="accent")

    # 5: tiny football
    ox, oy = 5 * 16, 16
    fill(im, ox + 5, oy + 11, 6, 2, K["shadow"])
    fill(im, ox + 5, oy + 5, 6, 6, K["out"])
    fill(im, ox + 6, oy + 6, 4, 4, K["cream"])
    put(im, ox + 7, oy + 7, K["out"])
    put(im, ox + 8, oy + 8, K["out"])

    # 6: crisp interaction `!` bubble
    ox, oy = 6 * 16, 16
    fill(im, ox + 3, oy + 1, 10, 10, K["out"])
    fill(im, ox + 4, oy + 2, 8, 8, K["cream"])
    fill(im, ox + 6, oy + 11, 4, 2, K["out"])
    fill(im, ox + 7, oy + 11, 2, 1, K["cream"])
    fill(im, ox + 7, oy + 3, 2, 4, K["accent"])
    fill(im, ox + 7, oy + 8, 2, 1, K["accent"])

    # 7: warm glowing street lantern (Kenney-styled outline)
    ox, oy = 7 * 16, 16
    fill(im, ox + 5, oy + 13, 6, 2, K["shadow"])
    fill(im, ox + 7, oy + 7, 2, 7, K["out"])
    fill(im, ox + 5, oy + 2, 6, 6, K["out"])
    fill(im, ox + 6, oy + 3, 4, 4, K["gold"])
    fill(im, ox + 6, oy + 3, 3, 2, K["cream"])
    fill(im, ox + 4, oy + 1, 8, 2, K["out"])

    # 8: crisp race km marker post
    ox, oy = 8 * 16, 16
    fill(im, ox + 5, oy + 13, 6, 2, K["shadow"])
    fill(im, ox + 5, oy + 3, 6, 11, K["out"])
    fill(im, ox + 6, oy + 4, 4, 9, K["cream"])
    fill(im, ox + 6, oy + 5, 4, 3, K["accent"])

    # 9 & 10: tiny football goals L / R
    for ox, flip in [(9 * 16, False), (10 * 16, True)]:
        post_x = ox + 3 if flip else ox + 11
        net_start = ox + 5 if flip else ox + 6
        fill(im, post_x, oy + 2, 2, 13, K["cream"])
        fill(im, ox + (3 if flip else 5), oy + 2, 8, 2, K["cream"])
        fill(im, ox + (3 if flip else 5), oy + 13, 8, 2, K["cream"])
        for y in range(4, 13, 2):
            for x in range(net_start, net_start + 5, 2):
                put(im, x, oy + y, K["paper"])

    return im


def main():
    if not ZIP_PATH.exists():
        raise FileNotFoundError(f"Missing {ZIP_PATH}")
    with ZipFile(ZIP_PATH) as zf:
        raw = zf.read("Tilemap/tilemap_packed.png")
    kenney = Image.open(BytesIO(raw))
    graded = harmonize_kenney(kenney)
    graded.save(OUT / "kenney_town.png")

    chars = build_characters()
    chars.save(OUT / "characters.png")
    print("Built kenney_town.png and characters.png in", OUT)


if __name__ == "__main__":
    main()
