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
 const outsideDistrict = place => place && (place.neighbor || destinationsOutsideDistrict.has(canonicalId(place)));
 const placeById = new Map(places.map(place => [canonicalId(place), place]));
 const localPlaces = [], walking = [], winter = [], longDistance = [], outside = [];
 const orderedPlaces = places.filter(place => matches([place.name, place.address, canonicalId(place)].join(' ')))
  .sort((a,b) => placeRank(a) - placeRank(b));
 for (const place of orderedPlaces) {
  const group = outsideDistrict(place) ? outside : localPlaces;
  group.push({place});
 }
 for (const route of routes) {
  if (route.category === 'lift' || route.hasGeometry === false) continue;
  const place = placeById.get(route.mapPlaceId || route.placeId);
  if (!matches([route.title, route.choiceLabel, place?.name].join(' '))) continue;
  const group = outsideDistrict(place) ? outside : route.placeId === 'all' ? longDistance :
   route.category === 'hiking' ? walking : winter;
  group.push({route, place});
 }
 return [
  {title:'Места', items:localPlaces},
  {title:'Пешие маршруты', items:walking},
  {title:'Трассы и лыжные маршруты', items:winter},
  {title:'Длинные тропы', items:longDistance},
  {title:'За пределами Белорецкого района', items:outside}
 ].filter(group => group.items.length);
}
