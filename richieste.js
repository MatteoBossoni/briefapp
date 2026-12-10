/* BriefApp – richieste dall'app esterni.
   Si aggancia all'app del telefono (index.html): va caricato DOPO lo script principale.
   Le richieste non occupano l'attrezzatura finché non vengono confermate:
   confermata, una richiesta diventa una produzione normale. */
'use strict';
(function () {
  if (typeof SCR === 'undefined') return;
  S.req = null; S.reqEdit = {};
  const puo = () => ['admin', 'capo', 'pm'].includes(S.role);
  const nuove = () => (S.req || []).filter(r => r.stato === 'nuova');
  const span = r => ({ start: r.dal, end: r.al || r.dal });
  const rqItems = r => {               // {id: n} modificabile prima della conferma
    if (!S.reqEdit[r.id]) { const m = {}; (r.items || []).forEach(e => { const [id, n] = String(e).split(':'); if (id) m[id] = (m[id] || 0) + Math.max(1, parseInt(n) || 1); }); S.reqEdit[r.id] = m; }
    return S.reqEdit[r.id];
  };
  const freeFor = (id, r) => qty(id) - usedBy(id, span(r), null);
  const nConf = r => { const m = rqItems(r); return Object.keys(m).filter(id => S.items.has(id) && (S.items.get(id).status !== 'ok' || m[id] > freeFor(id, r))).length; };
  const rRange = r => range({ start: r.dal, end: r.al || r.dal });

  let loading = false;
  function loadReq() {
    if (!CFG || !puo() || loading) return;
    loading = true;
    api('getRichieste').then(l => { S.req = l || []; })
      .catch(() => { })
      .finally(() => { loading = false; if (['prods', 'home', 'reqs', 'reqd'].includes(R().v) && !R().sheet) renderBody(); });
  }
  const _load = loadData;
  loadData = async function () { await _load.apply(this, arguments); loadReq(); };

  const banner = () => {
    const n = nuove().length; if (!n || !puo()) return '';
    return `<button class="note" style="width:calc(100% - 24px);text-align:left" data-go="reqs"><span class="tx"><b>${n} richiest${n > 1 ? 'e' : 'a'} da esterni</b> da confermare</span><span style="font-weight:700">→</span></button>`;
  };
  const pb = SCR.prods.body;
  SCR.prods.body = function (r) { return banner() + pb.call(this, r); };
  const hb = SCR.home.body;
  SCR.home.body = function (r) {
    const h = hb.call(this, r), b = banner(), i = h.indexOf('<div class="cal-home">');
    return !b ? h : i < 0 ? b + h : h.slice(0, i) + b + h.slice(i);
  };

  const card = r => {
    const c = r.stato === 'nuova' ? nConf(r) : 0, n = Object.values(rqItems(r)).reduce((s, x) => s + x, 0);
    return `<button class="pc" style="--pc:${r.stato === 'nuova' ? 'var(--brand)' : 'var(--line)'}" data-go="reqd" data-id="${esc(r.id)}">
      <span class="mid"><span class="t">${esc(r.nome)}</span><span class="s">${esc(rRange(r))} · ${n} pz${r.stato !== 'nuova' ? ' · ' + esc(r.stato) : ''}</span></span>
      <span class="rt">${c ? `<span class="badge bad">${c} non liberi</span>` : r.stato === 'nuova' ? '<span class="badge ok">Tutto libero</span>' : ''}</span></button>`;
  };
  SCR.reqs = {
    title: () => 'Richieste esterni',
    acts: () => `<button class="ib" data-act="reqReload" aria-label="Aggiorna">${IC.sync}</button>`,
    body() {
      if (!puo()) return '<div class="empty"><b>Non disponibile</b>Solo chi gestisce le produzioni vede le richieste.</div>';
      if (!S.req) { loadReq(); return '<div class="empty">Carico le richieste…</div>'; }
      const nu = nuove(), old = S.req.filter(r => r.stato !== 'nuova');
      let h = `<div class="sec">Da confermare · ${nu.length}</div><div class="plist">${nu.map(card).join('') || '<div class="empty" style="padding:20px">Nessuna richiesta nuova.</div>'}</div>`;
      if (old.length) h += `<div class="sec">Già gestite</div><div class="plist">${old.map(card).join('')}</div>`;
      return h + '<p class="tm-src">Le richieste non occupano l\'attrezzatura finché non le confermi: confermata, diventa una produzione.</p>';
    }
  };
  SCR.reqd = {
    title: () => 'Richiesta',
    fab: r => { const x = (S.req || []).find(q => q.id === r.id); return x && x.stato === 'nuova' && puo() ? { html: IC.check + 'Conferma', act: 'reqOk', wide: true } : null; },
    body(r) {
      const x = (S.req || []).find(q => q.id === r.id);
      if (!x) { if (!S.req) loadReq(); return '<div class="empty"><b>Richiesta non trovata</b></div>'; }
      const m = rqItems(x), ids = itemsSorted().filter(it => m[it.id]), nu = x.stato === 'nuova';
      const ct = x.contatto ? (/@/.test(x.contatto) ? `<a href="mailto:${esc(x.contatto)}" style="color:inherit">${esc(x.contatto)}</a>` : `<a href="tel:${esc(x.contatto.replace(/[^\d+]/g, ''))}" style="color:inherit">${esc(x.contatto)}</a>`) : '';
      let h = `<div class="hero" style="--pc:var(--brand)"><h2>${esc(x.nome)}</h2><div class="when">${esc(rRange(x))}</div>
        ${ct ? `<div class="notes">${ct}</div>` : ''}${x.note ? `<div class="notes">${esc(x.note)}</div>` : ''}
        <div class="stats"><span class="stat">Arrivata ${esc(x.at)}</span>${nu ? (nConf(x) ? `<span class="stat bad"><b>${nConf(x)}</b> non liberi</span>` : '<span class="stat">Tutto libero</span>') : `<span class="stat">${esc(x.stato)}${x.da ? ' da ' + esc(x.da.split('@')[0]) : ''}</span>`}</div></div>`;
      if (!nu && x.prod && S.prods.has(x.prod)) h += `<div class="acts"><button class="btn" data-go="prod" data-id="${esc(x.prod)}">Apri la produzione</button></div>`;
      if (nu) h += `<div class="acts"><button class="btn danger" data-act="reqNo" data-id="${esc(x.id)}">Rifiuta</button></div>`;
      let lastC = null;
      for (const it of ids) {
        if (it.cat !== lastC) { if (lastC !== null) h += '</div>'; h += `<div class="cat"><span>${esc(it.cat)}</span></div><div class="list">`; lastC = it.cat; }
        const n = m[it.id], fr = Math.max(0, freeFor(it.id, x)), Q = qty(it.id), ok = it.status === 'ok' && n <= fr;
        const us = !ok ? usersOf(it.id, span(x), null).map(u => esc(u.name)).join(', ') : '';
        const sub = it.status !== 'ok' ? `<span class="warn">${ST[it.status]}</span>` : ok ? `<span class="ok">Libero${Q > 1 ? ' · ' + fr + ' su ' + Q : ''}</span>` : `<span class="bad">${fr ? 'Solo ' + fr + ' liberi' : 'Occupato'}${us ? ': ' + us : ''}</span>`;
        h += `<div class="it"><span class="mid" data-act="item" data-id="${it.id}"><span class="t">${esc(it.name)}${n > 1 || Q > 1 ? `<span class="qa">×${n}</span>` : ''}</span><span class="s">${sub}</span></span>${nu ? `<button class="rm" data-act="reqRm" data-id="${it.id}" aria-label="Togli ${esc(it.name)}">${IC.x}</button>` : ''}</div>`;
      }
      if (lastC !== null) h += '</div>';
      if (!ids.length) h += '<div class="empty"><b>Nessun pezzo</b></div>';
      return h + (nu ? '<p class="tm-src">Puoi togliere pezzi adesso; date, nome e colore li scegli confermando. Dopo la conferma la modifichi come ogni produzione.</p>' : '');
    }
  };

  SHEETS.reqOk = sh => {
    const x = (S.req || []).find(q => q.id === sh.id); if (!x) return '';
    const c = nConf(x);
    return `<h3>Crea produzione</h3><div class="sub">Dalla richiesta di ${esc(x.nome)}</div>
    <label class="fld"><span>Nome</span><input id="roName" value="${esc('Esterni – ' + x.nome)}" autocomplete="off"></label>
    <div class="two"><label class="fld"><span>Dal</span><input type="date" id="roStart" value="${esc(x.dal)}"></label><label class="fld"><span>Al</span><input type="date" id="roEnd" value="${esc(x.al || x.dal)}"></label></div>
    <div class="fld"><span>Colore</span><div class="colors" id="fColor">${Array.from({ length: PAL }, (_, k) => `<button type="button" style="--c:var(--p${k})" data-c="${k}" aria-pressed="${k === 6}" aria-label="Colore ${k + 1}"></button>`).join('')}</div></div>
    ${c ? `<div class="err">${c} pezz${c > 1 ? 'i' : 'o'} andranno in conflitto: li sistemi poi nella produzione.</div>` : ''}
    <button class="btn primary" style="width:100%" data-act="reqDo" data-id="${esc(x.id)}">Conferma e crea</button>`;
  };

  Object.assign(ACT, {
    reqReload: () => { snack('Aggiorno le richieste…'); loadReq(); },
    reqOk: () => openSheet({ t: 'reqOk', id: R().id }),
    reqRm: b => { const x = (S.req || []).find(q => q.id === R().id); if (!x) return; delete rqItems(x)[b.dataset.id]; renderBody(); },
    reqNo: b => {
      if (!b.dataset.orig) b.dataset.orig = b.textContent;
      armed(b, 'rqn', 'Tocca di nuovo per rifiutare', () => {
        const id = b.dataset.id; b.disabled = true;
        api('rifiutaRichiesta', id).then(() => { const x = S.req.find(q => q.id === id); if (x) x.stato = 'rifiutata'; snack('Richiesta rifiutata'); history.back(); loadReq(); })
          .catch(e => { b.disabled = false; snack(e.message || 'Non riuscito'); });
      });
    },
    reqDo: async b => {
      const x = (S.req || []).find(q => q.id === b.dataset.id); if (!x || b.disabled) return;
      let start = $('#roStart').value || x.dal, end = $('#roEnd').value || start; if (end < start) [start, end] = [end, start];
      const m = rqItems(x), items = Object.keys(m).filter(id => S.items.has(id)).map(id => m[id] > 1 ? id + ':' + m[id] : id);
      const d = { name: $('#roName').value.trim() || 'Esterni – ' + x.nome, start, end, color: +($('#fColor [aria-pressed=true]')?.dataset.c || 0), items };
      b.disabled = true; b.textContent = 'Creo la produzione…';
      try {
        const res = await api('confermaRichiesta', x.id, JSON.stringify(d));
        x.stato = 'confermata'; x.prod = res.prod;
        await loadData();
        history.go(-2);
        setTimeout(() => go({ v: 'prod', id: res.prod }), 120);
        snack('Produzione creata');
      } catch (e) { b.disabled = false; b.textContent = 'Conferma e crea'; snack(e.message || 'Non riuscito'); }
    }
  });

  if (CFG) { loadReq(); renderHead(); renderBody(); }
})();
