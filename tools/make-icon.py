#!/usr/bin/env python3
"""Draws media/icon.png, the extension's icon in the Extensions list.

VS Code wants a PNG of at least 128x128 there -- an SVG is not accepted -- and
this machine has no SVG rasteriser, so the shapes are drawn here with the
standard library alone. The glyph mirrors media/printer-light.svg: same
printer, filled instead of outlined, because at 128px an outline this thin
turns to mush.

Tile and colours match Basic Theme's icon (basic-theme/media/icon.svg): a clay
square with 22px corners, transparent outside them, and the glyph in its
cream. The glyph is shrunk about the centre to leave the same margin that
icon leaves around its circle.

    python3 tools/make-icon.py
"""

import struct
import zlib
from pathlib import Path

SIZE = 128
SS = 4                      # supersampling: drawn at 512, averaged down to 128
BG = (217, 119, 87)         # #d97757, Basic Theme's clay accent
FG = (250, 249, 245)        # #faf9f5, its cream
TILE = (0, 0, SIZE, SIZE, 22)
SCALE = 0.8                 # glyph shrunk about (64, 67), the middle of its box


# x0, y0, x1, y1, radius -- in final pixels, top to bottom, before SCALE
BODY = (16, 50, 112, 94, 10)
PAPER_IN = (36, 16, 92, 46, 4)
PAPER_OUT = (36, 98, 92, 118, 4)
LAMP = (95, 62, 6)          # cx, cy, r -- punched back to the background colour


def in_round_rect(x, y, box):
    x0, y0, x1, y1, r = box
    if not (x0 <= x <= x1 and y0 <= y <= y1):
        return False
    cx = min(max(x, x0 + r), x1 - r)
    cy = min(max(y, y0 + r), y1 - r)
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r


def colour_at(x, y):
    """The colour at a point of the tile, or None outside it."""
    if not in_round_rect(x, y, TILE):
        return None
    # Undo the shrink: the glyph is drawn in its own, unscaled coordinates.
    x = 64 + (x - 64) / SCALE
    y = 67 + (y - 67) / SCALE
    cx, cy, r = LAMP
    if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
        return BG
    for box in (BODY, PAPER_IN, PAPER_OUT):
        if in_round_rect(x, y, box):
            return FG
    return BG


rows = bytearray()
for py in range(SIZE):
    rows.append(0)                                  # PNG filter: none
    for px in range(SIZE):
        acc = [0, 0, 0]
        n = 0                                       # samples inside the tile
        for sy in range(SS):
            for sx in range(SS):
                c = colour_at(px + (sx + 0.5) / SS, py + (sy + 0.5) / SS)
                if c is not None:
                    acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2]
                    n += 1
        # Colour averaged over the covered samples only, coverage as alpha:
        # the rounded corners fade out instead of fading to black.
        rgb = (acc[0] // n, acc[1] // n, acc[2] // n) if n else (0, 0, 0)
        rows += bytes(rgb + (255 * n // (SS * SS),))


def chunk(tag, data):
    return (struct.pack('>I', len(data)) + tag + data
            + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff))


png = (b'\x89PNG\r\n\x1a\n'
       + chunk(b'IHDR', struct.pack('>IIBBBBB', SIZE, SIZE, 8, 6, 0, 0, 0))
       + chunk(b'IDAT', zlib.compress(bytes(rows), 9))
       + chunk(b'IEND', b''))

out = Path(__file__).resolve().parent.parent / 'media' / 'icon.png'
out.write_bytes(png)
print(f'{out.name}: {SIZE}x{SIZE}, {len(png)} byte')
