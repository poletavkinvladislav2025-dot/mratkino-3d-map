const markerGlyphs={
 mountain:'<path d="m4 18 5-9 3 5 3-7 5 11H4Z"/>',
 culture:'<path d="m4 9 8-4 8 4H4m2 3v5m4-5v5m4-5v5m4-5v5M4 19h16"/>',
 resort:'<path d="m6 5 9 13c1 2 3 2 4 0M11 5l-5 12m-2 2 4 1"/>',
 nature:'<path d="M19 5c-8 0-13 3-13 9a5 5 0 0 0 5 5c6 0 8-7 8-14ZM5 20l8-8"/>',
 stamp:'<path d="M9 10V7a3 3 0 0 1 6 0v3l3 3v3H6v-3l3-3ZM6 20h12"/>',
 railway:'<rect x="6" y="4" width="12" height="13" rx="3"/><path d="M6 10h12m-9 7-2 3m8-3 2 3m-8-6h.01m6 0h.01"/>',
};

export function placeMarkerKind(point){
 if(point.kind==='stamp-point')return 'stamp';
 if(point.railwayIcon)return 'railway';
 if(['peak','ridge','rocks'].includes(point.kind))return 'mountain';
 if(['heritage','museum'].includes(point.kind))return 'culture';
 if(['resort','nordic','training-park'].includes(point.kind))return 'resort';
 return 'nature';
}

/** Shared badge for the ordinary and 3D maps. The visible badge is smaller than its target. */
export function placeMarkerSvg(point,selected=false){
 const kind=placeMarkerKind(point),stamp=kind==='stamp';
 const fill=stamp?'#8f4e28':point.neighbor?'#586b61':kind==='culture'?'#41566b':'#1b4936';
 const ring=selected?'<circle cx="16" cy="16" r="14.7" fill="none" stroke="#172e24" stroke-width="2"/>':'';
 const sale=stamp&&(point.sellsPassport===true||point.sellsPassports===true)?'<circle cx="25" cy="25" r="6" fill="#1b4936" stroke="white" stroke-width="1.3"/><path d="M22 25h6m-3-3v6" stroke="white" stroke-width="1.6" stroke-linecap="round"/>':'';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12.5" fill="${fill}" stroke="white" stroke-width="2"/>${ring}<g transform="translate(6.4 6.4) scale(.8)" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${markerGlyphs[kind]}</g>${sale}</svg>`;
}
