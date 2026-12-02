/* Lerngarten – App-Logik */
(function () {
  const { PLANTS, POTS, drawPlant, drawPot } = window.Lerngarten;

  // ---------- Einstellungen ----------
  const params = new URLSearchParams(location.search);
  // Zum Ausprobieren: Mit ?test dauert jede „Minute" nur 1 Sekunde.
  const MS_PER_MIN = params.has('test') ? 1000 : 60 * 1000;
  // Wählbare Lernzeiten in Minuten
  const DURATIONS = [10, 15, 20, 25, 30, 45, 60, 75, 90, 120];
  // Kurze Schonfrist, z.B. wenn man versehentlich die Benachrichtigungen herunterzieht
  const GRACE_MS = 10 * 1000;
  // 1 Münze pro Lernminute, dazu ein Bonus für jede neu entdeckte Art
  const COINS_PER_MIN = 1;
  const DISCOVERY_BONUS = 25;
  const STORE_KEY = 'lerngarten-v1';

  // Wachstumsstufen: Anteil der Zeit, ab dem die Stufe erreicht ist
  const STAGES = [
    { at: 0, label: 'Samen', talk: ['Zzz… gieß mich mit Konzentration!', 'Pssst… ich schlafe noch.'] },
    { at: 0.15, label: 'Keimling', talk: ['Huch, ich bin wach! Weiter so!', 'Ich spüre dein Wissen wachsen!'] },
    { at: 0.4, label: 'Jungpflanze', talk: ['Ich werde größer! Du machst das super!', 'Mehr davon, bitte!'] },
    { at: 0.7, label: 'Kräftig gewachsen', talk: ['Fast geschafft – bleib dran!', 'Schau, wie groß ich bin!'] },
    { at: 1, label: 'Prachtexemplar!', talk: ['Juhuuu! Ab ins Gartenhaus!'] }
  ];

  // Weibliche Pflanzennamen (für „deine/eine" statt „dein/einen")
  const FEMININE = ['gluecksfeder', 'strelitzie', 'monstera', 'aloe', 'orchidee', 'tulpe', 'fliegenfalle'];

  // ---------- Speicher ----------
  function defaultState() {
    return { selected: 'kaktus', duration: 60, coins: 0, pots: ['terrakotta'], garden: [], compost: [], running: null };
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && typeof s === 'object') return Object.assign(defaultState(), s);
    } catch (e) { /* ignorieren */ }
    return defaultState();
  }
  function save() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }

  const state = load();
  if (!DURATIONS.includes(state.duration)) state.duration = 60;
  if (!state.pots.includes('terrakotta')) state.pots.unshift('terrakotta');

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);
  const el = {
    stage: $('plant-stage'), stageCard: document.querySelector('.stage-card'),
    label: $('stage-label'), bubble: $('bubble'), time: $('time'), vine: $('vine-fill'),
    durationBox: $('duration'), durMinus: $('dur-minus'), durPlus: $('dur-plus'), durValue: $('dur-value'), reward: $('reward'),
    picker: $('picker'), pickerWrap: $('picker-wrap'), start: $('btn-start'), quit: $('btn-quit'),
    hint: $('hint'), modal: $('modal'), modalPlant: $('modal-plant'), modalTitle: $('modal-title'),
    modalText: $('modal-text'), modalExtra: $('modal-extra'), modalActions: $('modal-actions'),
    toast: $('toast'), confetti: $('confetti'), coins: $('coins'), coinCount: $('coin-count'),
    stats: $('stats'), album: $('album'), shelves: $('shelves'), compost: $('compost'), shop: $('shop')
  };

  const plantById = (id) => PLANTS.find((p) => p.id === id) || PLANTS[0];
  const plantName = (id) => plantById(id).name;
  const potById = (id) => POTS.find((p) => p.id === id) || POTS[0];
  const isFem = (id) => FEMININE.includes(id);
  const discovered = (id) => state.garden.some((g) => g.plant === id);
  const pad = (n) => String(n).padStart(2, '0');
  const fmtTime = (ms) => {
    const t = Math.max(0, Math.ceil(ms / 1000));
    if (t <= 3600) return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
    return `${Math.floor(t / 3600)}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`;
  };
  const fmtDuration = (min) => (min >= 60 && min % 60 === 0 ? `${min / 60} Std` : min > 60 ? `${Math.floor(min / 60)} Std ${min % 60}` : `${min} Min`);
  const fmtDate = (ts) => new Date(ts).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' });
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function stageFor(progress) {
    let s = 0;
    STAGES.forEach((st, i) => { if (progress >= st.at) s = i; });
    return s;
  }

  // ---------- Münzen ----------
  function renderCoins(bump) {
    el.coinCount.textContent = state.coins;
    if (bump) {
      el.coins.classList.remove('bump'); void el.coins.offsetWidth; el.coins.classList.add('bump');
    }
  }

  // ---------- Lernzeit ----------
  function renderDuration() {
    const i = DURATIONS.indexOf(state.duration);
    el.durValue.textContent = fmtDuration(state.duration);
    el.reward.textContent = `+${state.duration * COINS_PER_MIN}`;
    el.durMinus.disabled = i <= 0;
    el.durPlus.disabled = i >= DURATIONS.length - 1;
    if (!state.running) el.time.textContent = fmtTime(state.duration * MS_PER_MIN);
  }
  function stepDuration(dir) {
    if (state.running) return;
    const i = DURATIONS.indexOf(state.duration);
    state.duration = DURATIONS[Math.max(0, Math.min(DURATIONS.length - 1, i + dir))];
    save();
    renderDuration();
  }
  el.durMinus.addEventListener('click', () => stepDuration(-1));
  el.durPlus.addEventListener('click', () => stepDuration(1));

  // ---------- Lernen-Ansicht ----------
  let currentStage = -1;
  let tickTimer = null;
  let hiddenAt = null;
  let wakeLock = null;

  function renderPicker() {
    let html = '';
    PLANTS.forEach((p) => {
      const known = discovered(p.id);
      html += `<button class="seed-btn ${known ? '' : 'unknown'}" role="radio" aria-checked="${state.selected === p.id}" data-id="${p.id}">` +
        `${drawPlant(p.id, 4, { still: true, hide: !known, mood: known ? 'joy' : 'sleep' })}<span>${known ? p.name : '???'}</span></button>`;
    });
    html += `<button class="seed-btn" role="radio" aria-checked="${state.selected === 'random'}" data-id="random">` +
      `<div class="dice">🎲</div><span>Zufall</span></button>`;
    el.picker.innerHTML = html;
  }

  el.picker.addEventListener('click', (e) => {
    const b = e.target.closest('.seed-btn');
    if (!b || state.running) return;
    state.selected = b.dataset.id;
    save();
    el.picker.querySelectorAll('.seed-btn').forEach((x) => x.setAttribute('aria-checked', x === b));
    renderIdle();
  });

  function renderIdle() {
    el.stageCard.classList.remove('withered');
    const id = state.selected === 'random' ? null : state.selected;
    if (id && discovered(id)) {
      const p = plantById(id);
      el.stage.innerHTML = drawPlant(id, 4, { mood: 'happy' });
      el.bubble.textContent = `${p.name}: ${p.motto}`;
      el.label.textContent = 'Das wird aus deinem Samen';
    } else if (id) {
      el.stage.innerHTML = drawPlant(id, 4, { mood: 'sleep', hide: true });
      el.bubble.textContent = 'Wer bin ich wohl? Lerne, um mich zu entdecken!';
      el.label.textContent = 'Noch unentdeckt';
    } else {
      el.stage.innerHTML = drawPlant('kaktus', 0, { mood: 'happy' });
      el.bubble.textContent = 'Was da wohl wächst? Lass dich überraschen!';
      el.label.textContent = 'Geheimer Samen';
    }
    el.vine.style.width = '0%';
    el.durationBox.classList.remove('hidden');
    el.pickerWrap.classList.remove('hidden');
    el.start.classList.remove('hidden');
    el.quit.classList.add('hidden');
    el.hint.textContent = '⚠️ Wenn du die App schließt oder verlässt, verwelkt deine Pflanze!';
    document.title = 'Lerngarten';
    currentStage = -1;
    renderDuration();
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
      // Unentdeckte Pflanzen wachsen grau – Farbe gibt's erst, wenn sie fertig sind.
      el.stage.innerHTML = drawPlant(r.plant, st, { grey: !discovered(r.plant) });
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
    el.durationBox.classList.add('hidden');
    el.pickerWrap.classList.add('hidden');
    el.start.classList.add('hidden');
    el.quit.classList.remove('hidden');
    el.stageCard.classList.remove('withered');
    el.hint.textContent = '📵 Bleib in der App – sonst verwelkt deine Pflanze!';
  }

  function start() {
    unlockAudio();
    const plant = state.selected === 'random' ? pick(PLANTS).id : state.selected;
    state.running = {
      plant, startedAt: Date.now(), minutes: state.duration, duration: state.duration * MS_PER_MIN
    };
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
    const isNew = !discovered(r.plant);
    const earned = r.minutes * COINS_PER_MIN + (isNew ? DISCOVERY_BONUS : 0);
    state.garden.push({ plant: r.plant, finishedAt: Date.now(), minutes: r.minutes, pot: 'terrakotta' });
    state.coins += earned;
    state.running = null;
    save();
    renderCoins(true);
    renderPicker();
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
    const fem = isFem(r.plant);
    const coinsText = `+${r.minutes * COINS_PER_MIN} 🪙` + (isNew ? ` und +${DISCOVERY_BONUS} 🪙 Entdeckerbonus` : '');
    modal({
      plant: drawPlant(r.plant, 4),
      title: isNew ? 'Neue Art entdeckt! 🌟' : 'Geschafft! 🎉',
      text: isNew
        ? `Du hast ${fmtDuration(r.minutes)} gelernt und ${fem ? 'eine' : 'einen'} ${name} entdeckt! ${coinsText}.`
        : `Du hast ${fmtDuration(r.minutes)} gelernt. Dein${fem ? 'e' : ''} ${name} zieht ins Gartenhaus ein! ${coinsText}.`,
      actions: [
        { label: 'Zum Gartenhaus 🏡', cls: 'btn-green', fn: () => { switchView('garden'); renderIdle(); } },
        { label: 'Nochmal!', cls: 'btn-white', fn: () => renderIdle() }
      ]
    });
    renderGarden();
    renderShop();
  }

  function wither(reason) {
    const r = state.running;
    if (!r) return;
    stopTicking();
    const minutesDone = Math.floor((Math.min(Date.now(), r.startedAt + r.duration) - r.startedAt) / MS_PER_MIN);
    state.compost.push({ plant: r.plant, at: Date.now(), minutes: minutesDone });
    state.running = null;
    save();
    el.stageCard.classList.add('withered');
    el.stage.innerHTML = drawPlant(r.plant, 0, { withered: true });
    el.label.textContent = 'Verwelkt';
    say('Oh nein… ich bin verwelkt. 🥀');
    document.title = 'Lerngarten';
    const texts = {
      quit: 'Du hast aufgegeben. Beim nächsten Mal schaffst du es bestimmt!',
      left: 'Du hast die App verlassen – deine Pflanze ist verwelkt. Bleib beim nächsten Mal dran!',
      closed: 'Die App wurde während der Lernzeit geschlossen – deine Pflanze ist leider verwelkt.'
    };
    modal({
      plant: drawPlant(r.plant, 0, { withered: true }),
      title: 'Verwelkt 🥀',
      text: (texts[reason] || texts.left) + ' Keine Münzen diesmal.',
      actions: [{ label: 'Neuer Versuch 🌱', cls: 'btn-green', fn: () => renderIdle() }]
    });
    renderGarden();
  }

  el.start.addEventListener('click', start);
  el.quit.addEventListener('click', () => {
    const r = state.running;
    modal({
      plant: r ? drawPlant(r.plant, currentStage, { mood: 'sad', grey: !discovered(r.plant) }) : '',
      title: 'Wirklich aufgeben?',
      text: 'Wenn du jetzt aufhörst, verwelkt deine Pflanze und du bekommst keine Münzen.',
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
        drawPlant(p.id, 4, { still: true, hide: !n, mood: n ? 'joy' : 'sleep' }) +
        `<div class="nm">${n ? p.name : '???'}</div></div>`;
    }).join('');

    if (!state.garden.length) {
      el.shelves.innerHTML = `<div class="empty"><span class="big">🪹</span>Deine Regale sind noch leer.<br>Lerne, um deine erste Pflanze zu bekommen!</div>` +
        `<div class="shelf"><div class="shelf-row"></div><div class="shelf-board"></div></div>`;
    } else {
      const items = state.garden.map((g, i) => ({ ...g, i })).reverse();
      let html = '<p class="tip">Tipp: Tippe auf eine Pflanze, um ihr einen anderen Topf zu geben.</p>';
      for (let r = 0; r < items.length; r += 4) {
        html += `<div class="shelf"><div class="shelf-row">`;
        items.slice(r, r + 4).forEach((g) => {
          html += `<button class="shelf-plant" data-i="${g.i}" title="${plantName(g.plant)}">${drawPlant(g.plant, 4, { still: true, pot: g.pot })}<span class="date">${fmtDate(g.finishedAt)}</span></button>`;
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

  // Pflanze im Regal antippen → Details + Topf wechseln
  function openPlantDetails(i) {
    const g = state.garden[i];
    const p = plantById(g.plant);
    const d = new Date(g.finishedAt);
    const potsHtml = () => `<div class="pot-choose-title">Topf wählen</div><div class="pot-choose">` +
      state.pots.map((id) => `<button class="pot-opt" data-pot="${id}" aria-pressed="${(g.pot || 'terrakotta') === id}" title="${potById(id).name}">${drawPot(id, 'happy')}</button>`).join('') +
      `</div>` + (state.pots.length < 2 ? `<p class="tip">Im Laden 🛒 kannst du mit deinen Münzen neue Töpfe kaufen!</p>` : '');
    modal({
      plant: drawPlant(g.plant, 4, { pot: g.pot }),
      title: p.name,
      text: `${p.motto} Gewachsen am ${d.toLocaleDateString('de-DE')} um ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr (${fmtDuration(g.minutes || 60)} gelernt).`,
      extra: potsHtml(),
      actions: [{ label: 'Fertig 💚', cls: 'btn-green', fn: () => {} }]
    });
    el.modalExtra.onclick = (e) => {
      const b = e.target.closest('.pot-opt');
      if (!b) return;
      g.pot = b.dataset.pot;
      save();
      el.modalPlant.innerHTML = drawPlant(g.plant, 4, { pot: g.pot });
      el.modalExtra.querySelectorAll('.pot-opt').forEach((x) => x.setAttribute('aria-pressed', x === b));
      renderGarden();
    };
  }

  el.shelves.addEventListener('click', (e) => {
    const b = e.target.closest('.shelf-plant');
    if (b) openPlantDetails(+b.dataset.i);
  });

  // ---------- Laden ----------
  function renderShop() {
    el.shop.innerHTML = POTS.map((pt) => {
      const owned = state.pots.includes(pt.id);
      const afford = state.coins >= pt.price;
      let btn;
      if (owned) btn = `<div class="owned">✓ Gehört dir</div>`;
      else btn = `<button class="btn btn-small buy ${afford ? 'btn-go-small' : 'btn-locked'}" data-pot="${pt.id}" ${afford ? '' : 'aria-disabled="true"'}>🪙 ${pt.price}</button>`;
      return `<div class="shop-item ${owned ? 'is-owned' : ''}">${drawPot(pt.id, owned ? 'happy' : 'sleep')}<div class="nm">${pt.name}</div>${btn}</div>`;
    }).join('');
  }

  el.shop.addEventListener('click', (e) => {
    const b = e.target.closest('.buy');
    if (!b) return;
    const pt = potById(b.dataset.pot);
    if (state.coins < pt.price) {
      toast(`Dir fehlen noch ${pt.price - state.coins} 🪙 – weiterlernen!`);
      return;
    }
    modal({
      plant: drawPot(pt.id, 'joy'),
      title: `${pt.name} kaufen?`,
      text: `Der Topf kostet ${pt.price} 🪙. Du hast ${state.coins} 🪙.`,
      actions: [
        {
          label: 'Kaufen! 🛒', cls: 'btn-green', fn: () => {
            unlockAudio();
            state.coins -= pt.price;
            state.pots.push(pt.id);
            save();
            renderCoins(true);
            renderShop();
            chime([784, 988, 1175]);
            toast(`Neuer Topf: ${pt.name}! 🎉`);
          }
        },
        { label: 'Lieber nicht', cls: 'btn-white', fn: () => {} }
      ]
    });
  });

  // ---------- Navigation ----------
  function switchView(name) {
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + name));
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.view === name));
    if (name === 'garden') renderGarden();
    if (name === 'shop') renderShop();
    window.scrollTo({ top: 0 });
  }
  document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => switchView(t.dataset.view)));
  el.coins.addEventListener('click', () => { if (!state.running) switchView('shop'); });

  // ---------- Dialog, Toast, Konfetti, Sound ----------
  function modal({ plant, title, text, actions, extra }) {
    el.modalPlant.innerHTML = plant || '';
    el.modalTitle.textContent = title;
    el.modalText.textContent = text;
    el.modalExtra.innerHTML = extra || '';
    el.modalExtra.onclick = null;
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
    const bits = ['🌸', '🍀', '🌼', '✨', '🌿', '🌺', '⭐', '🪙'];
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
  renderCoins();
  renderPicker();
  renderGarden();
  renderShop();
  renderIdle();
  if (state.running) {
    // Eine laufende Session beim Öffnen heißt: Die App wurde zwischendurch geschlossen.
    wither('closed');
  }

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
