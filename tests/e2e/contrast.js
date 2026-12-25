// Textes visibles dont le contraste est insuffisant (WCAG AA : 4,5 ; 3 pour les grands textes).
(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1
  const cx = cv.getContext('2d', { willReadFrequently: true })
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255] }
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1)
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]) }
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
  // Fonds possibles d'un élément : couleurs empilées ; un dégradé compte par chacune de ses couleurs.
  const backs = (el) => {
    const layers = []
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e)
      const stops = s.backgroundImage.includes('gradient') ? s.backgroundImage.match(/(?:rgba?|color|oklab|oklch)\([^()]*\)/g) : null
      if (stops) { layers.push(stops.map(rgba)); break }
      const c = rgba(s.backgroundColor)
      if (c[3] > 0) layers.push([c])
      if (c[3] === 1) break
    }
    let acc = [[255, 255, 255, 1]]
    for (const l of layers.reverse()) acc = acc.flatMap((b) => l.map((c) => over(c, b)))
    return acc
  }
  const bad = []
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) {
    const text = walk.currentNode.textContent.trim(), el = walk.currentNode.parentElement
    if (!/[\p{L}\p{N}]/u.test(text) || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    if (el.closest('[role=img], option, script, style, :disabled, [aria-hidden=true]')) continue
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue
    const s = getComputedStyle(el), size = parseFloat(s.fontSize), need = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5
    for (const b of backs(el)) {
      const fg = over(rgba(s.color), b), k = ratio(fg, b)
      if (k < need - 0.02) { const h = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); bad.push({ text: text.slice(0, 40), fg: h(fg), bg: h(b), ratio: Math.round(k * 100) / 100, need }); break }
    }
  }
  return bad
})()
