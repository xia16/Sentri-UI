// skeptic helper: list small targets and small text inside the flow overlay
exports.audit = (page) => page.evaluate(() => {
  const root = document.querySelector('[data-flow]') || document.body;
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const small = [], tiny = [], seen = new Set();
  root.querySelectorAll('button, [role=button], [role=checkbox], input, [data-fl], [data-edpart], [data-pre], [data-tgt]').forEach((e) => {
    if (!vis(e)) return; const r = e.getBoundingClientRect();
    if (r.height < 44 || r.width < 44) { const k = (e.getAttribute('data-fl') || e.getAttribute('aria-label') || e.textContent.trim().slice(0, 30)) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); if (!seen.has(k)) { seen.add(k); small.push(k); } }
    // text inside an acted-on control
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const t = n.textContent.trim(); if (!t) continue; const fs = parseFloat(getComputedStyle(n.parentElement).fontSize); if (fs < 13) { const k = t.slice(0, 30) + ' ' + fs + 'px'; if (!seen.has(k)) { seen.add(k); tiny.push(k); } } }
  });
  // any text under 11 px anywhere in the overlay
  const quiet = []; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const t = n.textContent.trim(); if (!t || !n.parentElement || !vis(n.parentElement)) continue; const fs = parseFloat(getComputedStyle(n.parentElement).fontSize); if (fs < 11) quiet.push(t.slice(0, 30) + ' ' + fs + 'px'); }
  // clipped text: scrollWidth > clientWidth on leaf elements with nowrap / overflow hidden
  const clip = []; root.querySelectorAll('*').forEach((e) => { if (!vis(e) || e.children.length) return; if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') clip.push(e.textContent.trim().slice(0, 40)); });
  return { small, tiny, quiet: quiet.slice(0, 20), clip: clip.slice(0, 20) };
});
