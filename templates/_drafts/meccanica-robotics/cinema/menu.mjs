const dialog=document.getElementById('mechanical-menu'),button=document.getElementById('menu-toggle'),close=document.getElementById('menu-close');
if(dialog&&button&&typeof dialog.showModal==='function'){
 button.hidden=false;
 function shut(){if(dialog.open)dialog.close();}
 button.addEventListener('click',()=>{if(dialog.open)return;dialog.showModal();button.setAttribute('aria-expanded','true');document.documentElement.classList.add('menu-open');close.focus();});
 close.addEventListener('click',shut);dialog.addEventListener('click',e=>{if(e.target===dialog)shut();});
 dialog.addEventListener('close',()=>{button.setAttribute('aria-expanded','false');document.documentElement.classList.remove('menu-open');button.focus({preventScroll:true});});
 dialog.querySelectorAll('a').forEach(a=>a.addEventListener('click',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey)shut();}));
}
