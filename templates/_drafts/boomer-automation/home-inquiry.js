/* Unlisted review only. Never transmit contact details from this draft. */
(()=>{'use strict';
 const form=document.getElementById('home-contact-form');if(!form)return;
 const review=document.getElementById('home-inquiry-review'),text=document.getElementById('home-inquiry-text'),status=document.getElementById('home-form-status'),submit=form.querySelector('[type=submit]');
 form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;const fd=new FormData(form);
  text.value=['Boomer Automation project inquiry',...['name','email','service','message','consent'].map(k=>k.charAt(0).toUpperCase()+k.slice(1)+': '+String(fd.get(k)||'').trim())].join('\n');
  form.hidden=true;review.hidden=false;review.querySelector('h3').focus();status.textContent='';
 });
 document.getElementById('home-edit').addEventListener('click',()=>{review.hidden=true;form.hidden=false;submit.focus()});
 document.getElementById('home-copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(text.value);status.textContent='Inquiry copied. Nothing was sent.'}catch{text.focus();text.select();status.textContent='Select and copy the inquiry manually.'}});
 submit.disabled=false;
})();
