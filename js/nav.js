(function(){
  var dd=document.querySelector('.mainnav .dd'),btn=dd&&dd.querySelector('.dd-btn');
  var mb=document.querySelector('.menu-btn'),mn=document.getElementById('mnav');
  function setDD(o){if(!dd)return;dd.classList.toggle('open',o);btn.setAttribute('aria-expanded',o?'true':'false');}
  function closeM(){if(!mn)return;mn.hidden=true;mb.setAttribute('aria-expanded','false');mb.textContent='Меню';document.documentElement.classList.remove('mnav-open');}
  if(btn){btn.addEventListener('click',function(e){e.stopPropagation();setDD(!dd.classList.contains('open'));});
    document.addEventListener('click',function(e){if(!dd.contains(e.target))setDD(false);});}
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){setDD(false);closeM();}});
  if(mb&&mn){mb.addEventListener('click',function(){var open=mn.hidden;mn.hidden=!open;mb.setAttribute('aria-expanded',open?'true':'false');mb.textContent=open?'Закрыть':'Меню';document.documentElement.classList.toggle('mnav-open',open);});
    mn.addEventListener('click',function(e){if(e.target.closest('a'))closeM();});}
})();
