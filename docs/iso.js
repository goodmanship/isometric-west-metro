(function (G) {
'use strict'
const CH = 3200, VZ = 2.4, INF = 1e9
const imul = Math.imul, floor = Math.floor, round = Math.round, max = Math.max, min = Math.min, abs = Math.abs
const hash = (a, b, c = 0) => { let h = imul(a | 0, 374761393) ^ imul(b | 0, 668265263) ^ imul(c | 0, 1274126177); h = imul(h ^ (h >>> 13), 1274126177); h = imul(h ^ (h >>> 16), 2246822519); return ((h ^ (h >>> 15)) >>> 0) / 4294967296 }
const hex = s => { const n = parseInt(s, 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0 }
const cl = v => v < 0 ? 0 : v > 255 ? 255 : v | 0
const rgb = (r, g, b) => (255 << 24 | cl(b) << 16 | cl(g) << 8 | cl(r)) >>> 0
const mul = (c, s) => { const t = s < 1 ? (1 - s) * 14 : 0; return rgb((c & 255) * s, (c >> 8 & 255) * s + t * .25, (c >> 16 & 255) * s + t) }
const mix = (a, b, t) => rgb((a & 255) + ((b & 255) - (a & 255)) * t, (a >> 8 & 255) + ((b >> 8 & 255) - (a >> 8 & 255)) * t, (a >> 16 & 255) + ((b >> 16 & 255) - (a >> 16 & 255)) * t)
const L = s => s.split(' ').map(hex)
const pick = (a, r) => a[floor(r * a.length)]
const noise = (x, y, s) => { x /= s; y /= s; const a = floor(x), b = floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const p = hash(a, b, 7), q = hash(a + 1, b, 7), r = hash(a, b + 1, 7), t = hash(a + 1, b + 1, 7); return p + (q - p) * u + (r - p) * v + (p - q - r + t) * u * v }

const TAB = new Float32Array(1 << 18); for (let k = 0; k < TAB.length; k++) TAB[k] = hash(k & 511, k >> 9, 77)
const grain = (x, y) => TAB[(y & 511) << 9 | x & 511]
const LAND = [L('7c7f84 777a80'), L('83858a 7d7f85'), L('b3afa6 aca89f'), L('b7a786 ae9d7b'), L('a3aa66 99a35f'), L('86a653 7d9f4d'), L('6d9846 659041'), L('557f3c 4d7637')]
const AREA = { 1: L('8fbe55 84b34d'), 2: L('a5d368 9dcb61'), 3: L('ead9a8 e2cf9b'), 4: L('7db04c 76a847'), 5: L('cfae80 c6a475'), 6: L('b5583f ad513a'), 7: L('6c6f76 686b72'), 8: L('c4bfb3 bbb6aa'), 9: L('8f9a56 7c8f50'), 10: L('b08d62 a58258') }
const WATER = L('2f6c97 3676a1 3d80ab 478bb4'), GLINT = hex('86bcd6'), SHORE = hex('6fa9c4'), POOL = L('57c7dc 6ad3e6')
const ROADW = [12, 11, 9.5, 8.6, 7.6, 4.2, 1.7, 1.9, 2.6, 3, 5, 5.6, 1.8, 45, 14]
const ROADC = L('6b6e75 6d7077 70737a 74777d 787b80 85868a bdb7aa b09a72 5f6167 7d7266 85807a 6d7077 b08d62 5d6067 6a6d73')
const EDGE = L('9b9c9a 9b9c9a a9a79e aeaba1 aba99c')
const YEL = hex('e0bd4a'), WHT = hex('e6e6e0')
const SIDING = L('ece7da e3dccb d9cdb3 c7bfae b9c0c2 93a5b0 a9b395 a4614b 8d6b51 dcc58c 6f7a82 f1efe8 c9b79c 7e8f7c b5745a')
const BRICK = L('a4583f 8f4e3b b7795a c4a27d d0bb98 9b8a78 b9b2a5 7d5847 c98f63 a86a50')
const STONE = L('cfc3a8 bfb196 d8cdb6 b8a78a c7a67e')
const GLASS = L('5d7f95 6b8f9b 71889b 4c6176 86a3b0 5f7a76 6a6058 7f97a6 47525e')
const CONC = L('c9c3b6 b8b2a6 d6d1c5 a89f92 b59d85 9f9a94')
const CAR = L('d9d9d6 f0f0ec 3a3d42 8c9096 b23a32 2f558c 6d2c2c 4b6a58 c9c2ae 1f2226')
const LEAF = ['2f5a2c 3d6d31 4f8339 659a43 82b152', '2b5530 38683a 4a7e42 5f944d 7bac5c', '3b5f28 4c742d 628b35 7ba140 9bb850', '27503a 316043 3f744d 54895a 6fa06b'].map(L)
const PINE = L('1f4030 28503a 336244 41754f 55895c')
const SUNE = .32, SUNN = .95, SLEN = .62
const SHX = (SUNE + SUNN) * 2 * SLEN / VZ, SHY = (SUNE - SUNN) * SLEN / VZ

const SPR = {}
function sprite(kind, r, v) {
  const k = kind * 1000 + r * 10 + v
  if (SPR[k]) return SPR[k]
  const n = 2 * r + 3, c = r + 1, d = new Int8Array(n * n).fill(-1), z = new Float32Array(n * n), hgt = kind ? r * 2.6 | 0 : 0
  if (kind) {
    const H = hgt + 2, W = n, D = new Int8Array(W * H).fill(-1), Z = new Float32Array(W * H)
    for (let y = 0; y < H; y++) { const tier = (y % 5) / 5, w = (y / H) * r * (.75 + .35 * tier) + .6; for (let x = 0; x < W; x++) { const q = (x - c) / w; if (abs(q) <= 1) { D[y * W + x] = max(0, min(4, round(2.1 - q * 1.6 + (hash(x, y, k) - .5) * 1.4 - tier * 1.1 + .5))); Z[y * W + x] = w * .4 } } }
    return SPR[k] = { w: W, h: H, d: D, z: Z, cx: c, cy: H }
  }
  const B = [[0, 0, r * .74]], m = 5 + (r >> 1)
  for (let i = 0; i < m; i++) { const a = i / m * 6.283 + hash(i, k, 1) * .9, q = r * (.42 + .16 * hash(i, k, 2)); B.push([Math.cos(a) * q, Math.sin(a) * q * .86, r * (.36 + .16 * hash(i, k, 3))]) }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let bz = -1, s = 0
    for (const b of B) { const dx = x - c - b[0], dy = y - c - b[1], q = b[2] * b[2] - dx * dx - dy * dy; if (q > 0) { const zz = Math.sqrt(q) + (b[2] < r * .7 ? r * .3 : 0); if (zz > bz) { bz = zz; s = (-dx * .75 - dy * .95) / b[2] } } }
    if (bz < 0) continue
    const g = (-(x - c) * .5 - (y - c) * .9) / r
    d[y * n + x] = max(0, min(4, round(1.75 + s * .95 + g * 1.25 + (hash(x, y, k) - .5) * 1.1))); z[y * n + x] = bz * .5
  }
  return SPR[k] = { w: n, h: n, d, z, cx: c, cy: c }
}

function prep(i, j, js, g) {
  const E = i * CH, N = j * CH
  const proj = a => { const o = new Float64Array(a.length); let x = 0, y = 0; for (let k = 0; k < a.length; k += 2) { x += a[k]; y += a[k + 1]; const e = E + x / 10, n = N + y / 10; o[k] = (e + n) * 2; o[k + 1] = e - n } return o }
  const bb = rs => { let a = INF, b = INF, c = -INF, d = -INF; for (const r of rs) for (let k = 0; k < r.length; k += 2) { a = min(a, r[k]); c = max(c, r[k]); b = min(b, r[k + 1]); d = max(d, r[k + 1]) } return [a, b, c, d] }
  const poly = a => { const r = a.slice(1).map(proj); return { c: a[0], r, b: bb(r) } }
  const lin = a => { const p = proj(a[1]); return { c: a[0], p, b: bb([p]) } }
  let mh = 0
  const q = js.q.map((a, k) => { const r = a.slice(4).map(proj); mh = max(mh, a[1] / 10); return { t: a[0] % 100, v: a[0] / 100 | 0, h: a[1] / 10 * VZ, m: a[2] / 10 * VZ, c: a[3], r, b: bb(r), s: imul(round(r[0][0]), 31) + round(r[0][1]) | 0 } })
  return { i, j, g, mh, a: js.a.map(poly), w: js.w.map(poly), s: js.s.map(lin), r: js.r.map(lin).sort((x, y) => ORDER[y.c] - ORDER[x.c]), b: js.b.map(lin), q, p: js.p.map(a => ({ t: a[0], e: E + a[1] / 10, n: N + a[2] / 10, r: a[3] / 10, h: a[4] / 10 })) }
}
const ORDER = [0, 2, 3, 4, 5, 7, 9, 10, 8, 11, 11, 1, 6, 13, 14]

class Tile {
  constructor(ox, oy, w, h) { this.ox = ox; this.oy = oy; this.w = w; this.h = h; this.px = new Uint32Array(w * h); this.hb = new Float32Array(w * h); this.sh = new Uint8Array(w * h); this.X = [] }
  out(b, l = 0, t = 0, r = 0, d = 0) { return b[2] + r < this.ox || b[0] - l > this.ox + this.w || b[3] + d < this.oy || b[1] - t > this.oy + this.h }
  scan(rs, cb) {
    let y0 = INF, y1 = -INF
    for (const r of rs) for (let k = 1; k < r.length; k += 2) { if (r[k] < y0) y0 = r[k]; if (r[k] > y1) y1 = r[k] }
    y0 = max(floor(y0 - .5) - this.oy, 0); y1 = min(floor(y1 + .5) - this.oy, this.h - 1)
    const X = this.X
    for (let y = y0; y <= y1; y++) {
      const Y = y + this.oy + .5; let n = 0
      for (const r of rs) { const m = r.length; let ax = r[m - 2], ay = r[m - 1]; for (let k = 0; k < m; k += 2) { const bx = r[k], by = r[k + 1]; if ((ay <= Y) !== (by <= Y)) X[n++] = ax + (Y - ay) / (by - ay) * (bx - ax); ax = bx; ay = by } }
      if (n < 2) continue
      if (n === 2) { if (X[0] > X[1]) { const t = X[0]; X[0] = X[1]; X[1] = t } } else { X.length = n; X.sort((a, b) => a - b) }
      for (let k = 0; k + 1 < n; k += 2) { const a = max(0, round(X[k]) - this.ox), b = min(this.w, round(X[k + 1]) - this.ox); if (b > a) cb(y, a, b) }
    }
  }
  fill(rs, pal, sp = .18) { const P = this.px, A = pal[0], B = pal[1] ?? A; this.scan(rs, (y, a, b) => { const o = y * this.w, Y = y + this.oy; for (let x = a; x < b; x++) P[o + x] = TAB[(Y & 511) << 9 | x + this.ox & 511] < sp ? B : A }) }
  shade(rs) { const S = this.sh; this.scan(rs, (y, a, b) => S.fill(1, y * this.w + a, y * this.w + b)) }
  dot(x, y, c) { x = floor(x) - this.ox; y = floor(y) - this.oy; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c }
  zdot(x, y, h, c) { x = floor(x) - this.ox; y = floor(y) - this.oy; if (x >= 0 && y >= 0 && x < this.w && y < this.h) { const o = y * this.w + x; if (this.hb[o] <= h) { this.hb[o] = h; this.px[o] = c } } }
  seg(x0, y0, x1, y1, c) { const n = max(1, Math.ceil(max(abs(x1 - x0), abs(y1 - y0)))); for (let i = 0; i < n; i++) this.dot(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c) }
  quad(x0, y0, x1, y1, w) {
    const de = (x1 / 2 + y1 - x0 / 2 - y0) / 2, dn = (x1 / 2 - y1 - x0 / 2 + y0) / 2, l = Math.hypot(de, dn) || 1, e = -dn / l * w / 2, n = de / l * w / 2, sx = (e + n) * 2, sy = e - n
    return [x0 + sx, y0 + sy, x1 + sx, y1 + sy, x1 - sx, y1 - sy, x0 - sx, y0 - sy]
  }
  stroke(p, w, pal) {
    const r = w / 2 * 2.83
    for (let k = 0; k + 3 < p.length; k += 2) {
      const x0 = p[k], y0 = p[k + 1], x1 = p[k + 2], y1 = p[k + 3]
      if (max(x0, x1) + r < this.ox || min(x0, x1) - r > this.ox + this.w || max(y0, y1) + r < this.oy || min(y0, y1) - r > this.oy + this.h) continue
      this.fill([this.quad(x0, y0, x1, y1, w)], pal, .1)
      if (w > 1.5) { const c = []; for (let a = 0; a < 8; a++) c.push(x1 + Math.cos(a * .785) * r, y1 + Math.sin(a * .785) * r / 2); this.fill([c], pal, .1) }
    }
  }
  dash(p, off, on, gap, c) {
    let s = 0
    for (let k = 0; k + 3 < p.length; k += 2) {
      let x0 = p[k], y0 = p[k + 1], x1 = p[k + 2], y1 = p[k + 3]
      const de = (x1 / 2 + y1 - x0 / 2 - y0) / 2, dn = (x1 / 2 - y1 - x0 / 2 + y0) / 2, l = Math.hypot(de, dn) || 1, e = dn / l * off, n = -de / l * off, ax = (e + n) * 2, ay = e - n
      if (max(x0, x1) + 40 < this.ox || min(x0, x1) - 40 > this.ox + this.w || max(y0, y1) + 40 < this.oy || min(y0, y1) - 40 > this.oy + this.h) { s += l; continue }
      const m = Math.ceil(max(abs(x1 - x0), abs(y1 - y0))) || 1
      for (let i = 0; i < m; i++) { const t = i / m; if ((s + l * t) % (on + gap) < on) this.dot(x0 + ax + (x1 - x0) * t, y0 + ay + (y1 - y0) * t, c) }
      s += l
    }
  }
  cols(rs, M, top, wall, roof) {
    let x0 = INF, x1 = -INF
    for (const r of rs) for (let k = 0; k < r.length; k += 2) { if (r[k] < x0) x0 = r[k]; if (r[k] > x1) x1 = r[k] }
    x0 = max(floor(x0 - .5) - this.ox, 0); x1 = min(floor(x1 + .5) - this.ox, this.w - 1)
    const W = this.w, H = this.h, hb = this.hb, P = this.px, V = []
    for (let x = x0; x <= x1; x++) {
      const X = x + this.ox + .5; let n = 0, id = 0
      for (const r of rs) { const m = r.length; let ax = r[m - 2], ay = r[m - 1]; for (let k = 0; k < m; k += 2, id++) { const bx = r[k], by = r[k + 1]; if ((ax <= X) !== (bx <= X)) { const y = ay + (X - ax) / (bx - ax) * (by - ay); let q = n++; while (q > 0 && V[q - 1].y > y) { V[q] = V[q - 1]; q-- } V[q] = { y, e: id } } ax = bx; ay = by } }
      for (let k = 0; k + 1 < n; k += 2) {
        const g0 = round(V[k].y), g1 = round(V[k + 1].y), e = V[k + 1].e
        const tw = round(top(X, V[k + 1].y - .6, 1))
        const ya = max(0, g1 - tw - this.oy), yb = min(H - 1, g1 - round(M) - this.oy)
        for (let y = ya; y <= yb; y++) { const h = g1 - y - this.oy, o = y * W + x; if (hb[o] <= h) { const c = wall(e, x + this.ox, h, tw); if (c) { hb[o] = h; P[o] = c } } }
        let py = null
        for (let g = g0; g < g1; g++) {
          const t = top(X, g + .5, 0), h = round(t), y = g - h - this.oy
          const from = py === null || y <= py ? y : py + 1
          for (let yy = max(0, from); yy <= y && yy < H; yy++) { const o = yy * W + x; if (hb[o] <= h) { const c = roof(X, g + .5, h, g - g0, g1 - g); if (c) { hb[o] = h; P[o] = c } } }
          py = y
        }
        if (py !== null) for (let y = max(0, py + 1); y < min(H, g1 - tw - this.oy); y++) { const h = g1 - y - this.oy, o = y * W + x; if (hb[o] <= h) { hb[o] = h; P[o] = roof(X, g1 - .5, h, g1 - g0, 1) || P[o] } }
      }
    }
  }
  box(e, n, w, d, a, h0, h1, wc, rc) {
    const c = Math.cos(a), s = Math.sin(a), p = []
    for (const [u, v] of [[-w, -d], [w, -d], [w, d], [-w, d]]) { const E = e + (u * c - v * s) / 2, N = n + (u * s + v * c) / 2; p.push((E + N) * 2, E - N) }
    const b = [min(p[0], p[2], p[4], p[6]), min(p[1], p[3], p[5], p[7]) - h1, max(p[0], p[2], p[4], p[6]), max(p[1], p[3], p[5], p[7])]
    if (this.out(b)) return
    const S = [0, 1, 2, 3].map(k => { const q = (k + 3) % 4; return light(p[q * 2], p[q * 2 + 1], p[k * 2], p[k * 2 + 1]) })
    this.cols([p], h0, () => h1, k => mul(wc, S[k]), () => rc)
  }
}
const light = (x0, y0, x1, y1) => { const de = (x1 / 2 + y1 - x0 / 2 - y0) / 2, dn = (x1 / 2 - y1 - x0 / 2 + y0) / 2, l = Math.hypot(de, dn) || 1, ne = dn / l, nn = -de / l; return .66 + .4 * max(0, -ne * .28 - nn * .96) + .05 * ne }
const inside = (rs, x, y) => { let c = false; for (const r of rs) { const m = r.length; let ax = r[m - 2], ay = r[m - 1]; for (let k = 0; k < m; k += 2) { const bx = r[k], by = r[k + 1]; if ((ay <= y) !== (by <= y) && x < ax + (y - ay) / (by - ay) * (bx - ax)) c = !c; ax = bx; ay = by } } return c }
const wx = (sx, gy) => (sx / 2 + gy) / 2, wy = (sx, gy) => (sx / 2 - gy) / 2

function car(T, e, n, a, s) {
  const x = (e + n) * 2, y = e - n
  if (x < T.ox - 14 || x > T.ox + T.w + 14 || y < T.oy - 12 || y > T.oy + T.h + 14) return
  const c = pick(CAR, hash(s, 3, 9)), big = hash(s, 5, 9) < .3
  T.box(e, n, 4.5, 1.9, a, 0, big ? 3 : 2, mul(c, .9), c)
  T.box(e - Math.cos(a) * .3, n - Math.sin(a) * .3, 2.4, 1.6, a, 2, big ? 5 : 4, hex('39444f'), mul(c, 1.08))
}
function traffic(T, r, lift) {
  const c = r.c, p = r.p, every = [34, 38, 48, 70, 110][c]
  if (!every) return
  let s = 0
  for (let k = 0; k + 3 < p.length; k += 2) {
    const e0 = wx(p[k], p[k + 1]), n0 = wy(p[k], p[k + 1]), e1 = wx(p[k + 2], p[k + 3]), n1 = wy(p[k + 2], p[k + 3]), l = Math.hypot(e1 - e0, n1 - n0), a = Math.atan2(n1 - n0, e1 - e0)
    for (let u = floor(s / every) * every; u < s + l; u += every) {
      const z = imul(round(p[0]), 7) + imul(round(p[1]), 13) + round(u) | 0, v = u + hash(z, 1) * every * .8
      if (v < s || v >= s + l) continue
      const t = (v - s) / l, sd = c < 2 ? (hash(z, 2) < .5 ? -1.8 : 1.8) : c === 4 ? (hash(z, 2) < .5 ? -2.8 : 2.8) : (hash(z, 2) < .5 ? -2 : 2)
      car(T, e0 + (e1 - e0) * t + Math.sin(a) * sd, n0 + (n1 - n0) * t - Math.cos(a) * sd, a, z)
    }
    s += l
  }
}

function ground(T, C) {
  const M = {}; for (const c of C) M[c.i + '_' + c.j] = c
  const { w, h, ox, oy, px } = T
  let last = null, li = -1, lj = -1
  for (let y = 0; y < h; y++) {
    const Y = y + oy
    for (let x = 0; x < w; x++) {
      const X = x + ox, r = grain(X >> 1, Y)
      let e = (X / 2 + Y) / 2, n = (X / 2 - Y) / 2
      const i = floor(e / CH), j = floor(n / CH), o = y * w + x
      if (i !== li || j !== lj) { li = i; lj = j; last = M[i + '_' + j] || null }
      if (!last) { px[o] = 0; continue }
      e = max(0, min(CH - .1, e - i * CH + (r - .5) * 2.6)); n = max(0, min(CH - .1, n - j * CH + (grain((X >> 1) + 211, Y + 97) - .5) * 2.6))
      const c = last.g[floor((CH - n) / 2.5 - .001) * 1280 + floor(e / 2.5)] >> 5, q = grain(X + 59, Y + 301)
      px[o] = c > 3 ? (q < .16 ? LAND[c][1] : q > .985 ? LAND[max(4, c - 1)][0] : LAND[c][0]) : LAND[c][q < .15 ? 1 : 0]
    }
  }
}
function areas(T, C) {
  const big = []
  for (const c of C) for (const a of c.a) {
    if (a.c === 10 || T.out(a.b)) continue
    if (a.c === 1) { const P = AREA[1]; T.scan(a.r, (y, x0, x1) => { for (let x = x0; x < x1; x++) { const X = x + T.ox, Y = y + T.oy; T.px[y * T.w + x] = (floor(wx(X, Y) / 7) & 1) ? P[0] : P[1] } }); continue }
    if (a.c === 9) { T.scan(a.r, (y, x0, x1) => { for (let x = x0; x < x1; x++) { const X = x + T.ox, Y = y + T.oy, q = hash(X, Y >> 1, 5); if (q < .4) T.px[y * T.w + x] = q < .05 ? mul(WATER[2], 1.05) : q < .2 ? AREA[9][1] : AREA[9][0] } }); continue }
    T.fill(a.r, AREA[a.c])
    const r = a.r[0], m = r.length
    if (a.c === 4) {
      for (let k = 0, q = m - 2; k < m; q = k, k += 2) T.seg(r[q], r[q + 1], r[k], r[k + 1], hex('d9e6c4'))
      if (m > 16) {
        let bi = 0, bl = 0; const E = [], N = []
        for (let k = 0; k < m; k += 2) { E.push(wx(r[k], r[k + 1])); N.push(wy(r[k], r[k + 1])) }
        const z = E.length
        for (let k = 0; k < z; k++) { const a1 = Math.hypot(E[k] - E[(k + z - 1) % z], N[k] - N[(k + z - 1) % z]), a2 = Math.hypot(E[k] - E[(k + 1) % z], N[k] - N[(k + 1) % z]); if (min(a1, a2) > bl) { bl = min(a1, a2); bi = k } }
        if (bl > 22) { const u = [E[(bi + 1) % z] - E[bi], N[(bi + 1) % z] - N[bi]], v = [E[(bi + z - 1) % z] - E[bi], N[(bi + z - 1) % z] - N[bi]], f = (q, s) => { const l = Math.hypot(...q); return [q[0] / l * s, q[1] / l * s] }, dia = s => { const p = f(u, s), q = f(v, s); return [[0, 0], p, [p[0] + q[0], p[1] + q[1]], q].flatMap(([a, b]) => { const e = E[bi] + a, n = N[bi] + b; return [(e + n) * 2, e - n] }) }, k = min(30, bl * .8); T.fill([dia(k)], AREA[5]); T.fill([dia(k * .72)], AREA[4]) }
      }
    }
    if (a.c === 7) big.push(a)
  }
  return big
}
function lots(T, L, draw) {
  for (const a of L) {
    const r = a.r[0], m = r.length; let bl = 0, an = 0, e0 = 0, n0 = 0
    for (let k = 0, q = m - 2; k < m; q = k, k += 2) { const ea = wx(r[q], r[q + 1]), na = wy(r[q], r[q + 1]), eb = wx(r[k], r[k + 1]), nb = wy(r[k], r[k + 1]), l = Math.hypot(eb - ea, nb - na); if (l > bl) { bl = l; an = Math.atan2(nb - na, eb - ea); e0 = ea; n0 = na } }
    const c = Math.cos(an), s = Math.sin(an); let u0 = INF, u1 = -INF, v0 = INF, v1 = -INF
    for (let k = 0; k < m; k += 2) { const e = wx(r[k], r[k + 1]) - e0, n = wy(r[k], r[k + 1]) - n0, u = e * c + n * s, v = n * c - e * s; u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v) }
    if ((u1 - u0) * (v1 - v0) > 4e5) continue
    const full = .3 + .45 * hash(round(r[0]), round(r[1]), 8)
    for (let v = v0 + 2.8, k = 0; v < v1 - 1; v += k & 1 ? 5.4 : 12, k++) for (let u = u0 + 1.4; u < u1; u += 2.8) {
      const e = e0 + u * c - v * s, n = n0 + u * s + v * c, x = (e + n) * 2, y = e - n
      if (x < T.ox - 20 || x > T.ox + T.w + 20 || y < T.oy - 20 || y > T.oy + T.h + 20) continue
      const f = d => { const E = e - s * d, N = n + c * d; return inside(a.r, (E + N) * 2, E - N) }
      if (!f(-2.4) || !f(2.4)) continue
      if (!draw) { const g = d => { const E = e + c * 1.4 - s * d, N = n + s * 1.4 + c * d; return [(E + N) * 2, E - N] }, p = g(-2.5), q = g(2.5); T.seg(p[0], p[1], q[0], q[1], hex('a5a7aa')) }
      else { const z = hash(round(x), round(y), 11); if (z < full) car(T, e, n, an + 1.5708, round(x) * 31 + round(y)) }
    }
  }
}
function waters(T, C) {
  for (const c of C) for (const s of c.s) if (!T.out(s.b, 20, 20, 20, 20)) { T.stroke(s.p, s.c + 1.2, [SHORE]); }
  for (const c of C) for (const s of c.s) if (!T.out(s.b, 20, 20, 20, 20)) T.stroke(s.p, s.c, [WATER[2], WATER[3]])
  const E = CH
  for (const c of C) for (const a of c.w) {
    if (T.out(a.b, 8, 8, 8, 8)) continue
    if (a.c) { T.fill(a.r.slice(0, 1).map(r => { let x = 0, y = 0, n = r.length / 2; for (let k = 0; k < r.length; k += 2) { x += r[k] / n; y += r[k + 1] / n } return r.map((v, k) => k & 1 ? y + (v - y) * 1.5 : x + (v - x) * 1.5) }), AREA[8]); T.fill(a.r, POOL); continue }
    const rim = w => { for (const r of a.r) for (let m = r.length, k = 0, q = m - 2; k < m; q = k, k += 2) { const e = wx(r[k], r[k + 1]) - c.i * E, n = wy(r[k], r[k + 1]) - c.j * E, e2 = wx(r[q], r[q + 1]) - c.i * E, n2 = wy(r[q], r[q + 1]) - c.j * E; if ((e < .2 && e2 < .2) || (n < .2 && n2 < .2) || (e > E - .2 && e2 > E - .2) || (n > E - .2 && n2 > E - .2)) continue; w(r[q], r[q + 1], r[k], r[k + 1]) } }
    rim((a, b, c, d) => T.stroke([a, b, c, d], 3.4, L2))
    T.scan(a.r, (y, x0, x1) => {
      const Y = y + T.oy
      for (let x = x0; x < x1; x++) {
        const X = x + T.ox, n = noise(X, Y * 2, 420) * 2.2 + noise(X, Y * 2.4, 60) * .9 + (grain(X, Y) - .5) * .35, q = hash(X >> 2, Y, 6)
        T.px[y * T.w + x] = q > .988 ? GLINT : q < .05 ? mul(WATER[min(3, n | 0)], .95) : WATER[min(3, n | 0)]
      }
    })
    rim((a, b, c, d) => T.seg(a, b, c, d, SHORE))
  }
}
const L2 = L('a7a274 98a062')
function boats(T, C) {
  for (const c of C) for (const a of c.w) {
    if (a.c || T.out(a.b, 30, 30, 30, 30) || (a.b[2] - a.b[0]) * (a.b[3] - a.b[1]) < 1.6e6) continue
    const S = 150
    for (let y = floor((T.oy - 40) / S); y <= (T.oy + T.h + 40) / S; y++) for (let x = floor((T.ox - 40) / S); x <= (T.ox + T.w + 40) / S; x++) {
      const z = hash(x, y, 21); if (z > .16) continue
      const X = (x + hash(x, y, 22)) * S, Y = (y + hash(x, y, 23)) * S
      if (![[0, 0], [70, 0], [-70, 0], [0, 40], [0, -40]].every(([p, q]) => inside(a.r, X + p, Y + q))) continue
      const e = wx(X, Y), n = wy(X, Y), an = hash(x, y, 24) * 6.28
      if (z < .09) { T.box(e, n, 7, 2, an, 0, 2, WHT, hex('c89b62')); for (let k = 0; k < 20; k++) for (let q = 0; q <= (20 - k) * .42; q++) T.zdot(X + 1 + q, Y - 3 - k, 3 + k, q > (20 - k) * .3 ? hex('c9d3da') : hex('f7f6f0')); for (let k = 0; k < 22; k++) T.zdot(X, Y - 1 - k, 2 + k, hex('6a5a48')) }
      else { for (let k = 4; k < 26; k++) for (const d of [-1, 1]) { const E = e - Math.cos(an) * k - Math.sin(an) * d * k * .16, N = n - Math.sin(an) * k + Math.cos(an) * d * k * .16; T.dot((E + N) * 2, E - N, k < 14 ? hex('d7eaf0') : GLINT) } T.box(e, n, 6.5, 2.4, an, 0, 3, WHT, hex('efe9da')); T.box(e, n, 2.2, 1.8, an, 3, 5, hex('39556b'), pick(CAR, z * 6)) }
    }
  }
}
function roads(T, C) {
  const V = []
  for (const c of C) for (const r of c.r) if (!T.out(r.b, 70, 70, 70, 70)) V.push(r)
  V.sort((a, b) => ORDER[b.c] - ORDER[a.c])
  for (const r of V) if (EDGE[r.c]) T.stroke(r.p, ROADW[r.c] + (r.c > 1 ? 2.2 : 1.6), [EDGE[r.c]])
  for (const r of V) {
    const w = ROADW[r.c], c = ROADC[r.c]
    if (r.c === 9 || r.c === 10) { T.stroke(r.p, w, [c, mul(c, .9)]); T.dash(r.p, 0, .7, .9, hex('5b4a3c')); T.dash(r.p, .8, 1, 0, hex('a9a7a4')); T.dash(r.p, -.8, 1, 0, hex('a9a7a4')); continue }
    T.stroke(r.p, w, [c, mul(c, .965)])
  }
  for (const r of V) marks(T, r)
  return V
}
function marks(T, r) {
  if (r.c === 0) { T.dash(r.p, 0, 3, 8, WHT); T.dash(r.p, 5, 1, 0, hex('c9c9c4')); T.dash(r.p, -5, 1, 0, YEL) }
  else if (r.c === 1) { T.dash(r.p, 0, 3, 7, WHT) }
  else if (r.c < 4) T.dash(r.p, 0, r.c === 2 ? 1 : 3, r.c === 2 ? 0 : 5, YEL)
  else if (r.c === 13) { T.dash(r.p, 0, 20, 16, WHT); T.dash(r.p, 20, 1, 0, WHT); T.dash(r.p, -20, 1, 0, WHT) }
  else if (r.c === 14) T.dash(r.p, 0, 1, 0, YEL)
}
function bridges(T, C) {
  const Q = []
  for (const c of C) for (const r of c.b) if (!T.out(r.b, 40, 60, 60, 60)) Q.push(r)
  Q.sort((a, b) => ORDER[b.c] - ORDER[a.c])
  for (const r of Q) {
    const p = r.p; let len = 0; const D = [0]
    for (let k = 0; k + 3 < p.length; k += 2) { len += Math.hypot(wx(p[k + 2], p[k + 3]) - wx(p[k], p[k + 1]), wy(p[k + 2], p[k + 3]) - wy(p[k], p[k + 1])); D.push(len) }
    const w = ROADW[r.c] + (r.c < 6 ? 1.6 : 1), peak = min(6.5, 1.5 + len * .09) * VZ, ramp = min(45, len * .4)
    const c = ROADC[r.c], rail = hex('cfcabd')
    for (let k = 0; k + 3 < p.length; k += 2) {
      const x0 = p[k], y0 = p[k + 1], e0 = wx(x0, y0), n0 = wy(x0, y0), l = D[k / 2 + 1] - D[k / 2] || 1, de = (wx(p[k + 2], p[k + 3]) - e0) / l, dn = (wy(p[k + 2], p[k + 3]) - n0) / l
      const q = T.quad(x0, y0, p[k + 2], p[k + 3], w), H = (X, Y) => { const s = D[k / 2] + (wx(X, Y) - e0) * de + (wy(X, Y) - n0) * dn; return max(1, peak * min(1, max(0, min(s, len - s)) / ramp)) }
      T.shade([q.map((v, i) => i & 1 ? v + SHY * peak : v + SHX * peak)])
      T.cols([q], 0, H, (e, x, h, t) => !(e & 1) ? (h > t - 3 ? c : 0) : h > t - 4 ? mul(rail, .88) : (len > 60 && x % 26 < 4) ? hex('8f8b83') : 0, (X, Y) => { const d = -(wx(X, Y) - e0) * dn + (wy(X, Y) - n0) * de, a = abs(d); if (a > w / 2 - .7) return rail; if (r.c < 4 && a < .28) { const s = D[k / 2] + (wx(X, Y) - e0) * de + (wy(X, Y) - n0) * dn; if (r.c === 2 || s % 9 < 3.4) return r.c > 1 ? YEL : WHT } return c })
    }
  }
}
function castOf(T, b) {
  const dx = SHX * b.h, dy = SHY * b.h
  if (b.b[2] + dx < T.ox || b.b[0] > T.ox + T.w || b.b[3] < T.oy || b.b[1] + dy > T.oy + T.h) return
  const r = b.r[0], m = r.length, mx = SHX * b.m, my = SHY * b.m
  T.shade([Array.from(r, (v, k) => k & 1 ? v + dy : v + dx)])
  for (let k = 0, q = m - 2; k < m; q = k, k += 2) T.shade([[r[q] + mx, r[q + 1] + my, r[k] + mx, r[k + 1] + my, r[k] + dx, r[k + 1] + dy, r[q] + dx, r[q + 1] + dy]])
}
const roofTone = (c, t, z) => {
  const r = (c >> 10 & 31) * 8.2, g = (c >> 5 & 31) * 8.2, b = (c & 31) * 8.2, l = (r + g + b) / 3, d = max(r, g, b) - min(r, g, b), s = l < 70 ? .4 : d > 45 ? 1.1 : .7, k = t < 3 ? .74 + 30 / (l + 20) : .8 + 20 / (l + 20)
  const v = min(216, l * k + (t < 3 ? 4 : 8) + (z - .5) * 14), w = (z - .5) * 8
  return rgb(v + (r - l) * s * k + 3 + w, v + (g - l) * s * k, v + (b - l) * s * k - 3 - w)
}
function building(T, b) {
  if (b.b[2] < T.ox || b.b[0] > T.ox + T.w || b.b[3] < T.oy || b.b[1] - b.h * 1.5 - 30 > T.oy + T.h) return
  const s = b.s, z = k => hash(s, k, 31), R = b.r[0], n = R.length / 2; let t = b.t
  const E = new Float64Array(n), N = new Float64Array(n); let ar = 0, bl = 0, ux = 1, uy = 0
  for (let k = 0; k < n; k++) { E[k] = wx(R[2 * k], R[2 * k + 1]); N[k] = wy(R[2 * k], R[2 * k + 1]) }
  for (let k = 0; k < n; k++) { const q = (k + 1) % n, de = E[q] - E[k], dn = N[q] - N[k], l = Math.hypot(de, dn); ar += E[k] * N[q] - E[q] * N[k]; if (l > bl) { bl = l; ux = de / l; uy = dn / l } }
  ar = abs(ar / 2)
  let u0 = INF, u1 = -INF, v0 = INF, v1 = -INF
  for (let k = 0; k < n; k++) { const u = E[k] * ux + N[k] * uy, v = N[k] * ux - E[k] * uy; u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v) }
  if (u1 - u0 < v1 - v0) { [ux, uy] = [-uy, ux];[u0, u1, v0, v1] = [v0, v1, -u1, -u0] }
  const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2, hw = (v1 - v0) / 2, hl = (u1 - u0) / 2, ce = uc * ux - vc * uy, cn = uc * uy + vc * ux, rect = ar / (4 * hw * hl || 1)
  const H = b.h, S = [], X0 = [], X1 = []
  for (const r of b.r) for (let m = r.length, k = 0, q = m - 2; k < m; q = k, k += 2) { S.push(light(r[q], r[q + 1], r[k], r[k + 1])); X0.push(floor(min(r[q], r[k]))); X1.push(floor(max(r[q], r[k]))) }
  const RC = roofTone(b.c, t, z(1))
  const pitched = t <= 2 || t === 9 || (t === 5 && H < 9.5 * VZ && ar < 1600 && z(2) < .75)
  let top = () => H, roof
  if (pitched) {
    const gable = rect > .8 && (t === 0 || t === 9 || z(3) < .72), sl = (t === 9 ? 1.1 : .55 + z(4) * .25) * VZ, rise = min(H * (t === 9 ? .62 : .46), hw * sl), ev = H - rise, g = rise / hw
    const D = []
    for (let k = 0; k < n; k++) { const q = (k + 1) % n, l = Math.hypot(E[q] - E[k], N[q] - N[k]) || 1; D.push([E[k], N[k], (E[q] - E[k]) / l, (N[q] - N[k]) / l, l]) }
    const ds = [-uy, ux], fs = (a, c) => .8 + .27 * max(-.75, -a * .28 - c * .96) * 1 + (a < -.5 ? .03 : 0)
    const hip = (e, m) => { let d = INF, w = 0; for (let k = 0; k < D.length; k++) { const p = D[k], x = e - p[0], y = m - p[1]; let u = x * p[2] + y * p[3]; u = u < 0 ? 0 : u > p[4] ? p[4] : u; const q = Math.hypot(x - u * p[2], y - u * p[3]); if (q < d) { d = q; w = k } } hip.k = w; return d }
    const c1 = mul(RC, fs(ds[0], ds[1])), c2 = mul(RC, fs(-ds[0], -ds[1])), FC = D.map(p => mul(RC, fs(p[3], -p[2])))
    const rows = t === 0 ? 5 : 3
    if (gable) {
      top = (X, Y) => { const v = wy(X, Y) * ux - wx(X, Y) * uy - vc; return ev + max(0, hw - abs(v)) * g }
      roof = (X, Y, h) => { const v = wy(X, Y) * ux - wx(X, Y) * uy - vc, c = v > 0 ? c1 : c2; if (hw - abs(v) < .35) return mul(c, 1.16); if (abs(v) < .3) return mul(RC, 1.12); return h % rows === 0 ? mul(c, .92) : hash(X, Y, 2) < .07 ? mul(c, .95) : c }
    } else {
      top = (X, Y, w) => w ? ev : ev + min(rise, hip(wx(X, Y), wy(X, Y)) * g)
      roof = (X, Y, h) => { const d = hip(wx(X, Y), wy(X, Y)), c = FC[hip.k]; if (d < .3) return mul(c, 1.14); return h % rows === 0 ? mul(c, .92) : c }
    }
  } else if (t === 10) {
    const far = (D, X, Y) => { let d = INF; for (let m = D.length, k = 0, q = m - 2; k < m; q = k, k += 2) { const ax = wx(D[q], D[q + 1]), ay = wy(D[q], D[q + 1]), bx = wx(D[k], D[k + 1]), by = wy(D[k], D[k + 1]), l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, x = wx(X, Y), y = wy(X, Y), u = max(0, min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)); d = min(d, Math.hypot(x - ax - u * (bx - ax), y - ay - u * (by - ay))) } return d }
    const wd = min(48, hw * .52), I = b.r[1], fall = (X, Y) => { const d = far(b.r[0], X, Y); return d < 5 ? 1 : I ? (q => q / (q + d - 5))(far(I, X, Y)) : max(0, 1 - (d - 5) / (wd - 5)) }
    top = (X, Y, w) => w && (!I || far(b.r[0], X, Y) < 2) ? H : max(1, H * fall(X, Y))
    roof = (X, Y, h) => { const f = fall(X, Y); if (f === 1) return hex('d9d6cc'); if (f > 0) return h % 5 === 0 ? hex('5d6672') : hash(X, Y, 4) < .25 ? pick(CAR, hash(X, Y, 5)) : hex('2f5b46'); return floor((wx(X, Y) * ux + wy(X, Y) * uy) / 6) & 1 ? hex('6fae4a') : hex('7fbd56') }
  } else if (t === 11 || t === 15) {
    const r = min(hw, hl), base = b.m
    if (t === 11) { const rr = r, hh = H - base; top = (X, Y, w) => { if (w) return base + 1; const d = Math.hypot(wx(X, Y) - ce, wy(X, Y) - cn) / rr; return base + hh * Math.sqrt(max(0, 1 - d * d)) } }
    else top = (X, Y, w) => { if (w) return base + 1; const d = Math.hypot(wx(X, Y) - ce, wy(X, Y) - cn) / r; return base + (H - base) * max(0, 1 - d) }
    const dc = b.v === 1 ? hex('dedcd2') : b.v === 2 ? hex('74a896') : z(5) < .5 || H > 150 ? hex('c9cfc6') : hex('74a896')
    roof = (X, Y, h) => { const a = (wx(X, Y) - ce) / r, c = (wy(X, Y) - cn) / r, q = floor((Math.atan2(c, a) + 7) * 5); return mul(dc, (.86 + .3 * max(-.8, -a * .3 - c * .9)) * (q & 1 ? .94 : 1)) }
  } else if (t === 16) {
    const ev = H * .42; top = (X, Y) => { const v = wy(X, Y) * ux - wx(X, Y) * uy - vc, u = wx(X, Y) * ux + wy(X, Y) * uy - uc; return ev + (H - ev) * max(0, 1 - abs(v) / hw) * (.72 - .28 * u / hl) }
    roof = (X, Y, h) => { const v = wy(X, Y) * ux - wx(X, Y) * uy - vc, u = wx(X, Y) * ux + wy(X, Y) * uy, sth = (v > 0) === (ux < 0); return sth ? (floor(u / 9) !== floor((u + .9) / 9) || floor(v / 9) !== floor((v + .9) / 9) ? hex('e8edf0') : hex('b4cad6')) : floor(u / 6) & 1 ? hex('4c525b') : hex('565d67') }
  }
  if (!roof) {
    const edge = mul(RC, 1.17), low = mul(RC, .84), g2 = mul(RC, .95), slab = t === 13
    roof = (X, Y, h, a, d) => d <= 1 ? edge : a <= 1 ? edge : a <= 3 ? low : slab ? (floor((wx(X, Y) * ux + wy(X, Y) * uy) / 2.8) & 1 ? hex('a8a59c') : hex('b0ada4')) : hash(X >> 1, Y, 9) < .07 ? g2 : RC
  }
  T.cols(b.r, b.m, top, facade(b, t, S, X0, X1, z, ar, pitched), roof)
  if (pitched && t && t !== 9 && z(6) < .4) { const u = (z(7) - .5) * hl, v = hw * .25; T.box(ce + u * ux - v * uy, cn + u * uy + v * ux, 1, 1, Math.atan2(uy, ux), H * .7, H + 3, hex('9a5b46'), hex('6d4336')) }
  if (t === 9 && ar > 150) {
    const q = hl - 3, sg = z(8) < .5 ? 1 : -1, e = ce + sg * q * ux, m = cn + sg * q * uy, a = Math.atan2(uy, ux), th = H + 14
    T.box(e, m, 4.6, 4.6, a, 0, th, wallOf(b, t, z), RC)
    const p = [[-2.3, -2.3], [2.3, -2.3], [2.3, 2.3], [-2.3, 2.3]].flatMap(([x, y]) => { const A = e + x * ux - y * uy, B = m + x * uy + y * ux; return [(A + B) * 2, A - B] }), c = z(9) < .4 ? hex('6fa08d') : hex('5b5f68')
    T.cols([p], th, (X, Y, w) => w ? th : th + 26 * max(0, 1 - Math.hypot(wx(X, Y) - e, wy(X, Y) - m) / 2.9), () => c, (X, Y) => mul(c, wy(X, Y) < m ? 1.12 : .82))
  }
  if (!pitched && (t === 3 || t === 4 || t === 5 || t === 6 || t === 7 || t === 8) && ar > 160) {
    const m = min(t === 4 ? 26 : 9, 1 + ar / (t === 4 ? 420 : 240) | 0), a = Math.atan2(uy, ux)
    for (let k = 0; k < m; k++) {
      const u = (z(40 + k) - .5) * 2 * (hl - 3), v = (z(70 + k) - .5) * 2 * (hw - 3), e = ce + u * ux - v * uy, q = cn + u * uy + v * ux
      const w = 1.6 + z(100 + k) * (t > 5 ? 5 : 2.6), d = 1.6 + z(130 + k) * 2.4
      if (![[-w, -d], [w, -d], [w, d], [-w, d]].every(([x, y]) => { const A = e + (x * ux - y * uy) * .8, B = q + (x * uy + y * ux) * .8; return inside(b.r, (A + B) * 2, A - B) })) continue
      if (t === 4 && z(160 + k) < .35) T.box(e, q, 2.4, 1.4, a, H, H + 1, hex('9fc0cc'), hex('b9d5dd'))
      else T.box(e, q, w, d, a, H, H + 3 + z(190 + k) * (t > 5 ? 7 : 3), hex('a9aaa8'), hex('c9cac6'))
    }
    if (t === 6 && H > 200) { for (let k = 0; k < 34; k++) T.zdot((ce + cn) * 2, ce - cn - H - k, H + k, k % 8 < 4 ? hex('c9483c') : WHT) }
  }
  if (t === 13) for (let k = 0; k < min(60, ar / 45); k++) { const u = floor((z(40 + k) - .5) * 2 * hl / 2.8) * 2.8, v = floor((z(110 + k) - .5) * 2 * hw / 8) * 8, e = ce + u * ux - v * uy, q = cn + u * uy + v * ux; if (inside(b.r, (e + q) * 2, e - q) && inside(b.r, (e + q) * 2 + 8, e - q) && inside(b.r, (e + q) * 2 - 8, e - q)) { const c = pick(CAR, z(180 + k)); T.box(e, q, 1.9, 4.5, Math.atan2(uy, ux), H, H + 3, mul(c, .9), c) } }
}
function wallOf(b, t, z) { if (b.v) return (t === 6 ? GLASS : t === 8 ? STONE : CONC)[b.v - 1]; return t < 3 ? pick(SIDING, z(11)) : t === 3 ? pick(z(10) < .6 ? BRICK : CONC, z(11)) : t === 4 ? pick(CONC, z(11)) : t === 5 ? (z(10) < .72 ? pick(BRICK, z(11)) : pick(SIDING, z(11))) : t === 6 ? pick(GLASS, z(11)) : t === 7 ? pick(z(10) < .3 ? BRICK : CONC, z(11)) : t === 8 ? pick(STONE, z(11)) : t === 9 ? pick(z(10) < .5 ? BRICK : STONE, z(11)) : t === 12 ? hex('c9c1ae') : t === 13 ? hex('bcb7aa') : t === 10 ? hex('d2bd96') : t === 16 ? hex('6b7480') : hex('d8d3c6') }
function facade(b, t, S, X0, X1, z, ar, pitched) {
  const base = wallOf(b, t, z), s = b.s, C = S.map(v => mul(base, v)), D = S.map(v => mul(base, v * .86)), U = S.map(v => mul(base, v * 1.12))
  const GL = S.map(v => mul(hex('4b6075'), .55 + v * .6)), GH = S.map(v => mul(hex('9cc0d2'), .4 + v * .6)), DK = S.map(v => mul(hex('2f3a48'), .6 + v * .5))
  const door = z(12), M = b.m
  if (t === 0) return (e, x, h, T) => { const w = X1[e] - X0[e], u = x - X0[e]; if (h > T - 1) return D[e]; if (w > 8 && w < 20 && u > 1 && u < w - 1 && h < 6) return h % 2 ? U[e] : mul(WHT, S[e]); return C[e] }
  if (t < 3) return (e, x, h, T) => {
    const w = X1[e] - X0[e], u = x - X0[e], m = 7, p = (u - ((w % m) >> 1) + m) % m, f = h % 8; if (h > T - 1.5) return D[e]
    if (w < 6) return C[e]
    if (h < 6 && w > 12 && u >= (w * .42 | 0) && u < (w * .42 | 0) + 3) return h > 4 ? U[e] : mul(door < .5 ? hex('8a3b30') : hex('4b5a4e'), S[e])
    if (f >= 3 && f <= 5 && p >= 2 && p <= 4) return p === 2 && f === 5 ? GH[e] : GL[e]
    if (f === 2 && p >= 2 && p <= 4) return U[e]
    return h % 3 === 0 ? mix(C[e], D[e], .35) : C[e]
  }
  if (t === 3) { const aw = pick(L('a8443a 3f6f5a 34597f c08a3e 6b6d72'), z(13)); return (e, x, h, T) => { const u = x - X0[e]; if (h > T - 2) return U[e]; if (h < 6) return u % 8 < 1 ? D[e] : h === 4 && u % 5 === 0 ? GH[e] : GL[e]; if (h < 8) return mul(aw, S[e] * (u % 4 < 2 ? 1.1 : .95)); const f = h % 8, p = u % 7; return T > 14 && f > 1 && f < 6 && p > 1 && p < 5 ? GL[e] : C[e] } }
  if (t === 4) { const st = pick(L('a8443a 34597f 5f6b75 4b7d6a c08a3e 8d8a84'), z(13)); return (e, x, h, T) => { const u = x - X0[e], w = X1[e] - X0[e]; if (h > T - 1) return U[e]; if (h > T - 4 && h <= T - 2) return mul(st, S[e]); const q = abs(u - w * .35); if (w > 50 && q < 9 && h < 9) return h > 7 ? mul(st, S[e]) : u % 3 ? GL[e] : GH[e]; if (S[e] < .8 && w > 40 && u % 14 < 7 && u % 14 > 1 && h < 7 && z(14) < .6) return h % 2 ? U[e] : D[e]; return u % 12 === 0 ? D[e] : C[e] } }
  if (t === 5) { const bal = z(13) < .4; return (e, x, h, T) => { const u = x - X0[e], w = X1[e] - X0[e], m = 8, p = (u - ((w % m) >> 1) + m) % m, f = h % 7; if (h > T - 2) return pitched ? D[e] : U[e]; if (w < 6) return C[e]; if (bal && floor(u / m) % 3 === 1 && p > 0 && p < 7) return f < 2 ? mul(WHT, S[e] * .92) : f < 3 ? D[e] : DK[e]; if (f >= 2 && f <= 5 && p >= 2 && p <= 5) return p === 2 && f > 3 ? GH[e] : hash(floor(u / m) + s, h / 7 | 0, e) < .1 ? mul(hex('d9b566'), S[e]) : GL[e]; return f === 1 && p >= 2 && p <= 5 ? U[e] : C[e] } }
  if (t === 6) return (e, x, h, T) => { const u = x - X0[e], w = X1[e] - X0[e]; if (h > T - 3) return D[e]; if (h - M < 9 && M === 0) return u % 6 === 0 ? D[e] : DK[e]; if (u === 0 || u === w) return U[e]; const f = h % 6, q = hash(floor(u / 3) + s, h / 6 | 0, e); if (f === 0) return D[e]; if (u % 3 === 0) return mix(C[e], D[e], .6); const k = ((u * .7 + h * .45 + s % 97) % 90) / 90; return q < .06 ? U[e] : k > .72 ? mul(C[e], 1.16) : q > .9 ? D[e] : mul(C[e], .92 + .22 * h / T) }
  if (t === 7) return (e, x, h, T) => { const u = x - X0[e], f = h % 8; if (h > T - 3) return U[e]; if (f >= 2 && f <= 5) return u % 5 === 0 ? D[e] : f === 5 && hash(u / 5 | 0, h / 8 | 0, s) < .3 ? GH[e] : GL[e]; return C[e] }
  if (t === 8) return (e, x, h, T) => { const u = x - X0[e], p = u % 5, f = h % 7; if (h > T - 4) return h === T - 3 ? D[e] : U[e]; if (p < 2) return p ? C[e] : U[e]; return f < 5 ? (hash(u / 5 | 0, h / 7 | 0, s) < .12 ? GH[e] : GL[e]) : D[e] }
  if (t === 9) return (e, x, h, T) => { const u = x - X0[e], w = X1[e] - X0[e], p = u % 9; if (h > T - 1.5) return D[e]; if (h > 4 && h < 16 && h < T - 3 && p > 2 && p < 6 && w > 10) return h === 15 && p !== 4 ? C[e] : (x + h) % 3 ? mul(hex('3f5a86'), S[e]) : mul(hex('b06a4a'), S[e]); return hash(x, h, s) < .08 ? D[e] : C[e] }
  if (t === 10) return (e, x, h, T) => { const u = x - X0[e]; if (h > T - 4) return U[e]; return h % 16 > 4 && h % 16 < 13 && u % 10 > 2 ? GL[e] : C[e] }
  if (t === 12) return (e, x, h) => { const p = (x - X0[e]) % 13; return p === 0 ? D[e] : p < 4 ? U[e] : p > 9 ? mix(C[e], D[e], .6) : C[e] }
  if (t === 13) return (e, x, h, T) => { const f = h % 8, u = x - X0[e]; return f > 3 && h < T - 3 ? (u % 18 < 2 ? C[e] : DK[e]) : C[e] }
  if (t === 14) return (e, x, h, T) => h > T - 3 ? U[e] : (x - X0[e]) % 16 === 2 ? D[e] : 0
  if (t === 16) return (e, x, h) => { const u = x - X0[e]; return h < 40 && u % 9 ? GL[e] : u % 16 ? C[e] : U[e] }
  return (e, x, h) => (x - X0[e]) % 6 < 2 && h % 12 < 9 ? D[e] : C[e]
}
function trees(T, C) {
  const A = [], S = 5, P = 40
  for (const c of C) {
    const E0 = c.i * CH, N0 = c.j * CH
    const x0 = T.ox - P, x1 = T.ox + T.w + P, y0 = T.oy - P, y1 = T.oy + T.h + 110
    const ea = max(0, floor((wx(x0, y0) - E0) / S)), eb = min(639, floor((wx(x1, y1) - E0) / S)), na = max(0, floor((wy(x0, y1) - N0) / S)), nb = min(639, floor((wy(x1, y0) - N0) / S))
    for (let n = na; n <= nb; n++) for (let e = ea; e <= eb; e++) {
      const sx = (E0 + N0 + (e + n) * S) * 2, gy = E0 - N0 + (e - n) * S
      if (sx < x0 || sx > x1 || gy < y0 || gy > y1) continue
      const v = c.g[1638400 + (639 - n) * 640 + e] >> 4
      if (!v) continue
      const I = E0 / S + e, J = N0 / S + n, a = hash(I, J, 51), d = hash(I, J, 52), k = hash(I, J, 53)
      if (v < 3 && k < .3) continue
      const X = round(sx + (a + d) * S * 1.6), Y = round(gy + (a - d) * S * .8), stand = noise(I, J, 34)
      A.push(X, Y, v, k, stand)
    }
  }
  const W = T.w, H = T.h
  T.trees = A
  for (let q = 0; q < A.length; q += 5) {
    const v = A[q + 2], r = size(v, A[q + 3]), cx = A[q] + r * .9 + v * .9, cy = A[q + 1] - v * .5
    for (let y = floor(cy - r * .55); y <= cy + r * .55; y++) { const yy = y - T.oy; if (yy < 0 || yy >= H) continue; const w = r * 1.15 * Math.sqrt(max(0, 1 - ((y - cy) / (r * .55)) ** 2)); for (let x = max(0, floor(cx - w) - T.ox); x <= min(W - 1, cx + w - T.ox); x++) T.sh[yy * W + x] = 1 }
  }
}
const size = (v, k) => min(15, round(3.6 + v * .85 + k * 2.4))
function plant(T) {
  const A = T.trees, W = T.w, H = T.h, hb = T.hb, P = T.px
  for (let q = 0; q < A.length; q += 5) {
    const X = A[q], Y = A[q + 1], v = A[q + 2], k = A[q + 3], st = A[q + 4], pine = st > .7 ? k < .45 : k < .06, r = size(v, k)
    const s = pine ? sprite(1, max(3, min(9, round(r * .62))), floor(k * 40) % 4) : sprite(0, r, floor(k * 40) % 5), pal = pine ? PINE : LEAF[floor((st * 1.3 + k * .7) * 2) % 4]
    const lift = pine ? 1 : round(r * .95 + v * .9), x0 = X - s.cx - T.ox, y0 = Y - lift - s.cy - T.oy
    if (x0 >= W || x0 + s.w < 0 || y0 >= H || Y - T.oy < 0) continue
    if (!pine) for (let h = 0; h < lift; h++) { T.zdot(X, Y - h, h + .5, hex('5a4433')); if (r > 8) T.zdot(X + 1, Y - h, h + .5, hex('463527')) }
    for (let y = max(0, -y0); y < s.h && y0 + y < H; y++) for (let x = max(0, -x0); x < s.w && x0 + x < W; x++) {
      const c = s.d[y * s.w + x]; if (c < 0) continue
      const o = (y0 + y) * W + x0 + x, h = Y + s.z[y * s.w + x] - (y0 + y + T.oy)
      if (hb[o] <= h) { hb[o] = h; P[o] = pal[c] }
    }
  }
}
function things(T, C) {
  for (const c of C) for (const p of c.p) {
    const x = (p.e + p.n) * 2, y = p.e - p.n
    if (x < T.ox - 80 || x > T.ox + T.w + 80 || y < T.oy - 40 || y > T.oy + T.h + 200) continue
    const z = hash(round(x), round(y), 61), oct = (r, k = 12) => { const o = []; for (let i = 0; i < k; i++) { const a = i / k * 6.283, e = p.e + Math.cos(a) * r, n = p.n + Math.sin(a) * r; o.push((e + n) * 2, e - n) } return o }
    const ball = (r, h0, h1, c, both) => { const o = oct(r), mid = (h0 + h1) / 2, hh = (h1 - h0) / 2, d = (X, Y) => min(1, Math.hypot(wx(X, Y) - p.e, wy(X, Y) - p.n) / r); T.cols([o], h0, (X, Y, w) => w ? mid : mid + hh * Math.sqrt(1 - d(X, Y) ** 2), (e, X, h) => mul(c, (.72 + .3 * (h - h0) / (h1 - h0)) * (1.08 - .3 * (X - x + r * 2.8) / (r * 5.6))), (X, Y) => mul(c, 1.02 - .1 * (X - x) / (r * 2.8))) }
    if (p.t === 1 || p.t === 6) { const h = p.t === 1 ? 62 : max(60, p.h * VZ), g = hex('8e959b'), k = hex('6d747b'); for (let i = 0; i < h; i++) { const w = (1 - i / h) * 5 + .8; T.zdot(x - w, y - i, i + 1, g); T.zdot(x + w, y - i, i + 1, k); if (i % 7 < 1) for (let q = -w; q < w; q++) T.zdot(x + q, y - i, i + 1, k); if (i % 7 === 3 && w > 2) T.zdot(x, y - i, i + 1, g) } if (p.t === 1) for (const l of [h - 6, h - 18, h - 30]) for (let q = -11; q <= 11; q++) T.zdot(x + q, y - l + (q >> 2), l + 6, g); else T.zdot(x, y - h, h + 5, hex('e0483a')) }
    if (p.t === 7) { const a = p.r * 10 * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w = hex('eef0f0'), g = hex('c3cacf'), tail = pick(L('b3283a 27508c 1d3d6b c9483c'), z), at = (u, v) => { const e = p.e + u * c - v * s, n = p.n + u * s + v * c; return [(e + n) * 2, e - n] }, slab = (P, h0, h1, c1, c2) => T.cols([P.flatMap(q => at(...q))], h0, () => h1, () => c1, () => c2)
      slab([[4, 0], [-9, 17], [-13, 17], [-6, 0], [-13, -17], [-9, -17]], 7, 9, mul(g, .8), g); slab([[19, 0], [17, 1.6], [-14, 1.8], [-20, .5], [-20, -.5], [-14, -1.8], [17, -1.6]], 5, 13, mul(w, .84), w); slab([[-14, 0], [-19, 7], [-21, 7], [-19, 0], [-21, -7], [-19, -7]], 11, 12, mul(g, .8), g); slab([[-14, .4], [-20, .4], [-20, -.4], [-14, -.4]], 12, 25, tail, tail) }
    if (p.t === 5) { for (let i = 0; i < 40; i++) T.zdot(x, y - i, i + 1, hex('9aa0a4')); for (let q = -3; q < 4; q++) for (let i = 0; i < 3; i++) T.zdot(x + q, y - 40 - i, 42 + i, i === 1 ? hex('fbf6d8') : hex('c9c9c0')) }
    if (p.t === 2) { const c = pick(L('b9d3dc e9e7df d8dfe0 a9c6b4'), z), r = max(5, min(11, p.r)); for (const a of [.4, 1.97, 3.54, 5.11]) { const e = p.e + Math.cos(a) * r * .8, n = p.n + Math.sin(a) * r * .8; T.box(e, n, .7, .7, 0, 0, 62, mul(c, .9), c) } T.box(p.e, p.n, 1.6, 1.6, 0, 0, 62, c, c); ball(r, 58, 58 + r * 3.6, c) }
    if (p.t === 3 || p.t === 4) { const c = p.t === 3 ? hex('c3c5c2') : pick(L('e6e4dc d5d8d6 c7b796'), z), r = max(2, p.r), h = p.t === 3 ? 44 : min(34, 14 + r); T.cols([oct(r, 14)], 0, (X, Y, w) => w ? h : h + 5 * Math.sqrt(max(0, 1 - ((wx(X, Y) - p.e) ** 2 + (wy(X, Y) - p.n) ** 2) / (r * r))), (e, X, q) => mul(c, (1.06 - .42 * (X - x + r * 2.8) / (r * 5.6)) * (q % 9 === 0 ? .93 : 1)), () => mul(c, 1.08)) }
  }
}
function render(ox, oy, w, h, C) {
  const T = new Tile(ox, oy, w, h)
  ground(T, C)
  const P = areas(T, C); lots(T, P, false)
  waters(T, C)
  const V = roads(T, C)
  for (const c of C) for (const a of c.a) if (a.c === 10 && !T.out(a.b)) { T.shade([a.r[0].map((v, k) => k & 1 ? v - 2 : v + 4)]) }
  trees(T, C)
  for (const c of C) for (const b of c.q) castOf(T, b)
  for (const c of C) for (const a of c.a) if (a.c === 10 && !T.out(a.b)) T.cols(a.r, 0, () => 2, () => hex('7d6244'), () => AREA[10][0])
  const S = T.sh, X = T.px
  for (let k = 0; k < S.length; k++) if (S[k] && X[k]) { const c = X[k]; X[k] = (255 << 24 | ((c >> 16 & 255) * 182 >> 8) + 9 << 16 | ((c >> 8 & 255) * 166 >> 8) << 8 | (c & 255) * 152 >> 8) >>> 0 }
  bridges(T, C); boats(T, C); lots(T, P, true)
  for (const r of V) traffic(T, r)
  for (const c of C) for (const b of c.q) building(T, b)
  things(T, C); plant(T)
  return T.px
}
function need(ox, oy, w, h, NX, NY) {
  const o = [], x0 = ox - 420, x1 = ox + w + 60, y0 = oy - 60, y1 = oy + h + 620
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = (i + j) * CH * 2, b = a + CH * 4, c = (i - j - 1) * CH, d = c + CH * 2; if (b < x0 || a > x1 || d < y0 || c > y1) continue; const lo = max(a, x0), hi = min(b, x1), cx = a + CH * 2, cy = c + CH, qx = max(lo, min(cx, hi)), qy = max(y0, min(cy, y1)); if (abs(qx - cx) / (CH * 2) + abs(qy - cy) / CH <= 1.001) o.push([i, j]) }
  return o
}
function half(p, w, h) { const W = w >> 1, H = h >> 1, o = new Uint32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = 2 * y * w + 2 * x, a = p[k], b = p[k + 1], c = p[k + w], d = p[k + w + 1], n = (a >>> 24 ? 1 : 0) + (b >>> 24 ? 1 : 0) + (c >>> 24 ? 1 : 0) + (d >>> 24 ? 1 : 0); if (n < 4) { o[y * W + x] = n > 1 ? (a || b || c || d) : 0; continue } o[y * W + x] = (255 << 24 | ((a >> 16 & 255) + (b >> 16 & 255) + (c >> 16 & 255) + (d >> 16 & 255) >> 2) << 16 | ((a >> 8 & 255) + (b >> 8 & 255) + (c >> 8 & 255) + (d >> 8 & 255) >> 2) << 8 | (a & 255) + (b & 255) + (c & 255) + (d & 255) >> 2) >>> 0 } return o }
G.Iso = { prep, render, need, half, CH }
})(typeof self !== 'undefined' ? self : globalThis)
