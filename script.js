/* Zo Hotel – shared logic (booking + cancellation). Data is stored in localStorage (demo only). */
const IMG = id => `img/${id}.jpg`;
const HOTELS = [
  {id:'h1',name:'Zo Beach Resort Goa',city:'Goa',area:'Calangute',img:IMG('photo-1520250497591-112f2f40a3f4'),rating:4.8,from:8900}
];
const ROOMS = [
  {type:'Classic Room',mult:1,desc:'Queen bed · 28 m² · City view'},
  {type:'Deluxe Room',mult:1.35,desc:'King bed · 36 m² · Breakfast included'},
  {type:'Executive Suite',mult:2,desc:'Suite · 58 m² · Lounge access'}
];
const OFFERS = {EARLY20:{pct:20,label:'Early Bird – 20% off',minDays:30},STAY3:{pct:15,label:'Stay 3+ nights – 15% off',minNights:3}};
const TAX = 0.12;
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>[...r.querySelectorAll(s)];
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const store = {get:()=>JSON.parse(localStorage.getItem('zo_bookings')||'[]'),set:v=>localStorage.setItem('zo_bookings',JSON.stringify(v))};
const day = s => { const d=new Date(s+'T00:00:00'); return d; };
const iso = d => d.toISOString().slice(0,10);
const nightsBetween = (a,b) => Math.round((day(b)-day(a))/864e5);
const fmt = s => day(s).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
function toast(m){let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';document.body.appendChild(t)}t.textContent=m;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',2600)}

/* Cancellation policy: hours before check-in 15:00 */
function hoursToCheckin(b){return (day(b.checkin).getTime()+15*36e5 - Date.now())/36e5}
function refundFor(b){
  const h = hoursToCheckin(b);
  if(h>=48) return {pct:100,cls:'full',text:'Free cancellation – full refund'};
  if(h>=24) return {pct:50,cls:'half',text:'Partial refund – 50% of the booking'};
  const first = b.total/b.nights; // first night charged
  const pct = Math.max(0,Math.round((1-first/b.total)*100));
  return {pct,cls:'none',text:'Within 24 hours – first night is charged'};
}

/* nav */
document.addEventListener('DOMContentLoaded',()=>{
  const mb=$('.menu-btn'); if(mb) mb.onclick=()=>$('nav.main').classList.toggle('open');
  // On the home page, clicking the ZO HOTEL logo scrolls back to the top; elsewhere it goes to index.html
  $$('a.logo').forEach(a=>a.addEventListener('click',e=>{
    if(document.body.dataset.page==='home'){e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});history.replaceState(null,'','index.html')}
  }));
  const y=$('#year'); if(y) y.textContent=new Date().getFullYear();
  if($('#searchForm')) initSearch();
  if($('#hotelList')) initReserve();
  $$('[data-offer]').forEach(b=>b.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(b.dataset.offer);toast('Code '+b.dataset.offer+' copied – use it at checkout')});
  if($('#lookupForm')) initCancel();
});

