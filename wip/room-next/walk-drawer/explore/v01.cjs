/* 01 Morning fog. No panel and no edge: paper-coloured fog rises out of the map and the words stand on it.
   Time is distance: what can be done now stands dark in front, what is weeks away is paler, further back in the fog. Late is the only colour.
   Production stands large in the clear part; the rest lies lower and small in a second, greener bank. What does not fit dissolves at the lower edge.
   While nothing can be done, the date stands at the right, where the button will be. */
const far = (l) => l.state === 'late' ? 'late' : l.state === 'wait' ? (l.unit === 'h' ? 't1' : 't2') : l.state === 'open' || l.state === 'know' || l.n > 1 ? 't1' : 't0';
const row = (l) => {
  const wait = l.state === 'wait', when = wait ? l.when.slice(0, l.when.lastIndexOf(', ')) : l.when;
  return `<div class="ln ${far(l)}" data-key="line"><span class="tx"><b>${l.title}</b><span class="wh"><span>${l.who ? `${l.who}, ` : ''}<em>${l.who ? when[0].toLowerCase() + when.slice(1) : when}</em></span>${wait ? `<time>${l.date}</time>` : ''}</span></span>${l.btn ? `<button class="go" data-key="act">${l.btn}</button>` : ''}</div>`;
};
module.exports = { id: 'v01', name: 'Morning fog', idea: 'Fog rises out of the map; what is near in time stands dark in front, what is far is paler.',
  css: `.w { position: relative; }
.fog { --f: 136px; position: absolute; left: 0; right: 0; top: calc(0px - var(--f)); bottom: 0; } .fog.short { --f: 86px; } .fog.r { transform: scaleX(-1); }
.fog i { position: absolute; inset: 0; }
.b1 { backdrop-filter: blur(1.5px); -webkit-mask: linear-gradient(174deg, #0000 calc(var(--f) * .5), #000 calc(var(--f) * .92)); mask: linear-gradient(174deg, #0000 calc(var(--f) * .5), #000 calc(var(--f) * .92)); }
.b2 { backdrop-filter: blur(6px); -webkit-mask: linear-gradient(174deg, #0000 calc(var(--f) * .74), #000 calc(var(--f) * 1.3)); mask: linear-gradient(174deg, #0000 calc(var(--f) * .74), #000 calc(var(--f) * 1.3)); }
.c { background: radial-gradient(66% calc(var(--f) * .13) at 72% calc(var(--f) * .3), #fcfcf88c 0, #fcfcf852 45%, #fcfcf800 100%), radial-gradient(76% calc(var(--f) * .82) at 108% calc(var(--f) * .95), #fcfcf8 0, #fcfcf8e6 34%, #fcfcf885 62%, #fcfcf829 85%, #fcfcf800 100%), radial-gradient(52% calc(var(--f) * .5) at 12% calc(var(--f) * 1.1), #fcfcf8 0, #fcfcf8c4 40%, #fcfcf840 78%, #fcfcf800 100%), linear-gradient(#fcfcf800 calc(var(--f) * .12), #fcfcf814 calc(var(--f) * .32), #fcfcf83d calc(var(--f) * .5), #fcfcf88f calc(var(--f) * .7), #fcfcf8d1 calc(var(--f) * .88), #fcfcf8f5 calc(var(--f) * 1.06), #fcfcf8 calc(var(--f) * 1.2)); }
.sc { position: relative; max-height: calc(var(--phone, 844px) * .55 - 118px); overflow: auto; overscroll-behavior: contain; }
@keyframes thin { 0%, 6% { -webkit-mask-image: linear-gradient(#000 calc(100% - 56px), #000000b8 calc(100% - 38px), #00000048 calc(100% - 14px), #0000); mask-image: linear-gradient(#000 calc(100% - 56px), #000000b8 calc(100% - 38px), #00000048 calc(100% - 14px), #0000); } 6.1%, 96% { -webkit-mask-image: linear-gradient(#0000, #00000048 10px, #000000b8 22px, #000 34px, #000 calc(100% - 56px), #000000b8 calc(100% - 38px), #00000048 calc(100% - 14px), #0000); mask-image: linear-gradient(#0000, #00000048 10px, #000000b8 22px, #000 34px, #000 calc(100% - 56px), #000000b8 calc(100% - 38px), #00000048 calc(100% - 14px), #0000); } 96.1%, 100% { -webkit-mask-image: linear-gradient(#0000, #00000048 10px, #000000b8 22px, #000 34px); mask-image: linear-gradient(#0000, #00000048 10px, #000000b8 22px, #000 34px); } }
@supports (animation-timeline: scroll()) { .sc { animation: thin step-end both; animation-timeline: scroll(self); } }
.part { padding: 0 22px; }
.ln { display: flex; align-items: center; justify-content: space-between; gap: 10px; color: var(--c); }
.t0 { --c: #20291f; --d: #37422f; } .t1 { --c: #3c4738; --d: #47523f; } .t2 { --c: #5a6654; --d: #5a6654; } .late { --c: #20291f; --d: #7d5410; }
.tx { display: grid; min-width: 0; flex: 1; } .tx b { font-weight: 500; } .wh { color: var(--d); display: flex; justify-content: space-between; } .late em { font-weight: 600; }
.prod .ln { min-height: 54px; } .prod b { font-size: 23px; line-height: 27px; letter-spacing: -.022em; } .prod .wh { font-size: 15px; line-height: 20px; }
.one .ln { min-height: 74px; } .one b { font-size: 34px; line-height: 41px; letter-spacing: -.036em; margin-left: -2px; } .one .wh { font-size: 19px; line-height: 26px; letter-spacing: -.01em; }
.go { height: 48px; border-radius: 24px; padding: 0 17px; min-width: 84px; text-align: center; font-size: 16px; font-weight: 600; letter-spacing: -.005em; white-space: nowrap; flex: none; background: var(--c); color: #fff; }
.late .go { background: var(--late-mark); color: var(--ink); }
.rest { position: relative; margin-top: 6px; padding-top: 28px; padding-bottom: 24px; } .rest::before { content: ''; position: absolute; inset: 0; background: linear-gradient(#dfe8d400, #dfe8d43d 10px, #dfe8d4b3 24px, #dfe8d4e6 36px, #dfe8d4 50px); -webkit-mask: linear-gradient(#000 calc(100% - 50px), #000000b3 calc(100% - 24px), #0000003d calc(100% - 9px), #0000); mask: linear-gradient(#000 calc(100% - 50px), #000000b3 calc(100% - 24px), #0000003d calc(100% - 9px), #0000); }
.rest .ln { min-height: 54px; position: relative; } .rest b { font-size: 16px; line-height: 21px; } .rest .wh { font-size: 15px; line-height: 20px; }
.rest .go { background: #fcfcf8; color: var(--ink); } .rest .late .go { background: #f3d284; }
.foot { position: relative; padding: 8px 14px 6px; }
.way, .tools { display: flex; align-items: center; justify-content: space-between; }
.way button { height: 56px; display: flex; align-items: center; gap: 8px; font-size: 22px; font-weight: 500; letter-spacing: -.02em; }
.way .k { width: 116px; padding: 0 8px; color: #3c4738; } .way .k svg { margin-left: -5px; } .way .on svg { margin: 0 -5px 0 0; } .way .on { justify-content: flex-end; color: var(--ink); font-weight: 600; } .way .no { font-size: 18px; color: #465143; width: 112px; justify-content: center; gap: 4px; }
.tools button { height: 44px; min-width: 44px; padding: 0 8px; display: flex; align-items: center; justify-content: center; gap: 7px; font-size: 15px; color: #465143; } .tools [data-key=find] svg { margin-left: -2px; } .tools [data-key=close] { justify-content: flex-end; } .tools [data-key=close] svg { margin-right: -4px; }`,
  draw(s, h) {
    const p = s.lines.filter((l) => l.part === 'prod'), r = s.lines.filter((l) => l.part === 'rest'), here = h.pens(s).find((x) => x.here), tall = p.length * 54 + (r.length ? 58 + r.length * 54 : 0) > 290;
    return { penY: 300, panel: `<div class="w"><div class="fog ${here && here.side === 'right' ? 'r' : ''} ${tall ? 'short' : ''}"><i class="b1"></i><i class="b2"></i><i class="c"></i></div><div class="sc" data-scroll><div class="part prod ${p.length === 1 ? 'one' : ''}">${p.map(row).join('')}</div>${r.length ? `<div class="part rest">${r.map(row).join('')}</div>` : ''}</div>
<div class="foot"><div class="way"><button class="k" data-key="back">${h.ic('down', 22, 1.8)}${h.prev(s)}</button><button class="no" data-key="record">${s.no || s.pen}${h.ic('right', 16, 1.8)}</button><button class="k on" data-key="on">${h.next(s)}${h.ic('up', 22, 2.1)}</button></div>
<div class="tools"><button data-key="find">${h.ic('search', 18, 1.7)}Pig or pen</button><button data-key="scan" aria-label="Scan">${h.ic('scan', 19, 1.7)}</button><button data-key="add">${h.ic('plus', 18, 1.7)}Record</button><button data-key="close" aria-label="Close">${h.ic('close', 19, 1.7)}</button></div></div></div>` };
  } };
