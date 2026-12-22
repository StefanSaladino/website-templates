(()=>{'use strict';
const root=document.querySelector('.journey-experience'),stations=[...root.querySelectorAll('[data-journey-step]')],panels=[...root.querySelectorAll('[data-journey-panel]')],prev=root.querySelector('#journey-prev'),next=root.querySelector('#journey-next'),status=root.querySelector('#journey-status');
let step=0;
function render(announce=false){
 root.dataset.stage=String(step);
 stations.forEach((b,i)=>{b.setAttribute('aria-current',i===step?'step':'false');b.toggleAttribute('data-visited',i<step)});
 panels.forEach((p,i)=>p.hidden=i!==step);
 prev.disabled=step===0;next.textContent=step===panels.length-1?'Replay journey':'Continue journey';
 if(announce)status.textContent='Stage '+(step+1)+' of '+panels.length+': '+panels[step].querySelector('h3').textContent;
}
function select(i){step=i;render(true)}
stations.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
prev.addEventListener('click',()=>select(Math.max(0,step-1)));
next.addEventListener('click',()=>select((step+1)%panels.length));
function hashStage(){const i=panels.findIndex(p=>'#'+p.id===location.hash);if(i>=0){step=i;render()}}
root.querySelector('.journey-stations').hidden=false;root.querySelector('.journey-controls').hidden=false;render();hashStage();addEventListener('hashchange',hashStage);
})();