/* ---------- HOME / BOOKING ---------- */
let current = {hotel:null,room:null,price:0};
const QS=new URLSearchParams(location.search);
function initSearch(){
  const today=iso(new Date()), tom=iso(new Date(Date.now()+864e5));
  const ci=$('#checkin'),co=$('#checkout'),form=$('#searchForm');
  ci.min=today; ci.value=QS.get('checkin')||today; co.min=tom; co.value=QS.get('checkout')||iso(new Date(Date.now()+2*864e5));
  ci.onchange=()=>{const n=iso(new Date(day(ci.value).getTime()+864e5));co.min=n;if(co.value<=ci.value)co.value=n};
  if(QS.get('guests'))$('#guests').value=QS.get('guests');
  form.onsubmit=e=>{e.preventDefault();
    const m=$('.search-msg');
    if(co.value<=ci.value){m.textContent='Check-out must be after check-in.';return}
    m.textContent='';
    if(form.dataset.redirect){ // home page: go to the Find & Reserve page with the chosen search
      const q=new URLSearchParams({checkin:ci.value,checkout:co.value,guests:$('#guests').value});
      location.href=form.dataset.redirect+'?'+q;return}
    renderHotels(); $('#hotels').scrollIntoView({behavior:'smooth'})};
}
let PROMO='';
function initReserve(){
  renderHotels();
  PROMO=(QS.get('promo')||'').toUpperCase();
  if(PROMO){const b=$('#promoBanner');b.style.display='block';b.innerHTML='🏷️ Promo code <b>'+PROMO+'</b> will be applied when you select a room.'}
  $$('.modal .x,[data-close]').forEach(x=>x.onclick=closeModal);
  $('.modal').addEventListener('click',e=>{if(e.target.classList.contains('modal'))closeModal()});
  $('#bookForm').onsubmit=confirmBooking;
  $('#promo').oninput=updateSummary;
}
function hotelCard(h,nights){return `
   <article class="card"><div class="img" style="background-image:url('${h.img}')"></div>
    <div class="body">
     <h3>${h.name}</h3><div class="meta">${h.area}, ${h.city} · ★ ${h.rating}</div>
     <div class="foot"><div class="price">${inr(h.from)}<small> / night</small></div>
     <button class="btn small" onclick="openBooking('${h.id}')">Select Room</button></div>
     <div class="note">${nights} night${nights>1?'s':''} from ${inr(h.from*nights)} + taxes</div></div></article>`}
/* Shows the one Zo hotel. */
function renderHotels(){
  const nights=Math.max(1,nightsBetween($('#checkin').value,$('#checkout').value));
  $('#hotelList').innerHTML=HOTELS.map(h=>hotelCard(h,nights)).join('');
}
function openBooking(id){
  current.hotel=HOTELS.find(h=>h.id===id);
  $('#mHotel').textContent=current.hotel.name+' · '+current.hotel.area+', '+current.hotel.city;
  $('#roomType').innerHTML=ROOMS.map((r,i)=>`<option value="${i}">${r.type} – ${inr(current.hotel.from*r.mult)}/night</option>`).join('');
  $('#roomType').onchange=updateSummary;
  $('#bookStep').style.display='block';$('#doneStep').style.display='none';
  $('#promo').value=PROMO;updateSummary();$('#bookModal').classList.add('open');
}
function closeModal(){$('#bookModal').classList.remove('open')}
function calc(){
  const ci=$('#checkin').value,co=$('#checkout').value,n=Math.max(1,nightsBetween(ci,co));
  const room=ROOMS[+$('#roomType').value], rate=current.hotel.from*room.mult;
  const sub=rate*n; const code=$('#promo').value.trim().toUpperCase(); let disc=0,msg='';
  const o=OFFERS[code];
  if(o){ if(o.minNights&&n<o.minNights)msg=`Needs ${o.minNights}+ nights`; else if(o.minDays&&nightsBetween(iso(new Date()),ci)<o.minDays)msg=`Book ${o.minDays}+ days ahead`; else {disc=sub*o.pct/100;msg=o.label+' applied'}}
  else if(code)msg='Invalid code';
  const tax=(sub-disc)*TAX;
  return {ci,co,n,room,rate,sub,disc,tax,total:sub-disc+tax,msg,code:disc?code:''};
}
function updateSummary(){
  const c=calc();
  $('#summary').innerHTML=`<div><span>${fmt(c.ci)} → ${fmt(c.co)}</span><span>${c.n} night${c.n>1?'s':''}</span></div>
   <div><span>${c.room.type} × ${c.n}</span><span>${inr(c.sub)}</span></div>
   ${c.disc?`<div style="color:var(--ok)"><span>Offer discount</span><span>−${inr(c.disc)}</span></div>`:''}
   <div><span>Taxes (12%)</span><span>${inr(c.tax)}</span></div>
   <div class="total"><span>Total</span><span>${inr(c.total)}</span></div>`;
  $('#promoMsg').textContent=c.msg;$('#promoMsg').style.color=c.disc?'var(--ok)':'var(--bad)';
}
function confirmBooking(e){
  e.preventDefault();
  const c=calc(), ref='ZO'+Math.random().toString(36).slice(2,8).toUpperCase();
  const b={ref,status:'Confirmed',hotel:current.hotel.name,city:current.hotel.city,room:c.room.type,
    guest:$('#gName').value.trim(),email:$('#gEmail').value.trim().toLowerCase(),phone:$('#gPhone').value.trim(),
    guests:$('#guests').value,checkin:c.ci,checkout:c.co,nights:c.n,total:Math.round(c.total),promo:c.code,created:new Date().toISOString()};
  const all=store.get();all.push(b);store.set(all);
  $('#bookStep').style.display='none';$('#doneStep').style.display='block';
  $('#doneRef').textContent=ref;
  $('#doneText').textContent=`Thank you, ${b.guest}. Confirmation sent to ${b.email}. Total ${inr(b.total)}.`;
  $('#bookForm').reset();renderHotels();
}

