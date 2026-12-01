// Shared booking demo for the salon and practice pages.
// Opening hours come from the form: data-hours='{"0":null,"1":[8,17],...}' (0 = Sunday).
// Validation: the submit button stays disabled until everything is valid, field errors
// show only after a field has been touched, and the summary says what's still missing.
(function () {
  const $ = id => document.getElementById(id);
  const form = $('bookform'), done = $('done'), submit = $('submit');
  const svcSel = $('svc'), staffSel = $('staff'), daysEl = $('days'), slotsEl = $('slots'), sum = $('sum');
  const OPEN = JSON.parse(form.dataset.hours);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let day = null, slot = null;

  const FIELDS = {
    name: { el: $('f-name'), label: 'your name',
            test: v => v.trim().length >= 2, msg: 'Enter your name.' },
    tel:  { el: $('f-tel'), label: 'a cell number',
            test: v => /^(0\d{9}|\+27\d{9})$/.test(v.replace(/[\s-]/g, '')),
            msg: 'Enter a 10-digit number, e.g. 082 123 4567.' },
  };
  const touched = new Set();

  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const seeded = n => { const x = Math.sin(n) * 10000; return x - Math.floor(x); };
  const dayAt = i => { const d = new Date(today); d.setDate(d.getDate() + i); return d; };

  function free(d) {
    const h = OPEN[d.getDay()];
    if (!h) return [];
    const now = new Date(), out = [];
    for (let m = h[0] * 60; m < h[1] * 60; m += 30) {
      const past = d.getTime() === today.getTime() && m <= now.getHours() * 60 + now.getMinutes();
      out.push({ t: hhmm(m), off: past || seeded(d.getDate() * 97 + m) < .35 });
    }
    return out;
  }

  for (let i = 0; i < 10; i++) {
    const d = dayAt(i), b = document.createElement('button');
    b.type = 'button'; b.className = 'day'; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = d.toLocaleDateString('en-ZA', { weekday: 'short' }) + '<b>' + d.getDate() + '</b>';
    if (!free(d).some(s => !s.off)) { b.disabled = true; b.title = OPEN[d.getDay()] ? 'Fully booked' : 'Closed'; }
    b.onclick = () => {
      day = d; slot = null;
      [...daysEl.children].forEach(x => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
      renderSlots(); update();
    };
    daysEl.appendChild(b);
  }

  (function nextSlot() {
    const n = $('nextslot');
    if (!n) return;
    for (let i = 0; i < 10; i++) {
      const s = free(dayAt(i)).find(s => !s.off);
      if (s) { n.textContent = (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : dayAt(i).toLocaleDateString('en-ZA', { weekday: 'long' })) + ', ' + s.t; return; }
    }
  })();

  function renderSlots() {
    slotsEl.innerHTML = '';
    if (!day) { slotsEl.innerHTML = '<p style="grid-column:1/-1;opacity:.6;font-size:14px">Pick a day to see open times.</p>'; return; }
    for (const s of free(day)) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'slot'; b.textContent = s.t; b.setAttribute('aria-pressed', 'false');
      if (s.off) { b.disabled = true; b.setAttribute('aria-label', s.t + ', taken'); }
      b.onclick = () => {
        slot = s.t;
        [...slotsEl.children].forEach(x => x.setAttribute('aria-pressed', 'false'));
        b.setAttribute('aria-pressed', 'true');
        update();
      };
      slotsEl.appendChild(b);
    }
  }

  function update() {
    const missing = [];
    for (const [k, f] of Object.entries(FIELDS)) {
      const ok = f.test(f.el.value), show = touched.has(k) && !ok;
      if (!ok) missing.push(f.label);
      f.el.setAttribute('aria-invalid', show);
      $('e-' + k).textContent = show ? f.msg : '';
    }
    if (!day) missing.push('a day');
    else if (!slot) missing.push('a time');
    submit.disabled = missing.length > 0;

    const s = svcSel.options[svcSel.selectedIndex].text;
    const when = day && slot ? (staffSel ? staffSel.value + ' · ' : '') + day.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' }) + ' at ' + slot : '';
    sum.innerHTML = '<b>' + s + '</b>' + (when ? '<br>' + when : '') +
      (missing.length ? '<br><span style="opacity:.75">Still needed: ' + missing.join(', ') + '.</span>' : '');
  }

  for (const [k, f] of Object.entries(FIELDS)) {
    f.el.addEventListener('input', update);
    f.el.addEventListener('blur', () => { touched.add(k); update(); });
  }
  svcSel.onchange = update;
  if (staffSel) staffSel.onchange = update;

  form.onsubmit = ev => {
    ev.preventDefault();
    if (submit.disabled) return;
    const text = sum.innerText.replace(/\n/g, ' · ');
    form.style.display = 'none';
    done.style.display = 'block';
    $('donewhen').textContent = text;
  };

  renderSlots(); update();
})();
