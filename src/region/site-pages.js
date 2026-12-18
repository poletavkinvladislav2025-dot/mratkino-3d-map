import data from './site-pages.json' with {type:'json'};
import {CITY,distanceKm} from './presets.js';
/** Site page of a place: canonical id first, then the owner's legacy id. */
export function sitePage(place){const path=data.pages[place?.id]||data.pages[place?.sourceRecord?.sourceId];return path?data.origin+path:'';}
/** Visitor-facing page. The track's source and download remain independent. */
export function routeSitePage(route,place){return route?.pagePath?data.origin+route.pagePath:sitePage(place);}

export function routeSiteLinkLabel(place){return place?.name?place.name+' на Visit Beloretsk':'Страница на Visit Beloretsk';}

export function appendRouteSiteLink(card,href,label){
 if(!href)return;
 const link=card.ownerDocument.createElement('a');
 link.className='vb-route-site-link';link.href=href;link.textContent=label;
 link.target='_blank';link.rel='noopener noreferrer';card.append(link);
}
/** Resorts outside the Beloretsk district: kept for visitors arriving from them, shown as secondary. */
export const isNeighbor=place=>data.neighbors.includes(place?.id);
export const kmFromCity=place=>Math.round(distanceKm(place.coordinates,CITY.coordinates)/5)*5;
