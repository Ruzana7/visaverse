(function(){
  var b=document.createElement('a');
  b.href='#top';b.className='up-btn';b.setAttribute('aria-label','Наверх');
  b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>';
  b.addEventListener('click',function(e){e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});});
  document.body.appendChild(b);
  function t(){b.classList.toggle('show',window.scrollY>600);}
  window.addEventListener('scroll',t,{passive:true});t();
})();
