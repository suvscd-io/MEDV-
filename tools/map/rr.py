# Read remote parquet files over HTTP range requests (through the session proxy).
import io, requests, re, pyarrow.parquet as pq
BASE = 'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
S = requests.Session()
S.headers['User-Agent'] = 'medv-demo-map-build/1.0'

def list_keys(prefix):
    keys, token = [], None
    while True:
        url = f'{BASE}?list-type=2&prefix={prefix}' + (f'&continuation-token={requests.utils.quote(token)}' if token else '')
        x = S.get(url, timeout=60).text
        keys += [(k, int(s)) for k, s in re.findall(r'<Key>([^<]*)</Key>.*?<Size>(\d+)</Size>', x)]
        m = re.search(r'<NextContinuationToken>([^<]*)</NextContinuationToken>', x)
        if not m: return keys
        token = m.group(1)

class RangeFile(io.RawIOBase):
    def __init__(self, key, size, block=1 << 20):
        self.url, self.size, self.pos, self.block, self.cache = BASE + key, size, 0, block, {}
        self.bytes = 0
    def readable(self): return True
    def seekable(self): return True
    def tell(self): return self.pos
    def seek(self, off, whence=0):
        self.pos = off if whence == 0 else self.pos + off if whence == 1 else self.size + off
        return self.pos
    def _get(self, a, b):
        r = S.get(self.url, headers={'Range': f'bytes={a}-{b - 1}'}, timeout=120)
        r.raise_for_status(); self.bytes += len(r.content); return r.content
    def read(self, n=-1):
        if n is None or n < 0: n = self.size - self.pos
        n = min(n, self.size - self.pos)
        if n <= 0: return b''
        if n > self.block:  # big reads go straight through
            d = self._get(self.pos, self.pos + n); self.pos += n; return d
        out = b''
        while n > 0:
            bi = self.pos // self.block
            if bi not in self.cache:
                a = bi * self.block; self.cache[bi] = self._get(a, min(self.size, a + self.block))
            blk = self.cache[bi]; o = self.pos - bi * self.block
            piece = blk[o:o + n]; out += piece; self.pos += len(piece); n -= len(piece)
        return out
    def readinto(self, b):
        d = self.read(len(b)); b[:len(d)] = d; return len(d)

def rowgroups_in(pf, bbox):
    """Row groups whose bbox statistics touch the box (xmin, ymin, xmax, ymax)."""
    md = pf.metadata; names = [md.schema.column(i).path for i in range(md.num_columns)]
    ix = {n: i for i, n in enumerate(names)}
    out = []
    for g in range(md.num_row_groups):
        rg = md.row_group(g)
        st = lambda c: rg.column(ix[c]).statistics
        try:
            if st('bbox.xmax').min > bbox[2] or st('bbox.xmin').max < bbox[0] or st('bbox.ymax').min > bbox[3] or st('bbox.ymin').max < bbox[1]: continue
        except Exception: pass
        out.append(g)
    return out
