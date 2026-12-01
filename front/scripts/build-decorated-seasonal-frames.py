"""Compose photographic ornaments over the existing transparent garlands.
Run from front/: python scripts/build-decorated-seasonal-frames.py
Only the four rail assets are generated; corner artwork is not modified.
"""
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1] / "src" / "assets" / "seasonal"
BASE = ROOT / "organic-frames"
MOTIFS = ROOT / "motifs"
OUT = ROOT / "decorated-frames"

# Hand-picked motifs from the matching photographic icon strips.
THEMES = {
    "christmas":       (5, 2, 4, 8, 1, 6),
    "newYear":         (6, 2, 4, 0, 3, 5),
    "tet":             (1, 0, 3, 4, 2, 5),
    "womensDay":       (3, 2, 0, 1, 6, 4),
    "hungKings":       (0, 5, 3, 6, 1, 2),
    "aprilMay":        (0, 2, 3, 1, 5, 6),
    "nationalDay":     (0, 4, 5, 3, 1, 6),
    "midAutumn":       (4, 0, 1, 3, 6, 5),
    "vietnamWomensDay":(0, 6, 2, 5, 1, 4),
    "halloween":       (0, 3, 1, 4, 6, 2),
    "teachersDay":     (1, 0, 2, 6, 5, 3),
}
VARIANTS = ("frame", "frame-bottom", "frame-left", "frame-right")
RESAMPLE = Image.Resampling.LANCZOS

def motifs(event):
    with Image.open(MOTIFS / f"{event}-motifs.webp") as sheet:
        sheet = sheet.convert("RGBA")
        tile = sheet.height
        assert sheet.width % tile == 0, event
        result = []
        for index in THEMES[event]:
            assert (index + 1) * tile <= sheet.width, event
            icon = sheet.crop((index * tile, 0, (index+1) * tile, tile))
            bbox = icon.getchannel("A").point(lambda a: 255 if a > 10 else 0).getbbox()
            assert bbox, (event, index)
            # Keep an antialiased margin around the actual motif.
            l,t,r,b = bbox
            result.append(icon.crop((max(0,l-2),max(0,t-2),min(tile,r+2),min(tile,b+2))))
        return result

def compose(event, variant, icons):
    base_event = "womensDay" if event == "vietnamWomensDay" else event
    with Image.open(BASE / f"{base_event}-{variant}.webp") as src:
        canvas = src.convert("RGBA")
    horizontal = variant in ("frame", "frame-bottom")
    length, depth = (canvas.width, canvas.height) if horizontal else (canvas.height, canvas.width)
    # A longer interval between corner clusters, with recognizable motifs of
    # varied scale. Preserve the original organic silhouette under the accents.
    assert length >= 480 and depth >= 80, (event, variant, canvas.size)
    centers = (.105, .285, .47, .655, .855)
    sizes = (.88, .78, .91, .76, .86)
    shifts = (3, 8, 2, 10, 4)
    offset = VARIANTS.index(variant)
    for i, center in enumerate(centers):
        icon = icons[(i + offset*2) % len(icons)].copy()
        maximum = round(depth*sizes[(i+offset) % len(sizes)])
        icon.thumbnail((maximum,maximum), RESAMPLE)
        # All ornaments, especially flags and lanterns, remain upright.
        inset = shifts[(i+offset)%len(shifts)]
        if horizontal:
            x = round(length*center-icon.width/2)
            y = inset if variant == "frame" else depth-icon.height-inset
        else:
            x = inset if variant == "frame-left" else depth-icon.width-inset
            y = round(length*center-icon.height/2)
        x = max(2,min(canvas.width-icon.width-2,x))
        y = max(2,min(canvas.height-icon.height-2,y))
        # Subtle contact shadow separates the objects from branches/flowers,
        # without adding a solid rectangle or glow around the rail.
        shadow = Image.new("RGBA",canvas.size)
        alpha = Image.new("L", canvas.size)
        alpha.paste(icon.getchannel("A"),(x+1,y+2))
        shadow.putalpha(alpha.filter(ImageFilter.GaussianBlur(1.5)).point(lambda a: int(a*.24)))
        canvas.alpha_composite(shadow)
        canvas.alpha_composite(icon,(x,y))
    extrema = canvas.getchannel("A").getextrema()
    assert extrema[0] == 0 and extrema[1] == 255, (event,variant,extrema)
    return canvas

def main():
    OUT.mkdir(exist_ok=True)
    for event in THEMES:
        icons = motifs(event)
        for variant in VARIANTS:
            img = compose(event, variant, icons)
            img.save(OUT / f"{event}-{variant}.webp", "WEBP", quality=91, method=6, alpha_quality=100)
    print(f"Generated {len(THEMES)*len(VARIANTS)} transparent decorated rail assets.")

if __name__ == "__main__":
    main()
