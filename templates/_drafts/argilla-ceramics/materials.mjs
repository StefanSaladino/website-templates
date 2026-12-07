import {validate} from './geometry/profile.mjs';
export const GLAZES=Object.freeze({
 clay:Object.freeze({name:'Natural clay',finish:'Unglazed',rgb:Object.freeze([.64,.35,.23]),hex:'#a35b3d',gloss:.08,texture:1}),
 chalk:Object.freeze({name:'Chalk',finish:'Satin',rgb:Object.freeze([.87,.84,.76]),hex:'#ded6c2',gloss:.30,texture:.35}),
 olive:Object.freeze({name:'Olive',finish:'Gloss',rgb:Object.freeze([.31,.43,.30]),hex:'#4f6e4d',gloss:.78,texture:.25}),
 ink:Object.freeze({name:'Ink',finish:'Matte',rgb:Object.freeze([.19,.20,.19]),hex:'#303330',gloss:.13,texture:.45})
});
export function validGlaze(id){return typeof id==='string'&&Object.hasOwn(GLAZES,id)?id:'clay';}
export function makeBrief(profile,glaze,purpose='',notes=''){const id=validGlaze(glaze);return {version:1,studio:'ARGILLA',status:'local-design-preview',vessel:{profileVersion:1,radii:validate(profile),units:'normalized-model-units'},finish:{id,name:GLAZES[id].name,surface:GLAZES[id].finish},purpose:String(purpose).slice(0,120),notes:String(notes).slice(0,1000),disclaimer:'Illustrative design, not a manufacturing specification or confirmed commission. Physical dimensions, feasibility and glaze samples require ceramicist review. Nothing has been submitted.'};}
export function briefText(b){return ['ARGILLA — Commission design brief','Design preview only', 'Finish: '+b.finish.name+' / '+b.finish.surface,'Vessel profile (normalized units; foot to rim): '+b.vessel.radii.map(x=>String(x)).join(', '),'Intended use: '+(b.purpose||'Not specified'),'Notes: '+(b.notes||'None'),b.disclaimer].join('\n\n');}
