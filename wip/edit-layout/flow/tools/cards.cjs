// cards.cjs: what a card, a list or a menu that scrolls looks like, for walks (round 36, point 14). Reads the page, changes nothing.
//   const C = require(process.env.FLOW + '/tools/cards.cjs')(U);  await C.whole('lane A');
// whole(name): everything that scrolls now has no bar along its bottom, nothing in it is cut at the right, and what stands in it is as far from the left edge as from the right one
module.exports = (U) => {
  const C = { seen: [] };
  C.look = () => U.peek(() => {
    const vis = (e) => { for (let q = e; q && q.nodeType === 1; q = q.parentElement) { const s = getComputedStyle(q); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } const b = e.getBoundingClientRect(); return b.width > 40 && b.height > 30 && b.right > 0 && b.left < innerWidth; };
    const name = (x) => (x.getAttribute('aria-label') || x.getAttribute('data-fl') || x.textContent || x.tagName).trim().replace(/\s+/g, ' ').slice(0, 30);
    return [...document.querySelectorAll('body *')].filter((e) => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY + s.overflowX) && vis(e); }).map((e) => {
      const s = getComputedStyle(e), b = e.getBoundingClientRect(), L = b.left + e.clientLeft, R = L + e.clientWidth, side = /(auto|scroll)/.test(s.overflowX) && !/(auto|scroll)/.test(s.overflowY), all = [...e.querySelectorAll('*')].filter((x) => { const q = x.getBoundingClientRect(); return q.width > 1 && q.height > 1 && !x.closest('svg svg') && (x.tagName === 'svg' || !x.closest('svg')); });
      // (what is inside a box that hides what sticks out counts as cut when it sticks out of that box)
      const cut = side ? [] : all.filter((x) => /^(BUTTON|INPUT|svg|SPAN|DIV)$/.test(x.tagName)).filter((x) => { let r = R; for (let q = x.parentElement; q && q !== e; q = q.parentElement) if (getComputedStyle(q).overflowX !== 'visible') { const z = q.getBoundingClientRect(); r = Math.min(r, z.right); if (getComputedStyle(q).textOverflow === 'ellipsis') return false; } return x.getBoundingClientRect().right > r + 1; });
      const blk = all.filter((x) => { const c = getComputedStyle(x), q = x.getBoundingClientRect(); return q.width > b.width * 0.6 && c.backgroundColor !== 'rgba(0, 0, 0, 0)' && q.width < b.width - 2; }), box = e.closest('[data-panel],[data-edcard],[data-zone],[data-pcard] > div,[data-pop],[role=menu]'), bb = (box || e).getBoundingClientRect(); // (the messages of the chat and a whole page are no card: only what is cut counts there)
      const l = box && blk.length ? Math.min(...blk.map((x) => x.getBoundingClientRect().left)) - bb.left : null, r = box && blk.length ? bb.right - Math.max(...blk.map((x) => x.getBoundingClientRect().right)) : null;
      return { id: e.getAttribute('data-scroll') || e.getAttribute('data-zone') || e.getAttribute('role') || e.getAttribute('data-pop') && 'pop' || e.tagName + '.' + (e.className || '').toString().slice(0, 20), over: e.scrollHeight > e.clientHeight + 1, seen: e.clientHeight, all: e.scrollHeight, bar: e.offsetWidth - e.clientWidth, side: side, hbar: e.offsetHeight - e.clientHeight - e.clientTop * 2 > 1 && s.overflowX !== 'hidden' && !side, wide: side ? 0 : e.scrollWidth - e.clientWidth, cut: [...new Set(cut.map(name))].slice(0, 4), l: l == null ? null : Math.round(l), r: r == null ? null : Math.round(r) };
    });
  });
  C.whole = async (n, shot) => {
    await U.wait(400); const q = await C.look(); let bad = 0;
    q.forEach((x) => { const no = []; if (x.hbar) no.push('a bar along the bottom'); if (x.cut.length) no.push('cut: ' + x.cut.join(', ')); if (x.l != null && x.l >= 0 && Math.abs(x.l - x.r) > 1) no.push('left ' + x.l + ', right ' + x.r); C.seen.push(n + '/' + x.id); if (no.length) bad++; U.ok(!no.length, n + ' (' + x.id + (x.over ? ', scrolls: ' + x.all + ' in ' + x.seen : '') + (x.l == null ? '' : ', edges ' + x.l + ' and ' + x.r) + ')' + (no.length ? ': ' + no.join('; ') : '')); });
    if (!q.length) U.say('     ' + n + ': nothing that could scroll'); if (shot !== false && (bad || shot)) await U.shot(n.replace(/[^a-z0-9]+/gi, '_')); return q;
  };
  return C;
};
