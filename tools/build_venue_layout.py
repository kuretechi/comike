#!/usr/bin/env python3
"""公式「コミックマーケット108 サークルスペース地図」から会場レイアウトを生成する。

公式PDF (https://www.comiket.co.jp/info-a/C108/C108CtlgMap.html) を解析し、
ホールごとの島（ブロック）位置・島を区切る通路・ブロックごとのスペース数を
`src/data/venue-layout.json` に書き出す。

    pip install numpy pdfplumber pypdfium2
    python3 tools/build_venue_layout.py

PDFそのものは配布物に含めず、実行時にダウンロードする。
"""

from __future__ import annotations

import json
import pathlib
import urllib.request
from dataclasses import dataclass

import numpy as np
import pdfplumber
import pypdfium2 as pdfium

BASE_URL = "https://www.comiket.co.jp/info-a/C108"
CACHE = pathlib.Path(".cache/comiket-maps")
OUT = pathlib.Path("src/data/venue-layout.json")

RENDER_SCALE = 4  # px/pt
SPACE_PITCH_M = 1.8  # 1スペース(長机1本 = a/b の2サークル)の間口

KATAKANA = list("イウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨ")
HIRAGANA_W2_LOWER = list("いうえおか")
HIRAGANA_W2_UPPER = list("きくけこさしすせそたち")
HIRAGANA_W1_UPPER = list("つてとなにぬねのはひふ")
HIRAGANA_W1_LOWER = list("へほまみむ")
SOUTH = list("bcdefghijklmnopqrst")
EAST7_UPPER = list("BCDEFGHIJKLM")
EAST7_LOWER = list("OPQRSTUVW")


@dataclass
class Band:
    """ホール内の島の列（上下2列に分かれるホールがある）。"""

    top: float
    bottom: float
    symbols: list[str]


@dataclass
class Wall:
    """壁サークル。公式図の壁沿いのスペースを、ホール上辺の一列として近似する。"""

    label: str
    number_from: int
    spaces: int


@dataclass
class HallSpec:
    id: str
    name: str
    area: str
    """マップ内でこのホールが占める x 範囲 (pt)。"""
    x_from: float
    x_to: float
    bands: list[Band]
    wall: Wall


SHEETS: dict[str, list[HallSpec]] = {
    "e123": [
        HallSpec(
            "e3",
            "東3",
            "東展示棟",
            0,
            500,
            [Band(150, 478, KATAKANA[20:])],
            Wall("ア", 65, 32),
        ),
        HallSpec(
            "e2",
            "東2",
            "東展示棟",
            500,
            800,
            [Band(150, 478, KATAKANA[7:20])],
            Wall("ア", 33, 32),
        ),
        HallSpec(
            "e1",
            "東1",
            "東展示棟",
            800,
            1100,
            [Band(150, 478, KATAKANA[:7])],
            Wall("ア", 1, 32),
        ),
    ],
    "e7": [
        HallSpec(
            "e7",
            "東7",
            "東展示棟",
            0,
            520,
            [Band(100, 370, EAST7_UPPER), Band(370, 620, EAST7_LOWER)],
            Wall("A", 1, 48),
        ),
    ],
    "w12": [
        HallSpec(
            "w1",
            "西1",
            "西展示棟",
            0,
            500,
            [Band(80, 360, HIRAGANA_W1_UPPER), Band(360, 660, HIRAGANA_W1_LOWER)],
            Wall("め", 1, 73),
        ),
        HallSpec(
            "w2",
            "西2",
            "西展示棟",
            500,
            1000,
            [Band(80, 360, HIRAGANA_W2_UPPER), Band(360, 660, HIRAGANA_W2_LOWER)],
            Wall("あ", 1, 61),
        ),
    ],
    "s12": [
        HallSpec(
            "s1",
            "南1",
            "南展示棟",
            0,
            679,
            [Band(100, 470, SOUTH[6:])],
            Wall("a", 28, 27),
        ),
        HallSpec(
            "s2",
            "南2",
            "南展示棟",
            679,
            1000,
            [Band(100, 470, SOUTH[:6])],
            Wall("a", 1, 27),
        ),
    ],
}

