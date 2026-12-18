import {distanceKm, PLACES} from './presets.js';

export function nearbyPlaces(place) {
 if (!place.coordinates || place.kind === 'stamp-point') return [];
 return PLACES.filter(candidate => candidate.id !== place.id && candidate.coordinates && candidate.kind !== 'stamp-point')
  .map(candidate => ({place:candidate, distance:distanceKm(place.coordinates,candidate.coordinates)}))
  .sort((a,b) => a.distance-b.distance).slice(0,3)
  .map(({place,distance}) => ({
   place,
   label:place.name+' · '+(distance < 1 ? Math.max(1,Math.round(distance*1000))+' м' :
    distance.toLocaleString('ru-RU',{maximumFractionDigits:1})+' км')
  }));
}
