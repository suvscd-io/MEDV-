# MEDV map v4, step 2: pack tippecanoe tiles (mbtiles) into a few files the app reads with fetch.
# base.bin = zooms 10 to 13; 14-x-y.bin = one zoom-14 tile and its four zoom-15 children.
# Format (little endian): uint32 count, then count x (uint8 z, uint16 x, uint16 y, uint32 offset, uint32 length), then gzipped tiles.
# Usage: python3 pack.py <mbtiles> <out_dir>
import sqlite3, struct, sys, os, collections
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
c = sqlite3.connect(src)
groups = collections.defaultdict(list)
for z, x, row, d in c.execute('select zoom_level, tile_column, tile_row, tile_data from tiles'):
    y = (1 << z) - 1 - row
    g = 'base' if z <= 13 else f'14-{x}-{y}' if z == 14 else f'14-{x >> 1}-{y >> 1}'
    groups[g].append((z, x, y, d))
for g, tiles in groups.items():
    head = struct.pack('<I', len(tiles)); body = b''; off = 4 + 13 * len(tiles)
    for z, x, y, d in sorted(tiles):
        head += struct.pack('<BHHII', z, x, y, off + len(body), len(d)); body += d
    with open(os.path.join(out, g + '.bin'), 'wb') as f: f.write(head + body)
print(len(groups), 'files', sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) // 1024, 'KB')