"""各図面の会場全体での原点 (m)。東京ビッグサイトの棟間距離の概算。"""
SHEET_ORIGINS: dict[str, tuple[float, float]] = {
    "e123": (0, 0),
    "e7": (120, 230),
    "w12": (820, 0),
    "s12": (860, 260),
}


def fetch(name: str) -> pathlib.Path:
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / f"C108Map_{name}_B4.pdf"
    if not path.exists():
        urllib.request.urlretrieve(f"{BASE_URL}/C108Map_{name}_B4.pdf", path)
    return path


def modal_strip_width(page: pdfplumber.page.Page) -> float:
    widths: dict[float, int] = {}
    for rect in page.rects:
        if rect["height"] < 2.2 and rect["width"] > 12:
            key = round(rect["width"], 1)
            widths[key] = widths.get(key, 0) + 1
    return max(widths.items(), key=lambda kv: kv[1])[0]


def strip_xs(page: pdfplumber.page.Page, width: float) -> list[float]:
    xs = sorted(
        rect["x0"]
        for rect in page.rects
        if rect["height"] < 2.2 and abs(rect["width"] - width) < 0.6
    )
    groups: list[list[float]] = []
    for x in xs:
        if groups and x - groups[-1][-1] < 3:
            groups[-1].append(x)
        else:
            groups.append([x])
    return [float(np.mean(g)) for g in groups if len(g) >= 3]


def runs(mask: np.ndarray, min_len: int) -> list[tuple[int, int]]:
    out = []
    i = 0
    while i < len(mask):
        if mask[i]:
            start = i
            while i < len(mask) and mask[i]:
                i += 1
            if i - start >= min_len:
                out.append((start, i))
        else:
            i += 1
    return out


def cell_pitch(dark: np.ndarray, xs: list[float], width: float) -> float:
    diffs: list[float] = []
    for x0 in xs:
        left = int(round(x0 * RENDER_SCALE)) + 1
        right = int(round((x0 + width) * RENDER_SCALE)) - 1
        frac = dark[:, left:right].mean(axis=1)
        seps = [(a + b - 1) / 2 / RENDER_SCALE for a, b in runs(frac > 0.8, 1)]
        diffs += [b - a for a, b in zip(seps, seps[1:]) if 4 < b - a < 15]
    return float(np.median(diffs))


def strip_segments(
    dark: np.ndarray, x0: float, width: float, pitch: float, band: Band
) -> list[dict[str, float]]:
    """島の中央（背中合わせの机の境界線）をたどってセルの塊を拾う。"""
    center = int(round((x0 + width / 2) * RENDER_SCALE))
    left = int(round(x0 * RENDER_SCALE))
    right = int(round((x0 + width) * RENDER_SCALE))
    cells = (
        dark[:, center - 1 : center + 2].any(axis=1)
        & dark[:, max(left - 2, 0) : left + 3].any(axis=1)
        & dark[:, right - 2 : right + 3].any(axis=1)
    )
    segments = []
    for a, b in runs(cells, int(pitch * RENDER_SCALE * 2.5)):
        top, bottom = a / RENDER_SCALE, b / RENDER_SCALE
        if not band.top <= top < band.bottom:
            continue
        rows = int(round((bottom - top) / pitch))
        if rows >= 3:
            segments.append({"top": top, "rows": rows})
    return segments


