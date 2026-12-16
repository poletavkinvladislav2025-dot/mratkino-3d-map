export const resortSlopes=[
 ['south','Южный склон'],
 ['north','Северный склон'],
 ['overview','Весь курорт']
];

const shortDirectionNames={
 'malinovaya-first':'Первая из Белорецка',
 'malinovaya-third':'Третья из Отнурка',
 'malinovaya-three-through':'Три вершины насквозь',
 'malinovaya-three-return':'Три вершины с возвратом'
};

export function directionChoiceLabel(route){
 const label=shortDirectionNames[route.id]||route.title;
 return route.hasGeometry?label:label+' · только точки';
}
