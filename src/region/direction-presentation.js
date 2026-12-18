import {placeDirectionsUrl} from './card-content.js';

const routeNotes={
 'vishnevaya-lomovka':'Маршрут пересекает Ятву. Состояние перехода зависит от уровня воды. Конец авторского трека и старая отметка вершины различаются.',
 'small-iremel-tyulyuk':'Подъём начинается у КПП природного парка «Иремель». Участок от села Тюлюк до КПП считается отдельно.',
 'sinyak-nikolaevka':'Расчёт от центра Николаевки без заброски. С возвращением по тому же пути около 35,2 км.',
 'kirel-kuzgun':'Начало опубликованного GPX у брода со стороны Кузгун-Ахмерово. Состояние перехода зависит от уровня воды.',
 'atysh-station':'Подход к Атышу со стороны платформы «Водопад». Состояние переправ зависит от уровня воды.',
 'kumardak-iselgan':'Начало опубликованного GPX в районе Иселгана.',
 'kraka-shigaevo':'Расчётный подход от Горной улицы в Шигаево к одной из вершин Краки. Старт и смотровая Большого Крака показаны отдельно.'
};
const sourceTypes={
 source_gpx:'Опубликованный GPX',
 published_author_line:'Опубликованный авторский трек',
 calculated_osm_walking:'Расчёт по пешеходной сети OpenStreetMap',
 mixed_gpx_osm:'GPX с расчётным участком по OpenStreetMap',
 schematic_control_points:'Схема по контрольным точкам'
};
/** Keep source distances intact; describe the displayed ascent separately. */
export function directionPresentation(route) {
  const ascent = route.tripType === 'out_and_back' && route.id !== 'malinovaya-three-return';
  const partial = route.buildStatus === 'partial';
  const start = route.points.find(point=>['start','start-finish'].includes(point.role));
  const title=route.id==='small-iremel-tyulyuk'?'Малый Иремель от КПП Тюлюк':route.title;
  return {
    ...route,
    title,
    description:routeNotes[route.id]||route.description,
    startName:start?.name,
    startUrl:start&&route.hasGeometry?placeDirectionsUrl(start.coordinates,'pd'):undefined,
    geometrySourceLabel:sourceTypes[route.geometrySource]||route.geometrySourceLabel,
    coverageNote: route.geometrySource === 'schematic_control_points' ? 'На карте показана схема по контрольным точкам.' :
      partial ? 'Показан участок маршрута.' : !route.hasGeometry ? 'На карте отмечены точки маршрута.' : '',
    displayDistanceM: ascent ? route.lineDistanceM : route.distanceM,
    displayDistanceLabel: !ascent ? route.distanceLabel :
      route.id === 'bolshoy-shatak-avzyan' ? 'До конца GPX, в одну сторону' :
      route.geometrySource === 'schematic_control_points' ? 'По прямой между точками, в одну сторону' :
      partial ? 'Показанный участок, в одну сторону' : 'В одну сторону',
    returnLabel: ascent ? 'Возвращение тем же путём.' : null,
  };
}
