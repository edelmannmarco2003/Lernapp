/* Lerngarten – App-Logik */
(function () {
  const { PLANTS, drawPlant } = window.Lerngarten;

  // ---------- Einstellungen ----------
  const params = new URLSearchParams(location.search);
  // Zum Ausprobieren: ?test öffnet eine 1-Minuten-Session
  const DURATION_MS = params.has('test') ? 60 * 1000 : 60 * 60 * 1000;
  // Kurze Schonfrist, z.B. wenn man versehentlich die Benachrichtigungen herunterzieht
  const GRACE_MS = 10 * 1000;
  const STORE_KEY = 'lerngarten-v1';

  // Wachstumsstufen: Anteil der Zeit, ab dem die Stufe erreicht ist
  const STAGES = [
    { at: 0, label: 'Samen', talk: ['Zzz… gieß mich mit Konzentration!', 'Pssst… ich schlafe noch.'] },
    { at: 0.15, label: 'Keimling', talk: ['Huch, ich bin wach! Weiter so!', 'Ich spüre dein Wissen wachsen!'] },
    { at: 0.4, label: 'Jungpflanze', talk: ['Ich werde größer! Du machst das super!', 'Mehr davon, bitte!'] },
    { at: 0.7, label: 'Kräftig gewachsen', talk: ['Fast geschafft – bleib dran!', 'Schau, wie groß ich bin!'] },
    { at: 1, label: 'Prachtexemplar!', talk: ['Juhuuu! Ab ins Gartenhaus!'] }
  ];

  // ---------- Speicher ----------
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && typeof s === 'object') return Object.assign(defaultState(), s);
    } catch (e) { /* ignorieren */ }
    return defaultState();
  }
  function defaultState() {
    return { selected: 'kaktus', garden: [], compost: [], running: null };
  }
  function save() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }

  const state = load();

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);
  const el = {
    stage: $('plant-stage'), stageCard: document.querySelector('.stage-card'),
    label: $('stage-label'), bubble: $('bubble'), time: $('time'), vine: $('vine-fill'),
    picker: $('picker'), pickerWrap: $('picker-wrap'), start: $('btn-start'), quit: $('btn-quit'),
    hint: $('hint'), modal: $('modal'), modalPlant: $('modal-plant'), modalTitle: $('modal-title'),
    modalText: $('modal-text'), modalActions: $('modal-actions'), toast: $('toast'), confetti: $('confetti'),
    stats: $('stats'), album: $('album'), shelves: $('shelves'), compost: $('compost')
  };

  const plantName = (id) => (PLANTS.find((p) => p.id === id) || PLANTS[0]).name;
  const pad = (n) => String(n).padStart(2, '0');
  const fmtTime = (ms) => {
    const t = Math.max(0, Math.ceil(ms / 1000));
    return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
  };
  const fmtDate = (ts) => new Date(ts).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' });
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function stageFor(progress) {
    let s = 0;
    STAGES.forEach((st, i) => { if (progress >= st.at) s = i; });
    return s;
  }

  // ---------- Lernen-Ansicht ----------
  let currentStage = -1;
  let tickTimer = null;
  let hiddenAt = null;
  let wakeLock = null;

  function renderPicker() {
    let html = '';
    PLANTS.forEach((p) => {
      html += `<button class="seed-btn" role="radio" aria-checked="${state.selected === p.id}" data-id="${p.id}">` +
        `${drawPlant(p.id, 4, { still: true })}<span>${p.name}</span></button>`;
    });
    html += `<button class="seed-btn" role="radio" aria-checked="${state.selected === 'random'}" data-id="random">` +
      `<div class="dice">🎲</div><span>Überraschung</span></button>`;
    el.picker.innerHTML = html;
  }

  el.picker.addEventListener('click', (e) => {
    const b = e.target.closest('.seed-btn');
    if (!b || state.running) return;
    state.selected = b.dataset.id;
    save();
    renderPicker();
    renderIdle();
  });

  function renderIdle() {
    el.stageCard.classList.remove('withered');
    const id = state.selected === 'random' ? null : state.selected;
    if (id) {
      const p = PLANTS.find((x) => x.id === id);
      el.stage.innerHTML = drawPlant(id, 4, { mood: 'happy' });
      el.bubble.textContent = `${p.name}: ${p.motto}`;
      el.label.textContent = 'Das wird aus deinem Samen';
    } else {
      el.stage.innerHTML = drawPlant('kaktus', 0, { mood: 'happy' });
      el.bubble.textContent = 'Was da wohl wächst? Lass dich überraschen!';
      el.label.textContent = 'Geheimer Samen';
    }
    el.time.textContent = fmtTime(DURATION_MS);
    el.vine.style.width = '0%';
    el.pickerWrap.classList.remove('hidden');
    el.start.classList.remove('hidden');
    el.quit.classList.add('hidden');
    el.hint.textContent = '⚠️ Wenn du die App schließt oder verlässt, verwelkt deine Pflanze!';
    document.title = 'Lerngarten';
    currentStage = -1;
  }

  function renderRunning(force) {
    const r = state.running;
    const elapsed = Date.now() - r.startedAt;
    const progress = Math.min(1, elapsed / r.duration);
    el.time.textContent = fmtTime(r.duration - elapsed);
    el.vine.style.width = (progress * 100).toFixed(2) + '%';
    document.title = `${fmtTime(r.duration - elapsed)} · Lerngarten`;

    const st = Math.min(stageFor(progress), 3);
    if (st !== currentStage || force) {
      const grew = currentStage !== -1 && st > currentStage;
      currentStage = st;
      el.stage.innerHTML = drawPlant(r.plant, st);
      el.label.textContent = STAGES[st].label;
      say(pick(STAGES[st].talk));
      if (grew) {
        el.stage.classList.remove('grow');
        void el.stage.offsetWidth;
        el.stage.classList.add('grow');
        toast('🌱 Deine Pflanze ist gewachsen!');
        chime([660, 880]);
      }
    }
    if (elapsed >= r.duration) complete();
  }

  function say(text) {
    el.bubble.textContent = text;
    el.bubble.classList.remove('pop');
    void el.bubble.offsetWidth;
    el.bubble.classList.add('pop');
  }

  function showRunningUI() {
    el.pickerWrap.classList.add('hidden');
    el.start.classList.add('hidden');
    el.quit.classList.remove('hidden');
    el.stageCard.classList.remove('withered');
    el.hint.textContent = '📵 Bleib in der App – sonst verwelkt deine Pflanze!';
  }

  function start() {
    unlockAudio();
    const plant = state.selected === 'random' ? pick(PLANTS).id : state.selected;
    state.running = { plant, startedAt: Date.now(), duration: DURATION_MS, secret: state.selected === 'random' };
    save();
    currentStage = -1;
    showRunningUI();
    renderRunning(true);
    tickTimer = setInterval(() => renderRunning(false), 250);
    requestWakeLock();
    switchView('learn');
  }

  function stopTicking() {
    clearInterval(tickTimer);
    tickTimer = null;
    releaseWakeLock();
    el.quit.classList.add('hidden');
    el.hint.textContent = '';
  }

  function complete() {
    const r = state.running;
    stopTicking();
    state.garden.push({ plant: r.plant, finishedAt: Date.now(), minutes: Math.round(r.duration / 60000) });
    state.running = null;
    save();
    el.stage.innerHTML = drawPlant(r.plant, 4);
    el.stage.classList.remove('grow'); void el.stage.offsetWidth; el.stage.classList.add('grow');
    el.label.textContent = STAGES[4].label;
    el.time.textContent = '00:00';
    el.vine.style.width = '100%';
    say(STAGES[4].talk[0]);
    document.title = '🌸 Geschafft! · Lerngarten';
    confetti();
    chime([523, 659, 784, 1047]);
    const name = plantName(r.plant);
    modal({
      plant: drawPlant(r.plant, 4),
      title: 'Geschafft! 🎉',
      text: `Du hast eine Stunde gelernt. Dein${r.plant === 'monstera' || r.plant === 'strelitzie' || r.plant === 'gluecksfeder' ? 'e' : ''} ${name} zieht jetzt ins Gartenhaus ein!`,
      actions: [
        { label: 'Zum Gartenhaus 🏡', cls: 'btn-green', fn: () => { switchView('garden'); renderIdle(); } },
        { label: 'Nochmal!', cls: 'btn-white', fn: () => renderIdle() }
      ]
    });
    renderGarden();
  }

  function wither(reason) {
    const r = state.running;
    if (!r) return;
    stopTicking();
    const minutesDone = Math.floor((Math.min(Date.now(), r.startedAt + r.duration) - r.startedAt) / 60000);
    state.compost.push({ plant: r.plant, at: Date.now(), minutes: minutesDone });
    state.running = null;
    save();
    el.stageCard.classList.add('withered');
    el.stage.innerHTML = drawPlant(r.plant, 0, { withered: true });
    el.label.textContent = 'Verwelkt';
    say('Oh nein… ich bin verwelkt. 🥀');
    document.title = 'Lerngarten';
    const texts = {
      quit: 'Du hast aufgegeben. Beim nächsten Mal schaffst du die Stunde bestimmt!',
      left: 'Du hast die App verlassen – deine Pflanze ist verwelkt. Bleib beim nächsten Mal dran!',
      closed: 'Die App wurde während der Lernzeit geschlossen – deine Pflanze ist leider verwelkt.'
    };
    modal({
      plant: drawPlant(r.plant, 0, { withered: true }),
      title: 'Verwelkt 🥀',
      text: texts[reason] || texts.left,
      actions: [{ label: 'Neuer Versuch 🌱', cls: 'btn-green', fn: () => renderIdle() }]
    });
    renderGarden();
  }

  el.start.addEventListener('click', start);
  el.quit.addEventListener('click', () => {
    modal({
      plant: state.running ? drawPlant(state.running.plant, currentStage, { mood: 'sad' }) : '',
      title: 'Wirklich aufgeben?',
      text: 'Wenn du jetzt aufhörst, verwelkt deine Pflanze.',
      actions: [
        { label: 'Weiterlernen 💪', cls: 'btn-green', fn: () => {} },
        { label: 'Aufgeben', cls: 'btn-white', fn: () => wither('quit') }
      ]
    });
  });

  // ---------- App verlassen / schließen ----------
  document.addEventListener('visibilitychange', () => {
    if (!state.running) return;
    if (document.hidden) {
      hiddenAt = Date.now();
      state.running.hiddenAt = hiddenAt;
      save();
    } else {
      const away = hiddenAt ? Date.now() - hiddenAt : 0;
      hiddenAt = null;
      if (state.running) { delete state.running.hiddenAt; save(); }
      if (away > GRACE_MS) {
        wither('left');
      } else {
        requestWakeLock();
        if (away > 0) toast('Puh, gerade noch rechtzeitig zurück! 😅');
      }
    }
  });

  // Beim Schließen/Neuladen warnt der Browser, falls gerade gelernt wird.
  window.addEventListener('beforeunload', (e) => {
    if (state.running) { e.preventDefault(); e.returnValue = ''; }
  });

  // ---------- Bildschirm wach halten ----------
  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator && state.running && !document.hidden) {
        wakeLock = await navigator.wakeLock.request('screen');
      }
    } catch (e) { /* nicht unterstützt */ }
  }
  function releaseWakeLock() {
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  }

  // ---------- Gartenhaus ----------
  function renderGarden() {
    const totalMin = state.garden.reduce((a, g) => a + (g.minutes || 60), 0);
    const today = new Date().toDateString();
    const todayCount = state.garden.filter((g) => new Date(g.finishedAt).toDateString() === today).length;
    const kinds = new Set(state.garden.map((g) => g.plant)).size;
    el.stats.innerHTML = [
      ['🪴', state.garden.length, 'Pflanzen'],
      totalMin < 60
        ? ['⏱️', totalMin, 'Minuten gelernt']
        : ['⏱️', (totalMin / 60).toLocaleString('de-DE', { maximumFractionDigits: 1 }), 'Stunden gelernt'],
      ['☀️', todayCount, 'heute'],
      ['📖', `${kinds}/${PLANTS.length}`, 'Arten entdeckt']
    ].map(([i, v, l]) => `<div class="stat"><span class="ico">${i}</span><div><b>${v}</b><small>${l}</small></div></div>`).join('');

    el.album.innerHTML = PLANTS.map((p) => {
      const n = state.garden.filter((g) => g.plant === p.id).length;
      return `<div class="album-item ${n ? '' : 'locked'}">` +
        (n ? `<div class="badge">${n}</div>` : '') +
        drawPlant(p.id, 4, { still: true }) +
        `<div class="nm">${n ? p.name : '???'}</div></div>`;
    }).join('');

    if (!state.garden.length) {
      el.shelves.innerHTML = `<div class="empty"><span class="big">🪹</span>Deine Regale sind noch leer.<br>Lerne eine Stunde, um deine erste Pflanze zu bekommen!</div>` +
        `<div class="shelf"><div class="shelf-row"></div><div class="shelf-board"></div></div>`;
    } else {
      const items = state.garden.map((g, i) => ({ ...g, i })).reverse();
      let html = '';
      for (let r = 0; r < items.length; r += 4) {
        html += `<div class="shelf"><div class="shelf-row">`;
        items.slice(r, r + 4).forEach((g) => {
          html += `<button class="shelf-plant" data-i="${g.i}" title="${plantName(g.plant)}">${drawPlant(g.plant, 4, { still: true })}<span class="date">${fmtDate(g.finishedAt)}</span></button>`;
        });
        html += `</div><div class="shelf-board"></div></div>`;
      }
      el.shelves.innerHTML = html;
    }

    const c = state.compost.length;
    el.compost.innerHTML = `<span class="pile">🥀</span><p>${c === 0
      ? 'Komposthaufen: leer – noch keine Pflanze verwelkt. Stark!'
      : `Komposthaufen: ${c} verwelkte Pflanze${c === 1 ? '' : 'n'}. Daraus wird guter Dünger!`}</p>`;
  }

  el.shelves.addEventListener('click', (e) => {
    const b = e.target.closest('.shelf-plant');
    if (!b) return;
    const g = state.garden[+b.dataset.i];
    const p = PLANTS.find((x) => x.id === g.plant);
    const d = new Date(g.finishedAt);
    modal({
      plant: drawPlant(g.plant, 4),
      title: p.name,
      text: `${p.motto} Gewachsen am ${d.toLocaleDateString('de-DE')} um ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr.`,
      actions: [{ label: 'Schön! 💚', cls: 'btn-green', fn: () => {} }]
    });
  });

  // ---------- Navigation ----------
  function switchView(name) {
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + name));
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.view === name));
    if (name === 'garden') renderGarden();
    window.scrollTo({ top: 0 });
  }
  document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => switchView(t.dataset.view)));

  // ---------- Dialog, Toast, Konfetti, Sound ----------
  function modal({ plant, title, text, actions }) {
    el.modalPlant.innerHTML = plant || '';
    el.modalTitle.textContent = title;
    el.modalText.textContent = text;
    el.modalActions.innerHTML = '';
    actions.forEach((a) => {
      const b = document.createElement('button');
      b.className = `btn btn-small ${a.cls || ''}`;
      b.textContent = a.label;
      b.addEventListener('click', () => { el.modal.classList.add('hidden'); a.fn(); });
      el.modalActions.appendChild(b);
    });
    el.modal.classList.remove('hidden');
  }

  let toastTimer;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    el.toast.style.animation = 'none'; void el.toast.offsetWidth; el.toast.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 2600);
  }

  function confetti() {
    const bits = ['🌸', '🍀', '🌼', '✨', '🌿', '🌺', '⭐'];
    for (let i = 0; i < 40; i++) {
      const s = document.createElement('i');
      s.textContent = pick(bits);
      s.style.left = Math.random() * 100 + 'vw';
      s.style.animationDuration = 2.5 + Math.random() * 2.5 + 's';
      s.style.animationDelay = Math.random() * 0.8 + 's';
      s.style.fontSize = 18 + Math.random() * 18 + 'px';
      el.confetti.appendChild(s);
      setTimeout(() => s.remove(), 6000);
    }
  }

  let audioCtx;
  function unlockAudio() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) { /* kein Audio */ }
  }
  function chime(freqs) {
    if (!audioCtx) return;
    const t0 = audioCtx.currentTime;
    freqs.forEach((f, i) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      const t = t0 + i * 0.12;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(g).connect(audioCtx.destination);
      o.start(t);
      o.stop(t + 0.55);
    });
  }

  // ---------- Start ----------
  renderPicker();
  renderGarden();
  if (state.running) {
    // Eine laufende Session beim Öffnen heißt: Die App wurde zwischendurch geschlossen.
    renderIdle();
    wither('closed');
  } else {
    renderIdle();
  }

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
