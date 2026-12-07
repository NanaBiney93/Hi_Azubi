/* Azubi Africa for employers — shared behaviour for hub, digital and tech pages.
   No dependencies. Reads window.AZUBI_CONFIG and window.AZUBI_DATA. */
(function () {
  'use strict';

  var CFG = window.AZUBI_CONFIG || {};
  var DATA = window.AZUBI_DATA || {};
  var PAGE = document.body.getAttribute('data-page') || 'hub';
  var PICK_KEY = 'azubi.picked';
  var REF_KEY = 'azubi.ref';

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return el;
  }
  function store(get, key, val) {
    try {
      if (get) { var raw = sessionStorage.getItem(key); return raw ? JSON.parse(raw) : null; }
      sessionStorage.setItem(key, JSON.stringify(val));
    } catch (e) { /* storage unavailable: fall back to memory */ }
    return null;
  }
  var ICON_PIN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"></path><circle cx="12" cy="10" r="2.5"></circle></svg>';
  function toast(msg) {
    var t = $('#toast');
    if (!t) { t = h('div', { id: 'toast', class: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* ---------- reference + WhatsApp ---------- */
  function getRef() {
    var r = store(true, REF_KEY);
    if (r) return r;
    var d = new Date(), pad = function (n) { return ('0' + n).slice(-2); };
    var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 4; i++) s += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
    r = 'AZ-' + pad(d.getFullYear() % 100) + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + s;
    store(false, REF_KEY, r);
    return r;
  }
  var REF = getRef();
  function waHref(text) {
    var num = String(CFG.whatsappNumber || '').replace(/\D/g, '');
    return 'https://wa.me/' + num + '?text=' + encodeURIComponent(text);
  }
  function defaultWaText() { return "Hi Azubi, I'm hiring (Ref: " + REF + ')'; }
  function wireWhatsAppLinks() {
    $all('[data-wa]').forEach(function (a) {
      a.setAttribute('href', waHref(a.getAttribute('data-wa-text') || defaultWaText()));
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    });
  }

  /* ---------- selected candidates ---------- */
  var picked = store(true, PICK_KEY) || [];
  function savePicked() { store(false, PICK_KEY, picked); }
  function isPicked(id) { return picked.some(function (p) { return p.id === id; }); }
  function addPick(p) {
    if (isPicked(p.id)) return false;
    picked.push({ id: p.id, label: p.name + ' (' + p.role + ')', role: p.role, suited: p.suited || [] });
    savePicked(); renderPicked(); refreshCardButtons();
    return true;
  }
  function removePick(id) {
    picked = picked.filter(function (p) { return p.id !== id; });
    savePicked(); renderPicked(); refreshCardButtons();
  }

  /* ---------- data access ---------- */
  function familiesFor(page) {
    if (page === 'digital') return DATA.digital || {};
    if (page === 'tech') return DATA.tech || {};
    return {};
  }
  function allProfiles() {
    var out = {};
    ['digital', 'tech'].forEach(function (k) {
      var fams = DATA[k] || {};
      Object.keys(fams).forEach(function (f) {
        fams[f].profiles.forEach(function (p) { if (!out[p.id]) out[p.id] = Object.assign({ page: k }, p); });
      });
    });
    return out;
  }
  function rolesFor(key) {
    var fams = DATA[key] || {}, seen = {}, list = [];
    Object.keys(fams).forEach(function (f) {
      if (f === 'all') return;
      (fams[f].roles || []).forEach(function (r) { if (!seen[r]) { seen[r] = 1; list.push(r); } });
    });
    return list;
  }

  /* ---------- header menu ---------- */
  function initMenu() {
    var btn = $('#menuBtn'), nav = $('#nav');
    if (!btn || !nav) return;
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
    });
  }

  /* ---------- profile modal ---------- */
  var modal = { back: null, last: null, current: null };
  function buildModal() {
    if (modal.back) return;
    var back = h('div', { class: 'modal-back', id: 'profileModal' });
    var dlg = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'mTitle' });
    dlg.innerHTML =
      '<div class="modal-head"><div class="who"><div class="avatar" id="mInitial"></div><div><h2 id="mTitle"></h2><p id="mSub"></p></div></div>' +
      '<button type="button" class="modal-close" id="mClose" aria-label="Close profile">×</button></div>' +
      '<div class="modal-body">' +
      '<div class="tag-row"><span class="tag-green" id="mBadge"></span><span class="tag-blue">Available now</span></div>' +
      '<div><h3>Profile</h3><p class="about" id="mAbout"></p></div>' +
      '<div><h3>Experience highlights</h3><ul class="exp" id="mExp"></ul></div>' +
      '<div><h3>Skills &amp; tools</h3><div class="chips" id="mSkills"></div></div>' +
      '<div><h3>Best suited for</h3><div class="chips" id="mSuited"></div></div>' +
      "<div class=\"privacy\">This profile is a summary written by Azubi from the candidate's CV and our assessment. To protect our candidates' privacy, we share the full CV and contact details on request.</div>" +
      '<button type="button" class="btn btn-navy btn-block" id="mRequest"></button>' +
      '</div>';
    back.appendChild(dlg);
    document.body.appendChild(back);
    modal.back = back; modal.dlg = dlg;
    back.addEventListener('mousedown', function (e) { if (e.target === back) closeModal(); });
    $('#mClose', dlg).addEventListener('click', closeModal);
    $('#mRequest', dlg).addEventListener('click', function () {
      var p = modal.current; if (!p) return;
      var added = addPick(p);
      closeModal(true);
      if (added) toast('Added ' + p.name + ' to your request');
      goToRequest();
    });
    document.addEventListener('keydown', function (e) {
      if (!back.classList.contains('open')) return;
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
      if (e.key === 'Tab') {
        var f = $all('button, a[href], [tabindex]:not([tabindex="-1"])', dlg).filter(function (x) { return !x.disabled && x.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }
  function openModal(p, opener) {
    buildModal();
    modal.current = p; modal.last = opener || document.activeElement;
    var d = modal.dlg;
    $('#mInitial', d).textContent = p.initial;
    $('#mTitle', d).textContent = p.role;
    var sub = $('#mSub', d); sub.textContent = '';
    sub.appendChild(h('b', { text: p.display || p.name }));
    sub.appendChild(document.createTextNode(' · ' + p.loc + (p.remote ? ' · Open to remote' : '')));
    $('#mBadge', d).textContent = p.badge;
    $('#mAbout', d).textContent = p.about;
    var ul = $('#mExp', d); ul.textContent = '';
    (p.exp || []).forEach(function (e) { ul.appendChild(h('li', { text: e })); });
    var sk = $('#mSkills', d); sk.textContent = '';
    (p.skills || []).forEach(function (s) { sk.appendChild(h('span', { class: 'chip', text: s })); });
    var su = $('#mSuited', d); su.textContent = '';
    (p.suited || []).forEach(function (s) { su.appendChild(h('span', { class: 'chip outline', text: s })); });
    var rb = $('#mRequest', d);
    rb.textContent = isPicked(p.id) ? p.name + "'s CV is in your request" : "Request " + p.name + "'s CV";
    modal.back.classList.add('open');
    document.body.classList.add('modal-open');
    $('#mClose', d).focus();
  }
  function closeModal(skipFocus) {
    if (!modal.back) return;
    modal.back.classList.remove('open');
    document.body.classList.remove('modal-open');
    if (skipFocus !== true && modal.last && modal.last.focus) modal.last.focus();
    modal.current = null;
  }

  function goToRequest() {
    var sec = $('#request'); if (!sec) return;
    sec.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    setTimeout(function () {
      var f = $('#company'); if (f && !f.value) f.focus({ preventScroll: true });
    }, 450);
  }

  /* ---------- talent section (role pages) ---------- */
  var state = { tab: null, fams: null, order: [] };

  function cardFor(p) {
    var meta = h('div', { class: 'meta' },
      h('span', { class: 'pill', text: p.badge }),
      (function () { var s = h('span', { class: 'loc' }); s.innerHTML = ICON_PIN; s.appendChild(document.createTextNode(p.loc)); return s; })(),
      p.remote ? h('span', { class: 'remote', text: 'Open to remote' }) : null);
    var chips = h('div', { class: 'chips' });
    p.skills.forEach(function (s) { chips.appendChild(h('span', { class: 'chip', text: s })); });
    var viewBtn = h('button', { type: 'button', class: 'btn btn-navy', 'data-view': p.id, text: 'View profile' });
    var reqBtn = h('button', { type: 'button', class: 'btn btn-outline', 'data-req': p.id, text: 'Request CV' });
    viewBtn.addEventListener('click', function () { openModal(p, viewBtn); });
    reqBtn.addEventListener('click', function () {
      if (addPick(p)) toast('Added ' + p.name + ' to your request');
      goToRequest();
    });
    return h('article', { class: 'card', 'aria-label': p.display + ', ' + p.role },
      h('div', { class: 'card-top' },
        h('div', { class: 'avatar lg', 'aria-hidden': 'true', text: p.initial }),
        h('div', null, h('h3', { text: p.role }), h('p', { text: p.display }))),
      meta,
      h('p', { class: 'hl', text: p.hl }),
      chips,
      h('div', { class: 'card-actions' }, viewBtn, reqBtn));
  }
  function refreshCardButtons() {
    $all('[data-req]').forEach(function (b) {
      var on = isPicked(b.getAttribute('data-req'));
      b.classList.toggle('added', on);
      b.textContent = on ? 'Added ✓' : 'Request CV';
      b.classList.toggle('btn-outline', !on);
    });
  }
  function renderTabs() {
    var tabs = $('#tabs'); if (!tabs) return;
    tabs.textContent = '';
    state.order = Object.keys(state.fams);
    state.order.forEach(function (k) {
      var f = state.fams[k], sel = k === state.tab;
      var b = h('button', { type: 'button', class: 'tab', role: 'tab', id: 'tab-' + k, 'aria-selected': sel ? 'true' : 'false', 'aria-controls': 'cards', tabindex: sel ? '0' : '-1', 'data-tab': k, text: f.count ? f.tab + ' · ' + f.count : f.tab });
      b.addEventListener('click', function () { selectTab(k, true); });
      b.addEventListener('keydown', function (e) {
        var i = state.order.indexOf(k), n = null;
        if (e.key === 'ArrowRight') n = state.order[(i + 1) % state.order.length];
        else if (e.key === 'ArrowLeft') n = state.order[(i - 1 + state.order.length) % state.order.length];
        else if (e.key === 'Home') n = state.order[0];
        else if (e.key === 'End') n = state.order[state.order.length - 1];
        if (n) { e.preventDefault(); selectTab(n, true); var nb = $('#tab-' + n); if (nb) nb.focus(); }
      });
      tabs.appendChild(b);
    });
  }
  function renderTalent() {
    var f = state.fams[state.tab]; if (!f) return;
    var cards = $('#cards'); cards.textContent = '';
    cards.setAttribute('aria-labelledby', 'tab-' + state.tab);
    if (!f.profiles.length) cards.appendChild(h('div', { class: 'empty', text: 'No profiles to show for this group right now. Send us the job and we will search for you.' }));
    f.profiles.forEach(function (p) { cards.appendChild(cardFor(p)); });
    // hero copy
    var s = $('#heroStrong'), r = $('#heroRest'), sub = $('#heroSub');
    if (s) s.textContent = f.strong; if (r) r.textContent = f.rest; if (sub) sub.textContent = f.sub;
    var sc = $('#spotCount'); if (sc) sc.textContent = f.count ? f.count + ' available now' : 'Available now';
    var sl = $('#spotList');
    if (sl) {
      sl.textContent = '';
      f.profiles.slice(0, 3).forEach(function (p) {
        var b = h('button', { type: 'button', class: 'spot-item', 'aria-label': 'View profile: ' + p.display + ', ' + p.role },
          h('span', { class: 'avatar', 'aria-hidden': 'true', text: p.initial }),
          h('span', { class: 'who' }, h('b', { text: p.role }), h('span', null, h('strong', { text: p.display }), ' · ' + p.loc)),
          h('span', { class: 'pill', text: 'Available' }));
        b.addEventListener('click', function () { openModal(p, b); });
        sl.appendChild(b);
      });
    }
    refreshCardButtons();
  }
  function selectTab(k, userInitiated) {
    if (!state.fams[k]) k = Object.keys(state.fams)[0];
    state.tab = k;
    $all('#tabs .tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === k;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    renderTalent();
    if (userInitiated && window.history && history.replaceState) {
      var u = new URL(location.href); u.searchParams.set('tab', k); u.searchParams.delete('open');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    }
  }
  function initTalent() {
    state.fams = familiesFor(PAGE);
    if (!Object.keys(state.fams).length || !$('#cards')) return;
    var params = new URLSearchParams(location.search);
    state.tab = state.fams[params.get('tab')] ? params.get('tab') : Object.keys(state.fams)[0];
    renderTabs(); renderTalent();
    var open = params.get('open');
    if (open) {
      var all = allProfiles(); if (all[open]) openModal(all[open], null);
    }
  }

  /* ---------- hub ---------- */
  function initHub() {
    var d = DATA.digital && DATA.digital.all;
    var el = $('[data-count="digital"]');
    if (el && d && d.count) el.textContent = d.count + ' candidates available now';
    var list = $('#hubSpot');
    if (list && DATA.digital && DATA.tech) {
      var items = DATA.digital.all.profiles.slice(0, 2).map(function (p) { return { p: p, href: 'hire-digital.html?open=' + p.id }; })
        .concat(DATA.tech.cloud.profiles.slice(0, 2).map(function (p) { return { p: p, href: 'hire-tech.html?open=' + p.id }; }));
      items.forEach(function (it) {
        list.appendChild(h('a', { class: 'spot-item', href: it.href },
          h('span', { class: 'avatar', 'aria-hidden': 'true', text: it.p.initial }),
          h('span', { class: 'who' }, h('b', { text: it.p.role }), h('span', null, h('strong', { text: it.p.display }), ' · ' + it.p.loc)),
          h('span', { class: 'pill', text: 'Available' })));
      });
    }
  }

  /* ---------- request form ---------- */
  var form, doneBox;
  function renderPicked() {
    var box = $('#picked'); if (!box) return;
    box.textContent = '';
    box.appendChild(h('h3', { text: 'Candidates you picked' }));
    if (!picked.length) {
      box.appendChild(h('p', { text: PAGE === 'hub'
        ? 'None yet. Browse the digital or tech talent pages and use "Request CV" on a candidate, or leave it to us and we choose for you.'
        : 'None yet. Use "View profile" or "Request CV" on a candidate card above, or leave it to us and we choose for you.' }));
      return;
    }
    var ul = h('ul');
    picked.forEach(function (p) {
      ul.appendChild(h('li', null, p.label,
        h('button', { type: 'button', 'aria-label': 'Remove ' + p.label, onclick: function () { removePick(p.id); }, text: '×' })));
    });
    box.appendChild(ul);
  }
  function fillPositions() {
    var sel = $('#position'); if (!sel) return;
    sel.textContent = '';
    sel.appendChild(h('option', { value: '', text: 'Choose a position…' }));
    function group(label, key) {
      var roles = rolesFor(key); if (!roles.length) return;
      var parent = PAGE === 'hub' ? h('optgroup', { label: label }) : sel;
      roles.forEach(function (r) { parent.appendChild(h('option', { value: r, text: r })); });
      if (parent !== sel) sel.appendChild(parent);
    }
    if (PAGE === 'digital' || PAGE === 'hub') group('Digital & business talent', 'digital');
    if (PAGE === 'tech' || PAGE === 'hub') group('Tech talent', 'tech');
    sel.appendChild(h('option', { value: 'Multiple positions', text: 'Multiple positions' }));
    sel.appendChild(h('option', { value: 'Other', text: 'Other' }));
    // preselect from a picked candidate's role when it matches a list option
    var first = picked[0];
    if (first) {
      var cands = [first.role].concat(first.suited || []).map(function (s) { return String(s).toLowerCase(); });
      var opts = $all('option', sel);
      for (var i = 0; i < cands.length; i++) {
        var m = opts.filter(function (o) { return o.value.toLowerCase() === cands[i]; })[0];
        if (m) { sel.value = m.value; break; }
      }
    }
  }
  function setErr(id, msg) {
    var input = $('#' + id), err = $('#err-' + id);
    if (!input || !err) return;
    err.textContent = msg || '';
    if (msg) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', 'err-' + id); }
    else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
  }
  function validContact(v) {
    v = v.trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return true;
    return v.replace(/\D/g, '').length >= 8 && /^[+\d\s()\-.]+$/.test(v);
  }
  function validate() {
    var bad = [];
    var v = function (id) { return ($('#' + id).value || '').trim(); };
    setErr('position', v('position') ? '' : 'Please choose the position you are hiring for.');
    setErr('company', v('company') ? '' : 'Please enter your company name.');
    setErr('contactName', v('contactName') ? '' : 'Please enter your name.');
    setErr('contact', !v('contact') ? 'Please enter a work email or WhatsApp number.' : (validContact(v('contact')) ? '' : 'That doesn\'t look like an email or phone number. Please check it.'));
    ['position', 'company', 'contactName', 'contact'].forEach(function (id) { if ($('#' + id).getAttribute('aria-invalid')) bad.push(id); });
    return bad;
  }
  function payload() {
    var v = function (id) { return ($('#' + id).value || '').trim(); };
    return {
      ref: REF, source: PAGE, position: v('position'), company: v('company'), name: v('contactName'),
      contact: v('contact'), details: v('details'),
      candidates: picked.map(function (p) { return p.label; }), page: location.href, submittedAt: new Date().toISOString()
    };
  }
  function summaryText(p) {
    var lines = ["Hi Azubi, I'm hiring. (Ref: " + p.ref + ')',
      'Position: ' + p.position, 'Company: ' + p.company, 'Name: ' + p.name, 'Contact: ' + p.contact];
    if (p.candidates.length) lines.push('Candidates of interest: ' + p.candidates.join(', '));
    if (p.details) lines.push('Job details: ' + p.details);
    return lines.join('\n');
  }
  function showDone(p, mode) {
    var text = summaryText(p);
    var email = CFG.email || 'partnerships@azubiafrica.org';
    var mailto = 'mailto:' + email + '?subject=' + encodeURIComponent('CV request: ' + p.position + ' (' + p.ref + ')') + '&body=' + encodeURIComponent(text);
    doneBox.textContent = '';
    var sent = mode === 'sent';
    doneBox.appendChild(h('h3', { text: sent ? 'Thank you, ' + p.name.split(' ')[0] + '. We have your request.' : 'One last step: send your request' }));
    doneBox.appendChild(h('p', null, sent
      ? 'Your employer partner will send matching CVs within 48 hours and message you to confirm start date, location and contract. '
      : (mode === 'error' ? "We couldn't send that automatically just now. " : '') + 'Choose how you want to send it. Your details are already filled in. We send matching CVs within 48 hours. '));
    doneBox.lastChild.appendChild(h('span', { class: 'ref', text: 'Reference: ' + p.ref }));
    doneBox.appendChild(h('div', { class: 'summary', text: text }));
    var actions = h('div', { class: 'actions' });
    var wa = h('a', { class: 'btn btn-wa-solid', href: waHref(text), target: '_blank', rel: 'noopener', text: 'Send on WhatsApp' });
    var em = h('a', { class: 'btn btn-navy', href: mailto, text: 'Send by email' });
    var cp = h('button', { type: 'button', class: 'btn btn-outline', text: 'Copy details' });
    cp.addEventListener('click', function () {
      var done = function () { toast('Details copied'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
      function fallback() {
        var ta = h('textarea', { style: 'position:fixed;opacity:0' }); ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed. Select the text and copy it.'); }
        document.body.removeChild(ta);
      }
    });
    if (!sent) { actions.appendChild(wa); actions.appendChild(em); actions.appendChild(cp); }
    else { actions.appendChild(wa); actions.appendChild(cp); }
    doneBox.appendChild(actions);
    var back = h('button', { type: 'button', class: 'link-btn', text: sent ? 'Send another request' : 'Edit my request' });
    back.addEventListener('click', function () {
      doneBox.classList.remove('show'); form.classList.remove('hide');
      if (sent) { form.reset(); picked = []; savePicked(); renderPicked(); refreshCardButtons(); fillPositions(); }
      $('#company').focus();
    });
    doneBox.appendChild(back);
    form.classList.add('hide'); doneBox.classList.add('show');
    doneBox.setAttribute('tabindex', '-1');
    doneBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    doneBox.focus({ preventScroll: true });
  }
  function initForm() {
    form = $('#requestForm'); doneBox = $('#done');
    if (!form) return;
    fillPositions(); renderPicked();
    ['position', 'company', 'contactName', 'contact'].forEach(function (id) {
      $('#' + id).addEventListener('input', function () { if ($('#' + id).getAttribute('aria-invalid')) setErr(id, ''); });
      $('#' + id).addEventListener('change', function () { if ($('#' + id).getAttribute('aria-invalid')) setErr(id, ''); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fe = $('#formError'); fe.hidden = true;
      if (($('#website') || {}).value) return; // honeypot
      var bad = validate();
      if (bad.length) { $('#' + bad[0]).focus(); return; }
      var p = payload();
      var endpoint = (CFG.formEndpoint || '').trim();
      if (!endpoint) { showDone(p, 'manual'); return; }
      var btn = $('#submitBtn'), label = btn.textContent;
      btn.disabled = true; btn.textContent = 'Sending…';
      // Google Apps Script web apps don't answer CORS preflight requests, so send a "simple" request (text/plain).
      var isGoogle = /^https:\/\/script\.google(usercontent)?\.com\//.test(endpoint);
      var headers = isGoogle ? { 'Content-Type': 'text/plain;charset=utf-8' } : { 'Content-Type': 'application/json', Accept: 'application/json' };
      fetch(endpoint, { method: 'POST', headers: headers, body: JSON.stringify(p) })
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.text().then(function (t) {
            var d = null; try { d = JSON.parse(t); } catch (e) { /* non-JSON endpoints: trust HTTP status */ }
            if (d && d.ok === false) throw new Error(d.error || 'Endpoint reported an error');
            showDone(p, 'sent');
          });
        })
        .catch(function () { showDone(p, 'error'); })
        .then(function () { btn.disabled = false; btn.textContent = label; });
    });
  }

  /* ---------- optional config-driven content ---------- */
  function initConfigContent() {
    var t = CFG.testimonial || {};
    var q = $('#quote');
    if (q) {
      if (t.quote) {
        $('#quoteText').textContent = t.quote;
        $('#quoteBy').textContent = [t.name, t.title, t.company].filter(Boolean).join(', ');
        q.hidden = false;
      } else q.hidden = true;
    }
    $all('[data-team-note]').forEach(function (el) {
      var n = (CFG.teamNotes || {})[el.getAttribute('data-team-note')];
      if (n) el.textContent = n; else el.remove();
    });
    var sn = $('#statsNote'); if (sn && CFG.statsNote) sn.textContent = CFG.statsNote;
    $all('[data-email]').forEach(function (a) { var e = CFG.email || 'partnerships@azubiafrica.org'; a.setAttribute('href', 'mailto:' + e); a.textContent = e; });
    var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
  }

  /* ---------- boot ---------- */
  function boot() {
    initMenu();
    wireWhatsAppLinks();
    initConfigContent();
    if (PAGE === 'hub') initHub(); else initTalent();
    initForm();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
