import {createBrief,briefText} from './brief-model.mjs';
const form=document.querySelector('#application-form'),result=document.querySelector('#brief-result'),status=document.querySelector('#brief-status'),preview=document.querySelector('#brief-text');
if(form){form.hidden=false;let prepared='';
 function clear(){prepared='';result.hidden=true;preview.textContent='';status.textContent='';}
 function prepare(){if(!form.reportValidity())return;try{prepared=briefText(createBrief(Object.fromEntries(new FormData(form))));preview.textContent=prepared;result.hidden=false;status.textContent='Brief prepared locally. Nothing has been submitted.';}catch(e){status.textContent=e.message;}}
 form.addEventListener('submit',e=>{e.preventDefault();prepare();});
 document.getElementById('prepare-brief').addEventListener('click',prepare);
 form.addEventListener('input',clear);document.getElementById('clear-brief').addEventListener('click',()=>{for(const e of form.querySelectorAll('input,textarea,select'))e.value='';clear();});
 document.getElementById('download-brief').addEventListener('click',()=>{if(!prepared)return;const url=URL.createObjectURL(new Blob([prepared],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='meccanica-application-brief.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Download requested. Nothing has been submitted.';});
}
