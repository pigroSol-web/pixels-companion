from PIL import Image

BG = (33, 29, 23, 255)      # #211D17
LEAF = (139, 195, 74, 255)  # #8BC34A
STEM = (107, 158, 58, 255)  # #6B9E3A
BASE = (227, 169, 75, 255)  # #E3A94B

GRID = 8
PATTERN = {
    (3, 1): LEAF,
    (2, 2): LEAF, (3, 2): LEAF, (4, 2): LEAF,
    (3, 3): STEM,
    (3, 4): STEM,
    (3, 5): STEM,
    (2, 6): BASE, (3, 6): BASE, (4, 6): BASE,
}


def build_base_image():
    img = Image.new("RGBA", (GRID, GRID), BG)
    px = img.load()
    for (x, y), color in PATTERN.items():
        px[x, y] = color
    return img


def main():
    base = build_base_image()
    for size in (16, 48, 128):
        base.resize((size, size), Image.NEAREST).save(f"icons/icon{size}.png")
    print("Icônes générées :", [f"icon{s}.png" for s in (16, 48, 128)])


if __name__ == "__main__":
    main()
