'use strict';
// Opening the menu never rebuilds the game. The native dialog keeps the board inert.
const Menu=(()=>{
 const by=id=>document.getElementById(id);
 const drawer=by('drawer'),opener=by('opener'),title=by('panel-title');
 const pages=Array.from(drawer.querySelectorAll('[data-page]'));
 const back=by('panel-back'),leave=by('leave'),notes=by('explain');
 // Opening a source document must not navigate away from the current game.
 for(const link of drawer.querySelectorAll('a[href]:not([href^="#"])')){
  link.target='_blank';
  link.rel='noopener';
 }
 function open(id='menu'){
  const page=by(id);
  if(!pages.includes(page))return;
  for(const el of pages)el.hidden=el!==page;
  title.textContent=page.dataset.page;
  back.hidden=id==='menu';
  drawer.classList.toggle('wide',page.hasAttribute('data-wide'));
  if(!drawer.open){
   drawer.showModal();
   opener.setAttribute('aria-expanded','true');
  }
  drawer.scrollTop=0;
  (back.hidden?leave:back).focus({preventScroll:true});
 }
 function close(){
  if(drawer.open)drawer.close();
 }
 opener.addEventListener('click',()=>open());
 drawer.addEventListener('close',()=>{
  if(drawer.open)return;
  opener.setAttribute('aria-expanded','false');
  // Restore focus after Escape, including browsers that do not focus a tapped button.
  if(document.activeElement===document.body)opener.focus({preventScroll:true});
 });
 notes.addEventListener('change',()=>document.body.classList.toggle('explained',notes.checked));
 // Ignore a drag from a control to the backdrop.
 let outside=false;
 drawer.addEventListener('pointerdown',e=>{outside=e.target===drawer});
 drawer.addEventListener('click',e=>{
  if(e.target===drawer&&outside){close();return}
  const b=e.target.closest('button');
  if(b?.dataset.pane)open(b.dataset.pane);
  if(b?.hasAttribute('data-exit'))close();
  const a=e.target.closest('a[href^="#"]');
  if(a){
   const dest=by(a.hash.slice(1));
   if(!dest||!drawer.contains(dest))return;
   e.preventDefault();
   if(dest.tagName==='DETAILS')dest.open=true;
   dest.scrollIntoView({block:'start'});
  }
 });
 function dock(scene){
  scene.prepend(opener);
 }
 return {open,close,dock};
})();
