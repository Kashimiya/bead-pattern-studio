"""Render the Windows shortcut and browser icon from the studio's bouquet cat."""
import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
SIZES = (16, 20, 24, 32, 40, 48, 64, 96, 128, 256)
# At small sizes keep the cat's ears, dark eyes and a single flower legible.
MINI = (
    "  ##      ##  ",
    "  #w#    #w#  ",
    " #wpw####wpw# ",
    " #wwwwsswwww# ",
    "#sswwwwwwwwww#",
    "#www#wwww#www#",
    "#wpwwwppwwwpw#",
    " #wwwwwkwwww# ",
    "  ##wwwwww##  ",
    "   #w#rr#w#   ",
    "   #groyrgg#  ",
    "    #gyrrg#   ",
    "     ####     ",
)
TINY = (
    " ##    ## ",
    " #w#  #w# ",
    "#wpw##wpw#",
    "#wwwsswww#",
    "#ww#ww#ww#",
    "#pwwppwwp#",
    " #wwwwww# ",
    "  ##rr##  ",
    "   grog   ",
    "    gg    ",
)

def read_asset(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))

def sprites(root=ROOT):
    colors = {p["code"]: p["hex"] for p in read_asset(root / "skills/bead-patterns/assets/palettes/mard-221.v1.json")["colors"]}
    pat = read_asset(root / "library/finished/bouquet-cat-40-v3/pattern.json")
    def draw(matrix, rgb):
        im = Image.new("RGBA", (len(matrix[0]), len(matrix)))
        pen = ImageDraw.Draw(im)
        for y, row in enumerate(matrix):
            assert len(row) == im.width
            for x, code in enumerate(row):
                if code in rgb: pen.point((x, y), fill=rgb[code])
        return im.crop(im.getbbox())
    inks = {k: colors[v] for k, v in {"#":"H6", "k":"E18", "w":"H2", "p":"E18", "s":"G15",
                                       "r":"E4", "o":"G4", "y":"G4", "g":"B25"}.items()}
    return draw(pat["grid"], colors), draw(MINI, inks), draw(TINY, inks)

def frame(n, sources):
    size = 768
    tile = Image.new("RGBA", (size, size))
    pen = ImageDraw.Draw(tile)
    pen.rounded_rectangle((14, 14, 753, 753), radius=158, fill="#26594c")
    pen.rounded_rectangle((35, 29, 733, 724), radius=138, fill="#d9efe0")
    pen.rounded_rectangle((41, 46, 727, 720), radius=127, fill="#a9d2b9")
    if n >= 64:
        for y in range(104, 681, 53):
            for x in range(104, 681, 53):
                pen.ellipse((x-3, y-3, x+3, y+3), fill="#8bbba2")
    tile = tile.resize((n, n), Image.Resampling.LANCZOS)
    full, mini, tiny = sources
    art = tiny if n <= 20 else mini if n <= 32 else full
    frac = .82 if n <= 20 else .80 if n <= 32 else .83
    scale = n*frac/max(art.size)
    art = art.resize((max(1, round(art.width*scale)), max(1, round(art.height*scale))), Image.Resampling.NEAREST)
    tile.alpha_composite(art, ((n-art.width)//2, (n-art.height)//2))
    return tile

def main():
    assets = sprites()
    variants = [frame(n, assets) for n in SIZES]
    dest = ROOT / "gallery/workshop.ico"
    variants[-1].save(dest, format="ICO", sizes=[im.size for im in variants], append_images=variants[:-1])
    with Image.open(dest) as ico:
        assert ico.ico.sizes() == {im.size for im in variants}
        for im in variants:
            assert ico.ico.getimage(im.size).convert("RGBA").tobytes() == im.tobytes()

if __name__ == "__main__":
    main()
