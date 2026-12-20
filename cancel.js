/* Zo Hotel – cancel page logic. Uses store, refundFor, HOTELS, inr, fmt, hoursToCheckin from script.js */
(function(){
  let found = null, reason = null;
  const modal = $('#exitModal'), body = $('#xBody');

  const ICON = {
    tag:'<path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
    bed:'<path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 00-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/>',
    cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    pin:'<path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    chat:'<path d="M4 5h16v11H9l-5 4V5z"/>',
    plane:'<path d="M2 12l20-8-6 16-4-6-10-2z"/>',
    chev:'<path d="M9 6l6 6-6 6"/>'
  };
  const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;

  const REASONS = {
    price:   {icon:'tag',  label:'The price is too high', sub:'We may be able to lower it', tipTitle:'Let us bring the price down',
              tip:'Check our <a href="offers.html">special offers</a>. Codes like <b>EARLY20</b> and <b>STAY3</b> can save you up to 20%, and booking direct on Zo Hotel gets you the lowest price.'},
    hotel:   {icon:'bed',  label:'I found a better hotel', sub:'Tell us what you found', tipTitle:'We will try to match it',
              tip:'Book direct with Zo Hotel and our support team will look at matching a lower price for the same stay.'},
    plans:   {icon:'plane',label:'My travel plans changed', sub:'Move your stay instead', tipTitle:'Move your stay, free of charge',
              tip:'You can shift your stay to new dates at no cost up to 48 hours before check-in. Contact our support team and we will take care of it.'},
    date:    {icon:'cal',  label:'I want to change the dates', sub:'No change fee', tipTitle:'Change dates instead of cancelling',
              tip:'Contact our support team and we will move your booking to new dates. There is no change fee, subject to availability.'},
    location:{icon:'pin',  label:'The location is not convenient', sub:'Tell us what would help', tipTitle:'Let us help with the trip',
              tip:'Our support team can help with directions, airport transfers and arrival timing at Zo Beach Resort Goa.'},
    other:   {icon:'chat', label:'Something else', sub:'We are happy to listen', tipTitle:'Talk to us first',
              tip:'Our support team will do their best to help before you cancel.'}
  };

  /* ---------- lookup ---------- */
  function renderMine(){
    const all = store.get().filter(b=>b.status!=='Cancelled').reverse(), wrap = $('#mineWrap');
    wrap.hidden = !all.length;
    $('#myBookings').innerHTML = all.map(b=>`<li data-ref="${b.ref}" data-em="${b.email}"><span><b>${b.ref}</b> · ${b.hotel}</span><span>${b.status}</span></li>`).join('');
    $$('#myBookings li').forEach(li=>li.onclick=()=>{$('#cRef').value=li.dataset.ref;$('#cEmail').value=li.dataset.em;$('#findForm').requestSubmit()});
  }
  $('#findForm').addEventListener('submit',e=>{
    e.preventDefault();
    const ref=$('#cRef').value.trim().toUpperCase(), em=$('#cEmail').value.trim().toLowerCase(), err=$('#findError');
    const b = store.get().find(x=>x.ref===ref && (x.email||'').toLowerCase()===em);
    if(!b){err.textContent='We could not find a booking with those details. Please check your reference and email.';err.hidden=false;return}
    err.hidden=true; show(b);
  });
  const q = new URLSearchParams(location.search).get('ref'); if(q) $('#cRef').value = q;

  /* ---------- reservation view ---------- */
  function show(b){
    found = b;
    const h = HOTELS.find(x=>x.name===b.hotel);
    if(h){ $('#stageImg').src = h.img.replace('w=900','w=1800'); }
    const cancelled = b.status==='Cancelled';
    $('#eyebrow').textContent = cancelled ? 'Booking cancelled' : 'Your upcoming stay';
    $('#heroTitle').textContent = cancelled ? 'Your booking has been cancelled.' : `${b.hotel}, ${b.city}.`;
    $('#heroSub').textContent = cancelled ? 'We are sorry to see you go. We would love to welcome you another time.' : 'Everything about your stay, and every option before you decide.';
    $('#reservation').hidden = false;
    $('#resMount').innerHTML = resHTML(b);
    $('#cancelBtn') && ($('#cancelBtn').onclick = openModal);
    $('#reservation').scrollIntoView({behavior:'smooth',block:'start'});
  }
  function resHTML(b){
    const r = refundFor(b), amt = Math.round(b.total*r.pct/100), cancelled = b.status==='Cancelled';
    const sub = b.total/(1+TAX), tax = b.total - sub;
    const started = hoursToCheckin(b) <= -12;
    const tiers = ['full','half','none'];
    const refundBlock = cancelled
      ? `<div class="res-note">Refund of <b>${inr(b.refund||0)}</b> is on its way to your original payment method in 5 to 7 working days.</div>`
      : started
        ? `<div class="res-note">Your stay has already started or ended, so it can no longer be cancelled online.</div>`
        : `<div class="res-refund ${r.cls}"><div><small>${r.text}</small><b>You would get back ${inr(amt)}</b></div><small>${r.pct}% of ${inr(b.total)} · 5 to 7 working days</small></div>
           <div class="res-actions"><a class="btn btn-gold" href="index.html">Keep my booking</a><button class="btn btn-quiet" type="button" id="cancelBtn">Cancel booking</button></div>`;
    return `<div class="res-card">
      <div class="res-head"><div><h2>Your reservation</h2><p class="res-ref">Booking ${b.ref}</p></div>
        <span class="res-status ${cancelled?'is-cancelled':''}">${cancelled?'Cancelled':'Confirmed'}</span></div>
      <div class="res-dates">
        <div class="res-date"><span class="res-label">Check-in</span><strong>${fmt(b.checkin)}</strong><span class="res-sub">From 15:00</span></div>
        <div class="res-nights"><span>${b.nights} night${b.nights>1?'s':''}</span></div>
        <div class="res-date res-date-end"><span class="res-label">Check-out</span><strong>${fmt(b.checkout)}</strong><span class="res-sub">Until 11:00</span></div>
      </div>
      <dl class="res-room">
        <div><dt>Hotel</dt><dd>${b.hotel}</dd><dd class="res-sub">${b.city}</dd></div>
        <div><dt>Room</dt><dd>${b.room}</dd></div>
        <div><dt>Guest</dt><dd>${b.guest}</dd></div>
      </dl>
      <div class="res-panels">
        <section class="res-panel line"><h3>Price breakdown</h3><dl>
          <div><dt>Stay (${b.nights} night${b.nights>1?'s':''})</dt><dd>${inr(sub)}</dd></div>
          <div><dt>Taxes (12%)</dt><dd>${inr(tax)}</dd></div>
          <div class="total"><dt>Total paid</dt><dd>${inr(b.total)}</dd></div></dl></section>
        <section class="res-panel"><h3>Cancellation policy</h3><dl>
          <div><dt>48h+ before check-in</dt><dd>100%</dd></div>
          <div><dt>24 to 48h before</dt><dd>50%</dd></div>
          <div><dt>Under 24h</dt><dd>First night charged</dd></div></dl></section>
      </div>
      ${refundBlock}
    </div>`;
  }

  /* ---------- exit flow ---------- */
  function openModal(){ reason=null; step('ask'); if(!modal.open) modal.showModal(); }
  function close(){ modal.close(); }
  $('#xClose').onclick = close;
  modal.addEventListener('click',e=>{ if(e.target===modal) close(); });
  const dots = n => `<div class="x-steps" aria-hidden="true">${[1,2,3].map(i=>`<span class="${i<=n?'on':''}"></span>`).join('')}</div>`;

  function step(name){
    const r = refundFor(found), amt = Math.round(found.total*r.pct/100);
    if(name==='ask'){
      body.innerHTML = `<div class="x-ask">
        <span class="x-mark" aria-hidden="true">Zo</span>
        <h2 id="xTitle" tabindex="-1">Before you go, can we help?</h2>
        <p class="m-copy">Your stay at ${found.hotel} on ${fmt(found.checkin)} is waiting for you.</p>
        <div class="x-stay">or</div>
        <div class="m-actions">
          <button class="btn btn-gold" type="button" data-go="keep">Keep my booking</button>
          <button class="btn btn-line" type="button" data-go="options">Continue</button>
        </div></div>`;
    }
    if(name==='options'){
      body.innerHTML = `<div class="x-body">${dots(1)}
        <p class="m-kicker">Step 1 of 3</p>
        <h2 id="xTitle" tabindex="-1">What is making you cancel?</h2>
        <p class="m-copy">Tell us why. We may have another option for you.</p>
        <ul class="x-options">${Object.entries(REASONS).map(([k,v],i)=>`<li><button class="x-option" type="button" style="--i:${i}" data-reason="${k}">
          <span class="x-icon">${svg(ICON[v.icon])}</span><span class="x-text"><strong>${v.label}</strong><span>${v.sub}</span></span><span class="x-chev">${svg(ICON.chev)}</span></button></li>`).join('')}</ul></div>`;
    }
    if(name==='tip'){
      const v = REASONS[reason];
      body.innerHTML = `<div class="x-body">${dots(2)}
        <p class="m-kicker">Step 2 of 3</p>
        <h2 id="xTitle" tabindex="-1">${v.label}</h2>
        <div class="x-tip"><b>${v.tipTitle}</b><p>${v.tip}</p></div>
        <div class="m-actions">
          <button class="btn btn-gold" type="button" data-go="keep">Keep my booking</button>
          <button class="btn btn-line" type="button" data-go="confirm">Continue to cancellation</button>
        </div>
        <button class="btn" type="button" data-go="options" style="margin-top:8px;min-height:40px;padding:0;color:var(--m-muted);text-decoration:underline">Back</button></div>`;
    }
    if(name==='confirm'){
      body.innerHTML = `<div class="x-body">${dots(3)}
        <span class="x-icon-lg"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2L12 3zM12 10v5M12 18h.01"/></svg></span>
        <h2 id="xTitle" tabindex="-1">Cancel booking ${found.ref}?</h2>
        <p class="m-copy">${r.text}. This cannot be undone.</p>
        <dl class="x-refund">
          <div><dt>Hotel</dt><dd>${found.hotel}</dd></div>
          <div><dt>Dates</dt><dd>${fmt(found.checkin)} to ${fmt(found.checkout)}</dd></div>
          <div><dt>Refund</dt><dd>${inr(amt)} (${r.pct}%)</dd></div></dl>
        <div class="m-actions">
          <button class="btn btn-gold" type="button" data-go="keep">No, keep it</button>
          <button class="btn btn-danger" type="button" data-go="do">Yes, cancel booking</button>
        </div></div>`;
    }
    if(name==='done'){
      body.innerHTML = `<div class="x-body">
        <span class="x-check"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 14-16"/></svg></span>
        <p class="m-kicker">Cancelled</p>
        <h2 id="xTitle" tabindex="-1">Your booking is cancelled.</h2>
        <p class="m-copy">We are sorry to see you go. We hope to welcome you at Zo Hotel another time.</p>
        <dl class="x-refund">
          <div><dt>Booking</dt><dd>${found.ref}</dd></div>
          <div><dt>Refund</dt><dd>${inr(found.refund||0)}</dd></div>
          <div><dt>Arrives in</dt><dd>5 to 7 working days</dd></div></dl>
        <div class="m-actions"><button class="btn btn-gold" type="button" data-go="close">Done</button></div></div>`;
    }
    const t = $('#xTitle'); t && t.focus({preventScroll:true});
  }

  body.addEventListener('click',e=>{
    const rb = e.target.closest('[data-reason]');
    if(rb){ reason = rb.dataset.reason; step('tip'); return; }
    const go = e.target.closest('[data-go]'); if(!go) return;
    const g = go.dataset.go;
    if(g==='keep'){ close(); toast('Great, your booking is unchanged.'); }
    else if(g==='close'){ close(); }
    else if(g==='do'){ doCancel(); }
    else step(g);
  });

  function doCancel(){
    const all = store.get(), b = all.find(x=>x.ref===found.ref); if(!b) return;
    const r = refundFor(b);
    b.status='Cancelled'; b.refund=Math.round(b.total*r.pct/100);
    b.reason = reason ? REASONS[reason].label : 'Not given'; b.cancelledAt = new Date().toISOString();
    store.set(all); found = b; step('done');
    renderMine();
    $('#resMount').innerHTML = resHTML(b);
    $('#eyebrow').textContent='Booking cancelled'; $('#heroTitle').textContent='Your booking has been cancelled.';
    $('#heroSub').textContent='We are sorry to see you go. We would love to welcome you another time.';
  }

  window.addEventListener('scroll',()=>$('#topbar').classList.toggle('solid',scrollY>40),{passive:true});
  renderMine();
})();
