(() => {
  const out = {};
  const sels = ['.hero-visual', '.seal-orbit', '.orbit', '.orbit-disc', '.hero-tag--spicy', '.hero-stamp'];
  for (const s of sels) {
    const el = document.querySelector(s);
    if (!el) { out[s] = null; continue; }
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    out[s] = { rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      opacity: cs.opacity, visibility: cs.visibility, display: cs.display, transform: cs.transform,
      animation: cs.animationName, overflow: cs.overflow };
  }
  const svg = document.querySelector('.orbit');
  out.svgInner = svg ? { children: svg.children.length, w: svg.getBoundingClientRect().width, h: svg.getBoundingClientRect().height } : null;
  return out;
})()
