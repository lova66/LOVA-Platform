(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.LOVA_UNITS=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const D=(L=0,M=0,T=0,I=0,Th=0,N=0,J=0)=>Object.freeze([L,M,T,I,Th,N,J]);
const units={
'1':{d:D(),s:1,o:0},m:{d:D(1),s:1,o:0},mm:{d:D(1),s:1e-3,o:0},cm:{d:D(1),s:1e-2,o:0},km:{d:D(1),s:1e3,o:0},in:{d:D(1),s:.0254,o:0},ft:{d:D(1),s:.3048,o:0},
kg:{d:D(0,1),s:1,o:0},g:{d:D(0,1),s:1e-3,o:0},t:{d:D(0,1),s:1e3,o:0},s:{d:D(0,0,1),s:1,o:0},min:{d:D(0,0,1),s:60,o:0},h:{d:D(0,0,1),s:3600,o:0},
A:{d:D(0,0,0,1),s:1,o:0},mA:{d:D(0,0,0,1),s:1e-3,o:0},K:{d:D(0,0,0,0,1),s:1,o:0},'degC':{d:D(0,0,0,0,1),s:1,o:273.15},mol:{d:D(0,0,0,0,0,1),s:1,o:0},cd:{d:D(0,0,0,0,0,0,1),s:1,o:0},
N:{d:D(1,1,-2),s:1,o:0},kN:{d:D(1,1,-2),s:1e3,o:0},Pa:{d:D(-1,1,-2),s:1,o:0},kPa:{d:D(-1,1,-2),s:1e3,o:0},MPa:{d:D(-1,1,-2),s:1e6,o:0},GPa:{d:D(-1,1,-2),s:1e9,o:0},J:{d:D(2,1,-2),s:1,o:0},kJ:{d:D(2,1,-2),s:1e3,o:0},W:{d:D(2,1,-3),s:1,o:0},kW:{d:D(2,1,-3),s:1e3,o:0},Hz:{d:D(0,0,-1),s:1,o:0},C:{d:D(0,0,1,1),s:1,o:0},V:{d:D(2,1,-3,-1),s:1,o:0},ohm:{d:D(2,1,-3,-2),s:1,o:0}
};
const get=u=>{if(!units[u])throw new Error('Unsupported unit: '+u);return units[u];};
const same=(a,b)=>a.every((v,i)=>v===b[i]);
function convert(value,from,to){value=Number(value);if(!Number.isFinite(value))throw new TypeError('Value must be finite');const a=get(from),b=get(to);if(!same(a.d,b.d))throw new TypeError('Incompatible dimensions: '+from+' and '+to);return(value*a.s+a.o-b.o)/b.s;}
function quantity(value,unit){value=Number(value);if(!Number.isFinite(value))throw new TypeError('Quantity must be finite');get(unit);return Object.freeze({value,unit,dimension:get(unit).d.slice()});}
function add(a,b){if(!same(get(a.unit).d,get(b.unit).d))throw new TypeError('Cannot add unlike dimensions');return quantity(a.value+convert(b.value,b.unit,a.unit),a.unit);}
function subtract(a,b){if(!same(get(a.unit).d,get(b.unit).d))throw new TypeError('Cannot subtract unlike dimensions');return quantity(a.value-convert(b.value,b.unit,a.unit),a.unit);}
function multiply(a,b){const da=get(a.unit).d,db=get(b.unit).d;const dim=da.map((v,i)=>v+db[i]);return{value:a.value*b.value,dimension:dim};}
function divide(a,b){if(b.value===0)throw new RangeError('Division by zero');const da=get(a.unit).d,db=get(b.unit).d;return{value:a.value/b.value,dimension:da.map((v,i)=>v-db[i])};}
function describe(unit){const u=get(unit);return{symbol:unit,dimension:u.d.slice(),scaleToSI:u.s,offsetToSI:u.o};}
return Object.freeze({version:'1.0.0',standardReferences:['BIPM SI Brochure 9th edition v4.01 (2026)','ISO 80000-1:2022'],units:Object.keys(units),convert,quantity,add,subtract,multiply,divide,describe});});