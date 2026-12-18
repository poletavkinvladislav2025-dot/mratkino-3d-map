const featuredPlaces = ['waterTower', 'mratkino', 'aygir', 'iremel'];
const destinationsOutsideDistrict = new Set([
 'masim', 'poperechnaya', 'shulgan-tash', 'shulgan-tash-muzey', 'shulgan-tash-zapovednik'
]);

const normalizeSearch = value => String(value ?? '').toLocaleLowerCase('ru')
 .replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const canonicalId = place => place.canonicalId || place.id;

function placeRank(place) {
 const rank = featuredPlaces.indexOf(canonicalId(place));
 return rank === -1 ? featuredPlaces.length : rank;
}

export function mapSearchGroups(places, routes, query) {
 const terms = normalizeSearch(query).split(' ').filter(Boolean);
 const matches = text => {
  const searchable = normalizeSearch(text);
  return terms.every(term => searchable.includes(term));
 };
 const placeById = new Map(places.map(place => [canonicalId(place), place]));
 const aliases = new Set();
 if (terms.length) {
  for (const route of routes) {
   if (route.category !== 'hiking' || route.hasGeometry === false) continue;
   const place = placeById.get(route.mapPlaceId || route.placeId);
   if (place && matches([route.title, route.choiceLabel, place.name].join(' '))) aliases.add(canonicalId(place));
  }
 }
 const localPlaces = [], outside = [];
 const orderedPlaces = [...placeById.values()].filter(place => aliases.has(canonicalId(place)) ||
    matches([place.name, place.address, canonicalId(place)].join(' ')))
  .sort((a,b) => placeRank(a) - placeRank(b));
 for (const place of orderedPlaces) {
  const group = place.neighbor || destinationsOutsideDistrict.has(canonicalId(place)) ? outside : localPlaces;
  group.push(place);
 }
 return [
  {title:'Места', items:localPlaces},
  {title:'За пределами Белорецкого района', items:outside}
 ].filter(group => group.items.length);
}
