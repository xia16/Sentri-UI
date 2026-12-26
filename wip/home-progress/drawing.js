// Shared line icons, independent of the phone's fonts.
const glyphs={
 plus:'M12 4v16M4 12h16',minus:'M4 12h16',layers:'M4 6h1m3 0h12M4 12h1m3 0h12M4 18h1m3 0h12',
 play:'M7 4.8Q7 3 8.6 4L20 11Q21.5 12 20 13L8.6 20Q7 21 7 19.2Z',
 pause:'M7 5h3v14H7z M14 5h3v14h-3z', up:'m6 15 6-6 6 6',down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6',left:'m15 6-6 6 6 6',
 back:'M20 12H4m7-7-7 7 7 7',next:'M4 12h16m-7-7 7 7-7 7',close:'m6 6 12 12M6 18 18 6',
 person:'M4 20c0-4 3-6 8-6s8 2 8 6 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 team:'M2 20c0-4 2.8-6 7-6s7 2 7 6 M12.7 7.2a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 1 1 7.4 0 M16 4a3.5 3.5 0 0 1 0 6.8M18 14q4 1 4 5',
 search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5L21 21',
 zoom:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5L21 21M7.5 10.5h6m-3-3v6',
 fit:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',check:'m5 12 4 4 10-10',
 pin:'M19.5 10c0 5-7.5 11.5-7.5 11.5S4.5 15 4.5 10a7.5 7.5 0 1 1 15 0M14.6 10a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 1 1 5.2 0',
 map:'m2.5 5.5 6-2 7 2.5 6-2v14.5l-6 2-7-2.5-6 2zM8.5 3.5V18m7-12v14.5',
 lock:'M6 10h12q1 0 1 1v8q0 1-1 1H6q-1 0-1-1v-8q0-1 1-1ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v2',
 bag:'M4 8q0-1 1-1h14q1 0 1 1l1 11q0 1-1 1H4q-1 0-1-1L4 8ZM9 7V5q0-2 2-2h2q2 0 2 2v2M3.8 12H20M10 12v2h4v-2',
 info:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0 M12 11v5m0-9v.5',
 barn:'m2 10 3-5 7-3 7 3 3 5M4 10v11h16V10L12 6zM9 21v-7h6v7',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M19 5l-1.5 1.5M5 19l1.5-1.5M19 19l-1.5-1.5',
 sunrise:'M2 16h20M5 20h14M7 16a5 5 0 0 1 10 0M12 8V3M9.5 5.5 12 3l2.5 2.5M4 8l2 2m12 0 2-2',
 eye:'M2 12Q12-3 22 12 12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 wave:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
 again:'M4 9a8.5 8.5 0 1 1 .5 7M4 4v5h5',
 skip:'M5 6v12l10-6zM18 5v14',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 prev:'M19 6v12L9 12zM6 5v14', menu:'M3 6h18M3 12h18M3 18h18',
 arrow:'M5 19 19 5M7 5h12v12',leaf:'M5 19C1 7 9 5 20 3c-1 11-3 20-15 16Zm-2 2 12-12',
 spark:'M10 3q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9Zm9 0v5m-2.5-2.5h5'
};
const icon=(name,size=20,w=1.8)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(['play','pause'].includes(name)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[name]+'"/></svg>';
const mark='<svg width="35" height="37" viewBox="0 0 36 38" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"><path d="M31 8 26 5Q23 3 19 5L7 10Q4 11 4 15v12l21-9M5 30l5 3q3 2 7 0l12-5q3-1 3-5V11l-21 9"/></svg>';
const statusGlyph='<svg aria-hidden="true" width="66" height="13" viewBox="0 0 66 13" fill="currentColor"><path d="M0 8h3v4H0zM4.5 6h3v6h-3zM9 3.5h3V12H9zM13.5 1h3v11h-3Z"/><path d="M21 4q8-7 16 0l-2 2q-6-5-12 0zm3 3q5-4 10 0l-2 2q-3-2-6 0zm3 3q2-2 4 0l-2 2Z"/><rect x="42" y="1" width="21" height="11" rx="3" fill="none" stroke="currentColor"/><rect x="44" y="3" width="17" height="7" rx="1.4"/><rect x="64" y="4.5" width="1.5" height="4" rx=".7"/></svg>';
function hills(){
  return '<svg class="hills" viewBox="0 0 370 78" preserveAspectRatio="none" aria-hidden="true"><path d="M0 57Q80 10 180 40T370 26V78H0" fill="#dfe8cf"/><circle cx="291" cy="27" r="16" fill="#edc78a"/><path fill="#b4c8aa" d="M50 78q90-61 170-42t150-8v50Z"/><path fill="#8caa89" d="M0 60Q140 46 250 55Q341 27 370 41V78H0"/><g fill="#526e52"><path d="M228 48v-13l15-10 15 10v13m3 0V34h43v14"/><path d="M244 25h44l16 9h-44Z" fill="#718d6a"/><path d="M312 47V24q6-10 12 0v23zm-4 0V30q-3-8-7 0v17"/><path d="M237 48V37h11v11" fill="#d7e2c7"/></g><path fill="#688460" d="M118 78Q236 24 370 59v19Z"/><path fill="#a6be8f" d="M0 42Q122 42 262 78H0"/><g stroke="#e0e7c8" stroke-width="1.2" fill="none" opacity=".7"><path d="M0 48q87 0 212 30M0 54q72 0 168 24M0 62q52 0 111 16M275 78q46-15 95-12M304 78q29-8 66-6"/></g></svg>';
}

Object.assign(glyphs,{
 wrench:'M14 6.5 18.5 2a6 6 0 0 0-7.7 7.7L3 17.5A2.5 2.5 0 1 0 6.5 21l7.8-7.8A6 6 0 0 0 22 5.5L17.5 10 14 6.5Z',
 feed:'M2.5 13.5h19l-2 6h-15zM6 13C5 9 8 6 11 6c4 0 5 2 7 6M9 10l1-1m3-1 1 1m-2 4 1-1M14 6l3-3m-7 3L8 3',
 note:'M5 3h14a1 1 0 0 1 1 1v11l-6 6H5q-1 0-1-1V4q0-1 1-1Z M14 21v-6h6M8 8h8m-8 4h4',
 dose:'M6 13l7-7 5 5-7 7-4-1ZM10 4l10 10M15 9l4-4m-2-2 4 4M7 17l-5 5M10 10l2 2',
 ruler:'M3 16 16 3l5 5L8 21z M7 12l2 2m1-5 1 1m2-4 2 2',
 walk:'M14.5 4a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0ZM5 12l2-4 4.5-1 3.5 5 4 1M12 8l-2 6 5 3 1 5M10 14l-2 5-4 2',
 heat:'M12 21 4 13C-2 6 6-1 12 6c6-7 14 0 8 7z',
 breed:'M13 14a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM11.5 10.5 20 2m-6 0h6v6M8 19v4m-3-2h6',
 preg:'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm2 5a3 3 0 1 0 0 6h2M9 13q.5 4 5 4',
 return:'M2 10h5V5m-5 5 4-4a9 9 0 1 1-2 11 M10 12h5',
 farrow:'M5 8 3 4q4 0 6 2 3-1 6 0 2-2 6-2l-2 4c7 10-7 17-14 10q-5-5 0-10ZM8 11v.2m8-.2v.2M16 16a4 2.4 0 1 1-8 0 4 2.4 0 0 1 8 0',
 process:'M4 5h16v16H4zM8 3v4h8V3zM8 14l3 3 5-6',undo:'M3 10h11a6 6 0 0 1 0 12h-3M3 10l6-6m-6 6 6 6',
 swap:'M2 7h18l-4-4M22 17H4l4 4',list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1'
});
glyphs.vac=glyphs.dose;
const symbol=(kind,n=20)=>icon(kind,n,1.8);
const countText=(n,s)=>n+' '+s+(n===1?'':'s');

Object.assign(glyphs,roomGlyphs);
