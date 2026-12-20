/* Zo Hotel – shared header/footer behaviour (not used on index.html, whose home.js does the same) */
(function(){
  const $=(s,r=document)=>r.querySelector(s);
  const bar=$('#topbar'); if(bar){const f=()=>bar.classList.toggle('solid',scrollY>40);addEventListener('scroll',f,{passive:true});f()}
  const b=$('#burger'),n=$('#barNav');
  if(b&&n){b.onclick=()=>{const o=n.classList.toggle('open');b.setAttribute('aria-expanded',o)};n.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{n.classList.remove('open');b.setAttribute('aria-expanded',false)}))}
  const news=$('#news'); if(news)news.addEventListener('submit',e=>{e.preventDefault();e.target.reset();let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';document.body.appendChild(t)}t.textContent='Thank you. You are subscribed.';t.style.display='block';setTimeout(()=>t.style.display='none',2600)});
  const y=$('#year'); if(y)y.textContent=new Date().getFullYear();
})();
(function(){const f=document.getElementById('codeForm');if(!f)return;const i=document.getElementById('codeIn');
f.querySelectorAll('[data-fill]').forEach(b=>b.onclick=()=>{i.value=b.dataset.fill});
f.onsubmit=e=>{e.preventDefault();const c=i.value.trim().toUpperCase();location.href='reserve.html'+(c?'?promo='+encodeURIComponent(c):'')}})();
