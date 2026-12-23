importScripts('iso.js')
const { prep, render, need, half } = Iso, cache = new Map()
const get = async (url, kind) => { for (let k = 0; ; k++) try { const r = await fetch(url); if (!r.ok) throw Error(r.status + ' ' + url); return await r[kind]() } catch (e) { if (k > 2) throw e; await new Promise(f => setTimeout(f, 400 << k)) } }
async function load(i, j) {
  const js = await get(`data/c${i}-${j}.json`, 'json'), blob = new Blob([Uint8Array.from(atob(js.g.split(',')[1]), c => c.charCodeAt(0))], { type: 'image/png' })
  const m = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = new OffscreenCanvas(m.width, m.height), x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(m, 0, 0)
  const d = new Uint32Array(x.getImageData(0, 0, m.width, m.height).data.buffer), g = new Uint8Array(d.length)
  for (let k = 0; k < d.length; k++) g[k] = d[k] & 255
  return prep(i, j, js, g)
}
function chunk(i, j) {
  const k = i + '-' + j
  let p = cache.get(k)
  if (p) cache.delete(k)
  else { p = load(i, j); p.catch(() => cache.delete(k)) }
  cache.set(k, p)
  if (cache.size > 14) cache.delete(cache.keys().next().value)
  return p
}
onmessage = async ({ data: { id, k, x, y, size, nx, ny } }) => {
  try {
    let w = size << k, h = w
    const ox = x * w, oy = y * h, C = await Promise.all(need(ox, oy, w, h, nx, ny).map(([i, j]) => chunk(i, j)))
    if (!C.length) return postMessage({ id, empty: true })
    let p = render(ox, oy, w, h, C)
    for (let q = 0; q < k; q++) { p = half(p, w, h); w >>= 1; h >>= 1 }
    const bmp = await createImageBitmap(new ImageData(new Uint8ClampedArray(p.buffer), w, h))
    postMessage({ id, bmp }, [bmp])
  } catch (e) { postMessage({ id, error: String(e) }) }
}
