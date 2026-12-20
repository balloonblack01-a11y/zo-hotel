/* Zo Hotel – home page */
(function(){
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const iso=d=>{const z=new Date(d.getTime()-d.getTimezoneOffset()*6e4);return z.toISOString().slice(0,10)};
  const today=new Date(), inEl=$('#hIn'), outEl=$('#hOut');
  const add=(d,n)=>new Date(d.getTime()+n*864e5);
  inEl.min=iso(today); inEl.value=iso(today); outEl.min=iso(add(today,1)); outEl.value=iso(add(today,2));
  inEl.addEventListener('change',()=>{const n=iso(add(new Date(inEl.value+'T00:00:00'),1));outEl.min=n;if(outEl.value<=inEl.value)outEl.value=n});

  $('#book').addEventListener('submit',e=>{
    e.preventDefault();
    const p=new URLSearchParams({checkin:inEl.value,checkout:outEl.value,guests:$('#hGuests').value});
    const code=$('#hPromo').value.trim().toUpperCase(); if(code)p.set('promo',code);
    location.href='reserve.html?'+p.toString();
  });
  $('#bookTop').addEventListener('click',e=>{e.preventDefault();$('#book').scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>$('#hIn').focus({preventScroll:true}),500)});

  // header turns solid after the hero starts to scroll
  const bar=$('#topbar'); const onScroll=()=>bar.classList.toggle('solid',scrollY>40); addEventListener('scroll',onScroll,{passive:true}); onScroll();
  // clicking the logo on the home page scrolls to top
  $('#logo').addEventListener('click',e=>{e.preventDefault();scrollTo({top:0,behavior:'smooth'})});
  // mobile menu
  const burger=$('#burger'),nav=$('#barNav');
  burger.onclick=()=>{const o=nav.classList.toggle('open');burger.setAttribute('aria-expanded',o)};
  $$('#barNav a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');burger.setAttribute('aria-expanded',false)}));

  // hero slideshow 
  const slides=$$('.hs'), dots=$$('#heroDots i'); let i=0;
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(()=>{
    slides[i].classList.remove('on');dots[i].classList.remove('on');
    i=(i+1)%slides.length;slides[i].classList.add('on');dots[i].classList.add('on');
  },6500);

  $('#news').addEventListener('submit',e=>{e.preventDefault();e.target.reset();const t=$('#toast');t.textContent='Thank you. You are subscribed.';t.style.display='block';setTimeout(()=>t.style.display='none',2600)});
  $('#year').textContent=new Date().getFullYear();
})();