/* ---------- CANCEL PAGE ---------- */
let found=null;
function initCancel(){
  renderMyBookings();
  $('#lookupForm').onsubmit=e=>{e.preventDefault();
    const ref=$('#cRef').value.trim().toUpperCase(), em=$('#cEmail').value.trim().toLowerCase();
    const b=store.get().find(x=>x.ref===ref&&x.email===em);
    if(!b){found=null;$('#result').innerHTML='<p class="empty" style="color:var(--bad)">We could not find a booking with those details. Please check your reference and email.</p>';return}
    showBooking(b)};
  const q=new URLSearchParams(location.search).get('ref'); if(q){$('#cRef').value=q}
}
function showBooking(b){
  found=b; const r=refundFor(b), amt=b.total*r.pct/100;
  const cancelled=b.status==='Cancelled';
  const rows=[['Reference',b.ref],['Hotel',b.hotel+', '+b.city],['Room',b.room],['Guest',b.guest],['Dates',fmt(b.checkin)+' → '+fmt(b.checkout)+' ('+b.nights+' nights)'],['Total paid',inr(b.total)],['Status',b.status]];
  $('#result').innerHTML=`<h2 style="margin-top:20px">Your booking</h2>`+rows.map(([k,v])=>`<div class="booking-row"><span>${k}</span><b>${v}</b></div>`).join('')+
   (cancelled?`<div class="refund-box none"><b>This booking is already cancelled.</b><div class="note">Refund of ${inr(b.refund||0)} is processed in 5–7 working days.</div></div>`:
   hoursToCheckin(b)<=-12?`<div class="refund-box none"><b>Stay has already started or ended – it can no longer be cancelled online.</b></div>`:
   `<div class="refund-box ${r.cls}"><div>${r.text}</div><div class="amt">Refund: ${inr(amt)}</div><div class="note">${r.pct}% of ${inr(b.total)} · credited to your original payment method in 5–7 working days.</div></div>
    <div id="cancelActions" style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap"><button class="btn danger" onclick="doCancel()">Cancel This Booking</button><a class="btn outline" href="index.html">Keep My Booking</a></div>`);
}
/* ---- Cancellation flow: 1) "Wait! Before you go" retention screen with a reason  2) final confirmation  3) cancelled ---- */
const REASONS = {
  price:  {label:'The price is too high', tip:'Before you cancel, check our <a href="offers.html"><b>special offers</b></a>. Codes like <b>EARLY20</b> and <b>STAY3</b> can save you up to 20%.'},
  hotel:  {label:'I found a better hotel', tip:'Tell our support team what you found. Book direct with Zo Hotel and we\'ll match a lower price.'},
  plans:  {label:'My travel plans changed', tip:'You can move your stay to new dates free of charge up to 48 hours before check-in. Contact our support team.'},
  date:   {label:'I want to change the booking date', tip:'You can change your booking dates instead of cancelling. Contact our support team and there is no change fee.'},
  location:{label:'Hotel location is not convenient', tip:'Our support team can look at other dates or room types that suit you better.'},
  other:  {label:'Other reasons', tip:'Talk to our support team. We will do our best to help before you cancel.'}
};
let chosenReason = '';
function doCancel(){            // step 1: retention screen
  if(!found)return;
  chosenReason = '';
  const h = HOTELS.find(x=>x.name===found.hotel);
  $('#result').innerHTML = `
   <div class="retain">
    <h2>Wait! Before You Go...</h2>
    <p class="sub">We're sorry to hear that you're thinking about cancelling your stay.</p>
    ${h?`<div class="retain-img" style="background-image:url('${h.img}')"><span>${found.hotel}</span></div>`:''}
    <h3>Can we make your stay better?</h3>
    <p class="sub">Tell us why you want to cancel. We may have another option for you!</p>
    <h4>Why do you want to cancel?</h4>
    <div class="reasons" role="radiogroup">${Object.entries(REASONS).map(([k,r])=>`<button type="button" class="reason" role="radio" aria-checked="false" data-k="${k}" onclick="pickReason('${k}')">${r.label}</button>`).join('')}</div>
    <div class="dont-cancel" id="dontCancel"><h4>Don't cancel yet!</h4><p id="dontCancelTip">You can change your booking dates or contact our support team for help.</p></div>
    <div id="retainActions" class="retain-actions">
      <button class="btn big" onclick="showBooking(found)">Keep My Booking</button>
      <button class="btn outline big" onclick="askConfirm()">Continue Cancellation</button>
    </div>
   </div>`;
  $('#result').scrollIntoView({behavior:'smooth',block:'start'});
}
function pickReason(k){
  chosenReason = k;
  $$('.reason').forEach(b=>{const on=b.dataset.k===k;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});
  $('#dontCancelTip').innerHTML = REASONS[k].tip;
}
function askConfirm(){          // step 2: final confirmation (in-page, since native confirm() can be blocked)
  const r=refundFor(found), amt=found.total*r.pct/100;
  $('#retainActions').innerHTML = `<div class="refund-box none" style="margin:0;width:100%"><b>Cancel booking ${found.ref}?</b>
    <p class="note" style="margin:6px 0 12px">${r.text}. You will get ${inr(amt)} back. This cannot be undone.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn danger" onclick="confirmCancel()">Yes, Cancel Booking</button><button class="btn outline" onclick="showBooking(found)">No, Keep It</button></div></div>`;
}
function confirmCancel(){       // step 3: cancel
  if(!found)return;
  const r=refundFor(found), amt=found.total*r.pct/100, all=store.get();
  const b=all.find(x=>x.ref===found.ref); if(!b)return;
  b.status='Cancelled';b.refund=Math.round(amt);b.reason=chosenReason?REASONS[chosenReason].label:'Not given';b.cancelledAt=new Date().toISOString();
  store.set(all);showBooking(b);renderMyBookings();toast('Booking cancelled. Refund '+inr(amt));
}
function renderMyBookings(){
  const all=store.get().slice().reverse(), el=$('#myBookings');
  el.innerHTML=all.length?all.map(b=>`<li onclick="fillLookup('${b.ref}','${b.email}')"><span><b>${b.ref}</b> · ${b.hotel}</span><span>${b.status}</span></li>`).join(''):'<li class="empty" style="cursor:default;background:none">No bookings on this device yet. <a href="index.html#hotels">Book a stay</a></li>';
}
function fillLookup(ref,em){$('#cRef').value=ref;$('#cEmail').value=em;$('#lookupForm').requestSubmit()}