def refine_x(dark: np.ndarray, x0: float, width: float, band: Band) -> float:
    """島の x 位置は上下の島列でわずかにずれるため、帯ごとに合わせ直す。"""
    top = int(band.top * RENDER_SCALE)
    bottom = int(band.bottom * RENDER_SCALE)
    best_x, best_score = x0, 0
    for step in range(-12, 13):
        x = x0 + step * 0.25
        center = int(round((x + width / 2) * RENDER_SCALE))
        score = int(dark[top:bottom, center - 1 : center + 2].any(axis=1).sum())
        if score > best_score:
            best_x, best_score = x, score
    return best_x


def build_sheet(name: str) -> list[dict]:
    path = fetch(name)
    page_img = pdfium.PdfDocument(str(path))[0]
    dark = np.array(page_img.render(scale=RENDER_SCALE, grayscale=True).to_pil()) < 128
    with pdfplumber.open(path) as pdf:
        page = pdf.pages[0]
        width = modal_strip_width(page)
        xs = strip_xs(page, width)
        pitch = cell_pitch(dark, xs, width)

    scale = SPACE_PITCH_M / pitch  # pt -> m
    sheet_origin = SHEET_ORIGINS[name]
    sheet_x0 = min(xs)
    halls = []
    for spec in SHEETS[name]:
        hall_xs = [x for x in xs if spec.x_from <= x < spec.x_to]
        bands: list[list[dict]] = []
        for band in spec.bands:
            blocks = []
            for candidate in sorted(hall_xs, reverse=True):  # 右から左へブロック記号が進む
                x0 = refine_x(dark, candidate, width, band)
                segments = strip_segments(dark, x0, width, pitch, band)
                if sum(seg["rows"] for seg in segments) >= 8:
                    blocks.append({"x": x0, "segments": segments})
            bands.append(blocks)

        expected = sum(len(band.symbols) for band in spec.bands)
        found = sum(len(blocks) for blocks in bands)
        if expected != found:
            raise SystemExit(
                f"{spec.id}: ブロック数が一致しない (期待 {expected} / 検出 {found})"
            )

        origin_x = min(x for blocks in bands for x in [b["x"] for b in blocks])
        origin_y = min(
            seg["top"] for blocks in bands for b in blocks for seg in b["segments"]
        )
        out_blocks = []
        for band, blocks in zip(spec.bands, bands):
            for symbol, block in zip(band.symbols, blocks):
                rows = sum(seg["rows"] for seg in block["segments"])
                out_blocks.append(
                    {
                        "label": symbol,
                        "x": round((block["x"] - origin_x) * scale, 2),
                        "spaces": rows * 2,
                        "segments": [
                            {
                                "y": round((seg["top"] - origin_y) * scale, 2),
                                "rows": seg["rows"],
                            }
                            for seg in block["segments"]
                        ],
                    }
                )
        strip_m = width * scale
        hall_width = max(b["x"] for b in out_blocks) + strip_m
        hall_depth = max(
            seg["y"] + seg["rows"] * SPACE_PITCH_M
            for b in out_blocks
            for seg in b["segments"]
        )
        halls.append(
            {
                "id": spec.id,
                "name": spec.name,
                "area": spec.area,
                "wall": {
                    "label": spec.wall.label,
                    "numberFrom": spec.wall.number_from,
                    "spaces": spec.wall.spaces,
                },
                "origin": {
                    "x": round(sheet_origin[0] + (origin_x - sheet_x0) * scale, 2),
                    "y": sheet_origin[1],
                },
                "stripWidth": round(strip_m, 2),
                "spacePitch": SPACE_PITCH_M,
                "width": round(hall_width, 2),
                "depth": round(hall_depth, 2),
                "blocks": out_blocks,
            }
        )
    return halls


def main() -> None:
    halls = []
    for name in ("e123", "e7", "w12", "s12"):
        halls += build_sheet(name)
        print(f"{name}: ok")
    payload = {
        "source": "コミックマーケット108 サークルスペース地図 (comiket.co.jp)",
        "generatedBy": "tools/build_venue_layout.py",
        "halls": halls,
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=1) + "\n")
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
