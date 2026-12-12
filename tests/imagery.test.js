import test from 'node:test';
import assert from 'node:assert/strict';
import {MapImagery,imageryConfig,imagerySource,readImageryConfig,validBasemap} from '../src/imagery.js';
const config={schemaVersion:1,provider:'maptiler',enabled:true,publicKey:'LOCAL_TEST_ONLY'};
const photo={sourceId:'vb-satellite',tile:{state:'loaded'}};
function fixture(variant='region',configured=config){
 const layers=[{id:'snow',type:'background'},{id:'region-forest',type:'fill'},{id:'forest-soft',type:'raster',layout:{visibility:'none'}},{id:'trail-area',type:'fill'},{id:'direction-line',type:'line'},{id:'vb-ylines',type:'line'},{id:'town-name',type:'symbol'},{id:'models',type:'custom'}],sources={},handlers=new Map();
 if(variant==='ordinary')layers.splice(5,0,{id:'vb-ylines-casing',type:'line',source:'vb-ylines',paint:{'line-color':'#fff'}});
 const map={on(k,f){if(!handlers.has(k))handlers.set(k,new Set());handlers.get(k).add(f);},off(k,f){handlers.get(k)?.delete(f);},isStyleLoaded:()=>true,getStyle:()=>({layers}),getSource:k=>sources[k],getLayer:k=>layers.find(l=>l.id===k),addSource(k,s){sources[k]=s;},removeSource(k){delete sources[k];},removeLayer(k){layers.splice(layers.findIndex(l=>l.id===k),1);},addLayer(l,before){const i=layers.findIndex(x=>x.id===before);layers.splice(i<0?layers.length:i,0,l);},getLayoutProperty(k,p){return this.getLayer(k)?.layout?.[p];},setLayoutProperty(k,p,v){const l=this.getLayer(k);l.layout||={};l.layout[p]=v;},emit(k,e){for(const f of handlers.get(k)||[])f(e);}};
 const changes=[],statuses=[],controller=new MapImagery(map,{variant,config:configured,onChange:v=>changes.push(v),onStatus:v=>statuses.push(v)});return {map,controller,layers,sources,handlers,changes,statuses};
}
test('imagery requires an explicitly enabled owner key and accepts only known modes',async()=>{assert.equal(imageryConfig({...config,enabled:false}),null);assert.equal(imageryConfig({...config,publicKey:''}),null);assert.equal(imageryConfig({...config,provider:'other'}),null);assert.equal(validBasemap('other'),false);assert.equal(await readImageryConfig(),null);const f=fixture('region',null);assert.equal(await f.controller.ready,false);await assert.rejects(f.controller.set('satellite'),/NOT_CONFIGURED/);assert.deepEqual(f.sources,{});await assert.rejects(f.controller.set('other'),/INVALID_BASEMAP/);});
test('satellite is lazy, preserves route overlays and restores original ground visibility',async()=>{const f=fixture();await f.controller.ready;assert.deepEqual(f.sources,{});await f.controller.set('satellite');assert.deepEqual(f.sources['vb-satellite'],imagerySource(config));assert.ok(f.layers.findIndex(l=>l.id==='vb-satellite')<f.layers.findIndex(l=>l.id==='trail-area'));assert.equal(f.map.getLayoutProperty('region-forest','visibility'),undefined);f.map.emit('sourcedata',{sourceId:'vb-satellite',sourceDataType:'content'});assert.equal(f.statuses.at(-1),'loading');assert.equal(f.map.getLayoutProperty('region-forest','visibility'),undefined);f.map.emit('sourcedata',photo);assert.equal(f.map.getLayoutProperty('region-forest','visibility'),'none');for(const id of ['trail-area','direction-line','town-name','models'])assert.equal(f.map.getLayoutProperty(id,'visibility'),undefined);await f.controller.set('scheme');assert.equal(f.map.getLayoutProperty('region-forest','visibility'),'visible');assert.equal(f.map.getLayoutProperty('forest-soft','visibility'),'none');assert.equal(f.map.getLayoutProperty('vb-satellite','visibility'),'none');assert.deepEqual(f.changes,['satellite','scheme']);f.controller.dispose();for(const set of f.handlers.values())assert.equal(set.size,0);});
test('ordinary imagery leaves route lines, names and custom models above the photograph',async()=>{const f=fixture('ordinary');await f.controller.set('satellite');f.map.emit('sourcedata',photo);assert.equal(f.map.getLayoutProperty('vb-ylines','visibility'),undefined);assert.equal(f.map.getLayoutProperty('town-name','visibility'),undefined);assert.equal(f.map.getLayoutProperty('models','visibility'),undefined);assert.equal(f.map.getLayoutProperty('region-forest','visibility'),'none');});
test('ordinary satellite outlines only the selected route and restores the scheme',async()=>{
 const f=fixture('ordinary'),id='vb-satellite-route-outline';
 await f.controller.set('satellite');assert.equal(f.map.getLayer(id),undefined);
 f.map.emit('sourcedata',photo);
 const outline=f.map.getLayer(id);
 assert.deepEqual(outline.filter,['==',['get','selected'],true]);
 assert.ok(f.layers.indexOf(outline)<f.layers.findIndex(layer=>layer.id==='vb-ylines-casing'));
 f.map.emit('idle');assert.equal(f.map.getLayoutProperty(id,'visibility'),'visible');
 await f.controller.set('scheme');assert.equal(f.map.getLayoutProperty(id,'visibility'),'none');
});
test('a provider failure restores the scheme; unrelated or stale failures do not change it',async()=>{const f=fixture();await f.controller.set('satellite');f.map.emit('error',{sourceId:'other'});assert.equal(f.controller.mode,'satellite');f.map.emit('sourcedata',photo);f.map.emit('error',{sourceId:'vb-satellite'});assert.equal(f.controller.mode,'scheme');assert.equal(f.map.getLayoutProperty('region-forest','visibility'),'visible');assert.equal(f.statuses.at(-1),'error');const n=f.changes.length;f.map.emit('error',{sourceId:'vb-satellite'});assert.equal(f.changes.length,n);});
test('a transient tile error keeps the photo, and retry after an authorization failure reloads the source',async()=>{
 const f=fixture();await f.controller.set('satellite');f.map.emit('sourcedata',photo);
 const first=f.sources['vb-satellite'];
 f.map.emit('error',{...photo,error:{status:503}});
 assert.equal(f.controller.mode,'satellite');
 f.map.emit('error',{...photo,error:{status:403}});
 assert.equal(f.controller.mode,'scheme');
 await f.controller.set('satellite');
 assert.notEqual(f.sources['vb-satellite'],first);
 assert.equal(f.statuses.at(-1),'loading');
 f.map.emit('sourcedata',photo);
 assert.equal(f.statuses.at(-1),'ready');
 f.controller.dispose();
});
test('idle synchronization does not schedule redundant style updates',async()=>{const f=fixture();let writes=0;const original=f.map.setLayoutProperty;f.map.setLayoutProperty=function(...args){writes++;return original.apply(this,args);};await f.controller.set('satellite');f.map.emit('sourcedata',photo);const before=writes;for(let i=0;i<10;i++)f.map.emit('idle');assert.equal(writes,before);});
test('bridge and URL accept the two basemaps without changing route identity',async()=>{const {validateCommand,readURLState}=await import('../src/region/integration.js');const command={type:'vb3d.command',version:1,id:'imagery-test',command:'setBasemap',payload:{basemap:'satellite'}};assert.ok(validateCommand(command));assert.equal(validateCommand({...command,payload:{basemap:'other'}}),null);assert.equal(validateCommand({...command,payload:{basemap:'satellite',url:'https://example.org'}}),null);const state=readURLState('?routeId=rassypnaya-shushpa&basemap=satellite');assert.equal(state.route,'rassypnaya-shushpa');assert.equal(state.basemap,'satellite');assert.equal(readURLState('?basemap=other').basemap,undefined);});
