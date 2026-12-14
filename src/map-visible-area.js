/** Pixel coordinates relative to the map canvas, excluding its open place card. */
export function visibleMapArea(map,card=null,dock='right'){
 const w=Math.max(1,map.width),h=Math.max(1,map.height);
 const right=card&&card.width>0&&card.height>0&&dock==='right'?Math.max(Math.min(44,w),Math.min(w,card.left-map.left)):w;
 const bottom=card&&card.width>0&&card.height>0&&dock==='bottom'?Math.max(Math.min(44,h),Math.min(h,card.top-map.top)):h;
 return {x:right/2,y:bottom/2,padding:{left:0,top:0,right:w-right,bottom:h-bottom}};
}

export function mapFramePadding(map,card=null,dock='right'){
 const {padding}=visibleMapArea(map,card,dock);
 const inset=Math.round(Math.min(64,Math.max(14,Math.min(map.width-padding.right,map.height-padding.bottom)*.1)));
 return {left:inset,top:inset,right:padding.right+inset,bottom:padding.bottom+inset};
}

export function mapFrameDuration(){
 return matchMedia('(prefers-reduced-motion: reduce)').matches?0:500;
}
