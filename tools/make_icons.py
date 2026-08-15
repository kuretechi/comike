"""PWA 用アイコンを生成する。

    python3 tools/make_icons.py

会場マップ（島の列に色付きのスペース）をモチーフにした単純な図形なので、
配色を変えたいときはこのスクリプトを編集して再生成する。
"""

import pathlib

from PIL import Image, ImageDraw

OUT = pathlib.Path("public")

BG = "#0f1115"
CELL = "#2c3444"
MUST = "#ff4d6d"
WANT = "#ffb020"
CHECK = "#38c172"

SIZE = 512
COLUMNS = (96, 216, 336)
CELL_W = 36
CELL_H = 22
GAP = 10
TOP = 96
ROWS = 10
HIGHLIGHT = {(0, 3): CHECK, (1, 1): MUST, (2, 6): WANT, (1, 7): MUST}


def cells(padding: int) -> Image.Image:
    image = Image.new("RGBA", (SIZE, SIZE), BG)
    canvas = ImageDraw.Draw(image)
    scale = (SIZE - padding * 2) / SIZE
    for column, left in enumerate(COLUMNS):
        for row in range(ROWS):
            for side in (0, 1):
                x = left + side * (CELL_W + 4)
                y = TOP + row * (CELL_H + GAP)
                color = HIGHLIGHT.get((column, row), CELL) if side == 0 else CELL
                canvas.rounded_rectangle(
                    (
                        padding + x * scale,
                        padding + y * scale,
                        padding + (x + CELL_W) * scale,
                        padding + (y + CELL_H) * scale,
                    ),
                    radius=max(2, int(4 * scale)),
                    fill=color,
                )
    return image


def main() -> None:
    icon = cells(0)
    icon.resize((192, 192), Image.LANCZOS).save(OUT / "icon-192.png")
    icon.save(OUT / "icon-512.png")
    # iOS のホーム画面アイコンは角丸を OS 側で付けるので背景は不透明のまま
    icon.resize((180, 180), Image.LANCZOS).convert("RGB").save(OUT / "apple-touch-icon.png")
    # Android のマスカブルアイコンは外周 20% が切り取られる想定
    cells(int(SIZE * 0.18)).save(OUT / "icon-maskable-512.png")


if __name__ == "__main__":
    main()
