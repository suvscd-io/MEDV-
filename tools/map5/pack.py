"""MEDV map v5, step 3: pack the two tile sets into a few files the app reads with fetch.
Region (rg):  r.bin = zooms 6 to 10; r9-x-y.bin = zooms 11 and 12 under one zoom-9 tile.
Detail (dt):  d10-x-y.bin = zooms 12 and 13 under one zoom-10 tile; d13-x-y.bin = zooms 14 and 15 under one zoom-13 tile.
index.json lists the files that exist, so the app never asks for a missing one.
Format of each file (little endian): uint32 count, then count x (uint8 z, uint16 x, uint16 y, uint32 offset, uint32 length), then gzipped tiles.
Usage: python3 pack.py <rg.mbtiles> <dt.mbtiles> <out_dir>"""
import sqlite3, struct, sys, os, collections, json, glob
rg, dt, out = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
for f in glob.glob(os.path.join(out, '*.bin')): os.remove(f)
def group(kind, z, x, y):
    if kind == 'r': return 'r' if z <= 10 else f'r9-{x >> (z - 9)}-{y >> (z - 9)}'
    return f'd10-{x >> (z - 10)}-{y >> (z - 10)}' if z <= 13 else f'd13-{x >> (z - 13)}-{y >> (z - 13)}'
groups = collections.defaultdict(list)
for kind, src in (('r', rg), ('d', dt)):
    for z, x, row, d in sqlite3.connect(src).execute('select zoom_level, tile_column, tile_row, tile_data from tiles'):
        y = (1 << z) - 1 - row
        groups[group(kind, z, x, y)].append((z, x, y, d))
for g, tiles in groups.items():
    head = struct.pack('<I', len(tiles)); body = b''; off = 4 + 13 * len(tiles)
    for z, x, y, d in sorted(tiles):
        head += struct.pack('<BHHII', z, x, y, off + len(body), len(d)); body += d
    with open(os.path.join(out, g + '.bin'), 'wb') as f: f.write(head + body)
json.dump(sorted(groups), open(os.path.join(out, 'index.json'), 'w'), separators=(',', ':'))
sz = {g: os.path.getsize(os.path.join(out, g + '.bin')) for g in groups}
print(len(groups), 'files', sum(sz.values()) // 1024, 'KB; biggest', sorted(sz.items(), key=lambda x: -x[1])[:4])
