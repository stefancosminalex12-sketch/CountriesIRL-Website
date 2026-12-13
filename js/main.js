(() => {
 const slides=[...document.querySelectorAll('.slide')],dots=[...document.querySelectorAll('.dot')],count=document.querySelector('#current'),menu=document.querySelector('.menu'),nav=document.querySelector('#nav'),carousel=document.querySelector('.carousel');
 let active=0,timer;
 function show(i){active=(i+slides.length)%slides.length;slides.forEach((s,n)=>{s.hidden=n!==active;dots[n].classList.toggle('active',n===active);dots[n].setAttribute('aria-pressed',String(n===active))});count.textContent=String(active+1).padStart(2,'0')}
 function stop(){clearInterval(timer)} function start(){stop();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(()=>show(active+1),6500)}
 document.querySelector('.prev').onclick=()=>{show(active-1);start()};document.querySelector('.next').onclick=()=>{show(active+1);start()};dots.forEach((d,i)=>d.onclick=()=>{show(i);start()});
 carousel.onmouseenter=stop;carousel.onmouseleave=start;carousel.onfocusin=stop;carousel.onfocusout=start;document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
 menu.onclick=()=>{let open=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!open));nav.classList.toggle('open',!open)};
 nav.querySelectorAll('a').forEach(a=>a.onclick=()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false')});
 document.querySelector('#year').textContent=new Date().getFullYear();start();
})();
