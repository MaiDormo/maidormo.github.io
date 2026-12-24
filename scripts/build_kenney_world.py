#!/usr/bin/env python3
"""
Build MaiDormo Valley pixel assets from the CC0 Kenney Tiny Town tileset
(asset-raw/kenney_tiny-town.zip) with gentle Warm Zine color harmony +
matching 16x16 Kenney-style character sprites (4-frame walk cycle).

Outputs under public/world/:
  - kenney_town_spring.png  (192x176, 12x11 tiles, fresh spring & cherry blossom)
  - kenney_town_summer.png  (192x176, 12x11 tiles, Warm Zine summer palette)
  - kenney_town_autumn.png  (192x176, 12x11 tiles, warm ochre & crimson autumn)
  - kenney_town_winter.png  (192x176, 12x11 tiles, snow-blanketed winter)
  - characters.png          (192x32, 12x2 sprites, 16x16 each)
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


def make_spring_kenney(graded: Image.Image) -> Image.Image:
    """
    Fresh Spring Blossom variant of the summer tileset:
      - Bright fresh spring meadow green
      - Yellow wildflowers (2,0) -> pink & cream spring blossoms
      - Golden trees (cols 3, 9..11) -> cherry-blossom pink canopies (#f8ccd6 / #e395a8)
      - Green pines & bushes -> vibrant fresh spring emerald
    """
    src = graded.convert("RGBA")
    out = src.copy()
    px_in = src.load()
    px_out = out.load()

    for y in range(src.height):
        tile_row = y // 16
        for x in range(src.width):
            tile_col = x // 16
            r, g, b, a = px_in[x, y]
            if a == 0:
                continue

            rf, gf, bf = r / 255.0, g / 255.0, b / 255.0
            h, s, v = colorsys.rgb_to_hsv(rf, gf, bf)
            deg = h * 360.0

            # 1) Ground meadow: brighter, crisper spring green + pink blossoms on (2,0)
            is_grass_area = (
                (tile_row <= 3 and tile_col <= 2)
                or (tile_row == 3 and tile_col in (3, 4, 5, 6, 7))
            )
            if is_grass_area:
                if tile_row == 0 and tile_col == 2 and (deg < 55 or deg > 300) and s > 0.25:
                    px_out[x, y] = (248, 190, 206, a) if v < 0.9 else (254, 236, 240, a)
                    continue
                if 55 <= deg <= 165 and s > 0.16 and v > 0.35:
                    nr, ng, nb = colorsys.hsv_to_rgb(
                        (deg + 5.0) / 360.0,
                        min(1.0, s * 1.12),
                        min(1.0, v * 1.05),
                    )
                    px_out[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
                continue

            # 2) Foliage: convert golden trees (col 3, cols 9..11) to crisp 2-tone cherry blossom pink
            is_blossom_tree = tile_row <= 2 and (tile_col == 3 or tile_col >= 9)
            if is_blossom_tree and 20 <= deg <= 62 and s > 0.28 and v > 0.35:
                if v > 0.96:
                    px_out[x, y] = (250, 206, 218, a)
                elif v > 0.85:
                    px_out[x, y] = (218, 134, 158, a)
                else:
                    px_out[x, y] = (176, 98, 122, a)
                continue

            # Fresh vibrant green on remaining spring trees & bushes
            is_green_foliage = tile_row <= 2 and tile_col in (4, 5, 6, 7, 8)
            if is_green_foliage and 55 <= deg <= 165 and s > 0.2 and v > 0.3:
                nr, ng, nb = colorsys.hsv_to_rgb(
                    (deg + 6.0) / 360.0,
                    min(1.0, s * 1.15),
                    min(1.0, v * 1.05),
                )
                px_out[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)

    return out


def make_autumn_kenney(graded: Image.Image) -> Image.Image:
    """
    Rich Golden & Crimson Autumn variant of the summer tileset:
      - Meadow grass -> warm olive-ochre autumn grass + fallen orange/gold leaf flecks
      - Green pines & bushes (cols 4..8) -> deep burnt-orange / crimson maple foliage
      - Golden trees (cols 3, 9..11) -> richer honey-gold & amber foliage
      - Subtle fallen leaves resting on upper roof courses
    """
    src = graded.convert("RGBA")
    out = src.copy()
    px_in = src.load()
    px_out = out.load()

    for y in range(src.height):
        tile_row = y // 16
        local_y = y % 16
        for x in range(src.width):
            tile_col = x // 16
            r, g, b, a = px_in[x, y]
            if a == 0:
                continue

            rf, gf, bf = r / 255.0, g / 255.0, b / 255.0
            h, s, v = colorsys.rgb_to_hsv(rf, gf, bf)
            deg = h * 360.0

            # 1) Ground meadow -> warm golden-olive autumn grass
            is_grass_area = (
                (tile_row <= 3 and tile_col <= 2)
                or (tile_row == 3 and tile_col in (3, 4, 5, 6, 7))
            )
            if is_grass_area:
                if tile_row == 0 and tile_col == 2 and (deg < 55 or deg > 300) and s > 0.25:
                    # Turn summer daisies into fallen terracotta & gold leaf clusters
                    px_out[x, y] = (202, 86, 30, a) if v < 0.88 else (234, 176, 74, a)
                    continue
                if 55 <= deg <= 165 and s > 0.16 and v > 0.35:
                    nr, ng, nb = colorsys.hsv_to_rgb(
                        47.0 / 360.0,
                        min(1.0, s * 0.86),
                        v * 0.94,
                    )
                    px_out[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
                continue

            # 2) Green trees & bushes (cols 4..8) -> warm crimson & burnt-rust autumn maple!
            is_green_foliage = tile_row <= 2 and tile_col in (4, 5, 6, 7, 8)
            if is_green_foliage:
                if tile_col == 5 and tile_row == 2:
                    continue
                if 50 <= deg <= 165 and s > 0.2 and v > 0.28:
                    if v > 0.72:
                        px_out[x, y] = (228, 114, 52, a)
                    elif v > 0.56:
                        px_out[x, y] = (196, 78, 28, a)
                    elif v > 0.42:
                        px_out[x, y] = (156, 54, 22, a)
                    else:
                        px_out[x, y] = (112, 38, 18, a)
                continue

            # 3) Golden trees (cols 3, 9..11) -> deeper honey-gold & amber contrast
            is_gold_foliage = tile_row <= 2 and (tile_col == 3 or tile_col >= 9)
            if is_gold_foliage and 20 <= deg <= 62 and s > 0.25 and v > 0.32:
                nr, ng, nb = colorsys.hsv_to_rgb(
                    33.0 / 360.0,
                    min(1.0, s * 1.08),
                    v * 0.97,
                )
                px_out[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
                continue

            # 4) Occasional warm golden fallen leaf speck on slate roofs (cols 0..2, row 4)
            if (
                tile_row == 4
                and tile_col <= 2
                and v > 0.35
                and local_y in (4, 9, 13)
                and (x * 7 + y * 13) % 29 == 0
            ):
                px_out[x, y] = (232, 178, 78, a)

    return out


def make_winter_kenney(graded: Image.Image) -> Image.Image:
    """
    Create a cohesive Warm-Zine snowy winter variant of the summer tileset:
      - Meadow grass & grass borders -> crisp warm snow blanket (#eef2f5 / #dce4eb)
      - Forest & tree tops -> snow-frosted evergreen pines
      - House roofs (rows 4..5) & castle battlements (row 8) -> cozy snowdrifts along upper ridges
      - Keeps Kenney's crisp outlines, warm timber/stone walls, doors, windows, and terracotta track intact!
    """
    src = graded.convert("RGBA")
    out = src.copy()
    px_in = src.load()
    px_out = out.load()

    for y in range(src.height):
        tile_row = y // 16
        tile_col = 0
        local_y = y % 16
        for x in range(src.width):
            tile_col = x // 16
            r, g, b, a = px_in[x, y]
            if a == 0:
                continue

            rf, gf, bf = r / 255.0, g / 255.0, b / 255.0
            h, s, v = colorsys.rgb_to_hsv(rf, gf, bf)
            deg = h * 360.0

            # 1) Ground grass tiles (rows 0..3, cols 0..2 + cobble tile (7,3) + inner track corners (3..6,3))
            is_grass_area = (
                (tile_row <= 3 and tile_col <= 2)
                or (tile_row == 3 and tile_col in (3, 4, 5, 6, 7))
            )
            if is_grass_area:
                # Replace summer yellow daisies on (2,0) with subtle snowdrift specks
                if tile_row == 0 and tile_col == 2 and (deg < 55 or deg > 300) and s > 0.2:
                    px_out[x, y] = (212, 222, 232, a) if v < 0.85 else (246, 248, 250, a)
                    continue
                if 55 <= deg <= 165 and s > 0.16 and v > 0.35:
                    if v > 0.72:
                        px_out[x, y] = (242, 244, 246, a)
                    elif v > 0.62:
                        px_out[x, y] = (231, 236, 241, a)
                    else:
                        px_out[x, y] = (206, 215, 224, a)
                    continue

            # 2) Trees, bushes, and dense forest canopies (rows 0..2, cols 3..11)
            is_foliage = tile_row <= 2 and tile_col >= 3
            if is_foliage:
                if tile_col == 5 and tile_row == 2:
                    continue
                if (45 <= deg <= 165 or (22 <= deg < 45 and v > 0.55)) and s > 0.22:
                    # Tall cypress trees (cols 3..4, rows 0..1) only get snow on their upper half (row 0)!
                    is_tall_bottom = tile_col in (3, 4) and tile_row == 1
                    is_upper = (not is_tall_bottom) and (
                        local_y <= 6 or (tile_row == 0 and local_y <= 10)
                    )
                    if v > 0.65 and is_upper:
                        px_out[x, y] = (244, 246, 248, a)
                    elif v > 0.56 and (not is_tall_bottom) and local_y <= 9:
                        px_out[x, y] = (218, 227, 234, a)
                    elif 22 <= deg < 55:
                        px_out[x, y] = (86, 114, 116, a) if v > 0.45 else (58, 82, 86, a)
                    else:
                        px_out[x, y] = (78, 108, 106, a) if v > 0.45 else (54, 78, 80, a)
                continue

            # 3) House roofs (rows 4..5, cols 0..7): add realistic snowdrift cap along top ridge & dormer peak!
            if tile_row == 4 and tile_col <= 7:
                # Top half of upper roof course (skip pure dark outline pixels v < 0.25)
                if v > 0.26:
                    # Organic wavy drift line across roof tiles
                    drift_y = 6 + ((x * 5 + 3) % 3)
                    if local_y <= drift_y:
                        px_out[x, y] = (245, 247, 249, a) if local_y <= 3 else (225, 232, 238, a)
                    elif local_y == drift_y + 1 and (x % 2 == 0):
                        px_out[x, y] = (212, 221, 229, a)
                continue

            if tile_row == 5 and tile_col in (3, 7):
                # Dust the gabled dormer roof peak cleanly with snow
                if v > 0.28 and local_y <= 8:
                    px_out[x, y] = (242, 245, 248, a) if local_y <= 5 else (222, 230, 236, a)
                continue

            # 4) Castle battlements (row 8, cols 0..6): snow resting along top stone rim!
            if tile_row == 8 and tile_col <= 6 and v > 0.35 and local_y <= 4:
                px_out[x, y] = (244, 246, 248, a) if local_y <= 2 else (224, 231, 238, a)

            # 5) Wishing well roof (bottom half of tile 8,7): cozy snow cap!
            if tile_row == 7 and tile_col == 8 and v > 0.26 and 9 <= local_y <= 14:
                px_out[x, y] = (244, 246, 248, a) if local_y <= 12 else (222, 230, 238, a)

    return out


def main():
    if not ZIP_PATH.exists():
        raise FileNotFoundError(f"Missing {ZIP_PATH}")
    with ZipFile(ZIP_PATH) as zf:
        raw = zf.read("Tilemap/tilemap_packed.png")
    kenney = Image.open(BytesIO(raw))
    summer = harmonize_kenney(kenney)
    summer.save(OUT / "kenney_town_summer.png")
    make_spring_kenney(summer).save(OUT / "kenney_town_spring.png")
    make_autumn_kenney(summer).save(OUT / "kenney_town_autumn.png")
    make_winter_kenney(summer).save(OUT / "kenney_town_winter.png")

    chars = build_characters()
    chars.save(OUT / "characters.png")
    print(
        "Built seasonal tilesets (spring, summer, autumn, winter) + characters.png in",
        OUT,
    )


if __name__ == "__main__":
    main()
