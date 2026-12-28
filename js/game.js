/* Golf Challenge — game loop, physics, controls and UI. */
(function () {
  'use strict';

  const COURSE = window.GOLF_COURSE;
  const R = window.GOLF_RENDER;
  const Sound = window.GOLF_SOUND;
  const HOLES = COURSE.HOLES;
  const PX_PER_YARD = COURSE.PX_PER_YARD;
  const TOTAL_PAR = COURSE.TOTAL_PAR;
  const TOTAL_YARDS = COURSE.TOTAL_YARDS;
  const T = R.T, TAU = R.TAU, WORLD_W = R.WORLD_W, WORLD_H = R.WORLD_H;
  const clamp = R.clamp, lerp = R.lerp, mulberry32 = R.mulberry32;

  const CHARGE_MS = 1150;
  const CUP_CAPTURE = 14.5;
  const CUP_SPEED = 290;
  const BALL_R = 7;
  const AIM_RATE = 1.75;
  const BEST_KEY = 'golf-challenge:best:v1';
  const MUTE_KEY = 'golf-challenge:muted:v1';

  const LIES = {
    [T.ROUGH]:   { key: 'rough',   label: 'ROUGH',   friction: 255, power: 0.88, acc: 2.2, note: 'Thick rough · less power & control' },
    [T.FAIRWAY]: { key: 'fairway', label: 'FAIRWAY', friction: 150, power: 1.00, acc: 1.0, note: 'Clean lie · full power & control' },
    [T.FRINGE]:  { key: 'fringe',  label: 'FRINGE',  friction: 135, power: 1.00, acc: 0.8, note: 'Fringe · smooth, true roll' },
    [T.GREEN]:   { key: 'green',   label: 'GREEN',   friction: 85,  power: 1.00, acc: 0.5, note: 'Putting surface · true roll' },
    [T.SAND]:    { key: 'sand',    label: 'BUNKER',  friction: 430, power: 0.72, acc: 2.6, note: 'Bunker · escapes need extra club' },
    [T.WATER]:   { key: 'water',   label: 'WATER',   friction: 430, power: 0.50, acc: 3.0, note: 'Water hazard' },
    [T.TEE]:     { key: 'tee',     label: 'TEE BOX', friction: 150, power: 1.00, acc: 1.0, note: 'Clean lie · full power & control' }
  };

  const CLUBS = [
    { id: 'driver', name: 'Driver', speed: 390, flight: 1.20, drag: 0.32, grip: 0.36, peak: 48, spread: 0.011, key: '1' },
    { id: 'iron',   name: 'Iron',   speed: 330, flight: 1.00, drag: 0.30, grip: 0.42, peak: 39, spread: 0.014, key: '2' },
    { id: 'wedge',  name: 'Wedge',  speed: 225, flight: 0.82, drag: 0.34, grip: 0.55, peak: 44, spread: 0.017, key: '3' },
    { id: 'putter', name: 'Putter', speed: 160, flight: 0.06, drag: 0.25, grip: 0.92, peak: 0,  spread: 0.006, key: '4' }
  ];

  const $ = function (id) { return document.getElementById(id); };
  const dom = {};
  [
    'course', 'titleScreen', 'titleSound', 'titleSoundIcon', 'btnTeeOff', 'btnHowToTitle',
    'titleYards', 'titleBest', 'courseYards', 'courseHoles', 'hud', 'topbar', 'brandChip',
    'hudHole', 'hudPar', 'hudHoleName', 'hudPinDist', 'hudWind', 'windChip', 'windArrow',
    'hudScore', 'scoreChip', 'btnCard', 'btnPause', 'hintBar', 'hintText', 'hintIcon',
    'holeIntro', 'introKicker', 'introName', 'introMeta', 'shotToast', 'dock', 'clubButtons',
    'powerPct', 'powerFill', 'liePill', 'powerBar', 'hudLieNote', 'hudClubInfo', 'aimLeft',
    'aimRight', 'swingBtn', 'resultOverlay', 'resultCard', 'modalOverlay', 'modalCard',
    'modalClose', 'modalContent'
  ].forEach(function (id) { dom[id] = $(id); });
  dom.topbar = dom.topbar || document.querySelector('.topbar');
  dom.dock = dom.dock || document.querySelector('.dock');
  dom.scoreChip = dom.hudScore.parentElement;
  dom.ctx = dom.course.getContext('2d');

  const coarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    screen: 'title',
    phase: 'ready',
    modal: null,
    modalReturn: null,
    resultOpen: false,
    holeIndex: 0,
    rt: null,
    strokes: 0,
    scores: new Array(HOLES.length).fill(null),
    clubIndex: 0,
    currentLie: T.TEE,
    aimAngle: 0,
    power: 0,
    chargeStart: 0,
    chargeSource: null,
    pointerId: null,
    ball: { x: 0, y: 0, vx: 0, vy: 0, air: false, z: 0, flight: 0, flightT: 0, drag: 0, grip: 0, peak: 0, restT: 0, lastSafe: { x: 0, y: 0 }, trailT: 0 },
    wind: { deg: 0, mph: 0, ax: 0, ay: 0 },
    time: 0,
    shotCount: 0,
    hintDismissed: false,
    trail: [],
    particles: [],
    best: null,
    muted: false,
    keys: { left: false, right: false },
    aimHold: 0,
    aimHoldTimer: null,
    aimHoldInterval: null,
    lastTreeSfx: -10,
    lastBounceSfx: -10,
    holedAt: 0,
    introTimer: 0,
    toastTimer: 0,
    resultTimer: 0,
    lastTrailX: 0,
    lastTrailY: 0
  };

  const cam = { x: 640, y: 400, zoom: 1, ox: 0, oy: 0, init: false };
  const layout = { top: 80, bottom: 500, w: innerWidth, h: innerHeight, dpr: 1 };
  const view = { w: innerWidth, h: innerHeight, dpr: 1, portrait: false };

  /* ───────────── Small helpers ───────────── */

  function formatToPar(n) { return n === 0 ? 'E' : (n > 0 ? '+' + n : String(n)); }
  function formatYards(n) { return Math.round(n).toLocaleString('en-US'); }
  function distToPin() { return Math.hypot(state.rt.def.cup.x - state.ball.x, state.rt.def.cup.y - state.ball.y); }
  function pinLabel(px) {
    const yds = px / PX_PER_YARD;
    if (yds < 1.2) return 'On the pin';
    if (yds < 20) return Math.max(1, Math.round(yds * 3)) + ' ft to pin';
    return Math.round(yds) + ' yds to pin';
  }
  function scoreDiffClass(d) { return d < 0 ? 'under' : d > 0 ? 'over' : 'par'; }
  function lieKeyAt(x, y) { return (LIES[R.terrainAtRt(state.rt, x, y)] || LIES[T.ROUGH]).key; }
  function progress() {
    let strokes = 0, par = 0, played = 0;
    for (let i = 0; i < HOLES.length; i++) {
      if (state.scores[i] != null) { strokes += state.scores[i]; par += HOLES[i].par; played++; }
    }
    return { strokes: strokes, par: par, toPar: strokes - par, played: played };
  }
  function isBlocked() {
    return state.modal !== null || state.screen !== 'play' || state.phase === 'holed' || state.resultOpen;
  }
  function isPortrait() { return innerHeight > innerWidth * 1.02; }

  /* ───────────── Club physics helpers ───────────── */

  function shotFactor(p) { return 0.26 + 0.74 * p; }

  function fullDistance(club, lie) {
    const speed = club.speed * lie.power;
    const e = Math.exp(-club.drag * club.flight);
    const carry = speed * (1 - e) / club.drag;
    let vLand = speed * e * club.grip;
    if (club.id === 'putter') vLand = speed * e * club.grip;
    return carry + vLand * vLand / (2 * lie.friction);
  }

  CLUBS.forEach(function (c) {
    const base = fullDistance(c, LIES[T.FAIRWAY]);
    c.yds = Math.round(base / PX_PER_YARD);
  });

  function estimateDistance(club, p, lie, angle) {
    const f = shotFactor(p);
    const speed = club.speed * f * lie.power;
    const e = Math.exp(-club.drag * club.flight);
    const carry = speed * (1 - e) / club.drag;
    const vLand = speed * e * club.grip;
    if (club.id === 'putter') return Math.min(960, carry + vLand * vLand / (2 * lie.friction));
    const along = state.wind.ax * Math.cos(angle) + state.wind.ay * Math.sin(angle);
    const carryW = carry + 0.5 * along * club.flight * club.flight;
    const tx = clamp(state.ball.x + Math.cos(angle) * carryW, 0, WORLD_W - 1);
    const ty = clamp(state.ball.y + Math.sin(angle) * carryW, 0, WORLD_H - 1);
    const lid = R.terrainAtRt(state.rt, tx, ty);
    if (lid === T.WATER) return Math.min(960, carryW);
    const fric = (LIES[lid] || LIES[T.ROUGH]).friction;
    return Math.min(960, carryW + vLand * vLand / (2 * fric));
  }

  function recommendClub(px, lieId) {
    if (lieId === T.GREEN) return 3;
    const lie = LIES[lieId] || LIES[T.ROUGH];
    if (lieId === T.FRINGE && px <= fullDistance(CLUBS[3], lie) * 0.92) return 3;
    const order = [2, 1, 0];
    for (let k = 0; k < order.length; k++) {
      const i = order[k];
      if (fullDistance(CLUBS[i], lie) >= px + 8) return i;
    }
    return 0;
  }

  function autoSelectClub() {
    const idx = recommendClub(distToPin(), state.currentLie);
    state.clubIndex = idx;
    updateClubUI();
  }

  /* ───────────── Title screen + static UI ───────────── */

  function initTitle() {
    dom.titleYards.textContent = formatYards(TOTAL_YARDS);
    dom.courseYards.textContent = formatYards(TOTAL_YARDS);
    dom.courseHoles.innerHTML = HOLES.map(function (h) {
      return '<div class="course-hole" title="Hole ' + h.number + ' — ' + h.name + '"><span>H' + h.number + '</span><b>' + h.par + '</b><i></i></div>';
    }).join('');
    refreshBestLabel();
  }

  function refreshBestLabel() {
    if (state.best) {
      dom.titleBest.textContent = formatToPar(state.best.toPar);
      dom.titleBest.title = 'Personal best: ' + state.best.total + ' strokes (' + formatToPar(state.best.toPar) + ')';
    } else {
      dom.titleBest.textContent = '—';
      dom.titleBest.title = 'No rounds completed yet';
    }
  }

  function buildClubButtons() {
    dom.clubButtons.innerHTML = CLUBS.map(function (c, i) {
      return '<button class="club" type="button" data-index="' + i + '" aria-label="' + c.name + ', ' + c.yds + ' yards">' +
        '<span class="club-key">' + c.key + '</span><span class="club-name">' + c.name + '</span><span class="club-dist">' + c.yds + ' yds</span></button>';
    }).join('');
  }

  function updateClubUI() {
    const clubs = dom.clubButtons.children;
    for (let i = 0; i < clubs.length; i++) {
      clubs[i].classList.toggle('active', i === state.clubIndex);
      clubs[i].setAttribute('aria-pressed', i === state.clubIndex ? 'true' : 'false');
    }
    const club = CLUBS[state.clubIndex];
    dom.hudClubInfo.textContent = club.name + ' · ' + club.yds + ' yds full';
  }

  function updateLieUI() {
    const lie = LIES[state.currentLie] || LIES[T.ROUGH];
    dom.liePill.textContent = lie.label;
    dom.liePill.dataset.lie = lie.key;
    dom.hudLieNote.textContent = lie.note;
  }

  function updateHoleUI() {
    const def = state.rt.def;
    dom.hudHole.textContent = String(def.number);
    dom.hudPar.textContent = 'PAR ' + def.par;
    dom.hudHoleName.textContent = def.name;
    dom.hudPinDist.textContent = pinLabel(distToPin());
    dom.hudWind.textContent = state.wind.mph + ' mph';
    dom.windArrow.style.transform = 'rotate(' + (state.wind.deg + 90) + 'deg)';
    dom.windChip.title = 'Wind ' + state.wind.mph + ' mph';
  }

  function updateScoreUI(pop) {
    const p = progress();
    dom.hudScore.textContent = formatToPar(p.toPar);
    dom.scoreChip.classList.toggle('is-under', p.toPar < 0);
    dom.scoreChip.classList.toggle('is-over', p.toPar > 0);
    if (pop) {
      dom.scoreChip.classList.remove('pop');
      void dom.scoreChip.offsetWidth;
      dom.scoreChip.classList.add('pop');
    }
  }

  function updatePowerUI(p) {
    const pct = Math.round(p * 100);
    dom.powerFill.style.width = pct + '%';
    dom.powerPct.textContent = pct + '%';
  }

  function setSwingLabel(mainHtml, sub, busy) {
    dom.swingBtn.querySelector('.swing-text').innerHTML = mainHtml;
    dom.swingBtn.querySelector('.swing-sub').textContent = sub;
    dom.hud.classList.toggle('is-moving', !!busy);
  }

  function updateHintCopy() {
    if (coarsePointer) dom.hintText.textContent = 'Hold & drag on the course to aim · release to swing';
    else dom.hintText.textContent = 'Move to aim · Hold click or Space to charge · Release to swing';
  }

  function showToast(text, tone, duration) {
    window.clearTimeout(state.toastTimer);
    if (!text) { dom.shotToast.classList.remove('show'); return; }
    dom.shotToast.textContent = text;
    dom.shotToast.className = 'shot-toast show' + (tone ? ' toast-' + tone : '');
    state.toastTimer = window.setTimeout(function () { dom.shotToast.classList.remove('show'); }, duration || 1800);
  }

  function muteIcons() {
    const href = state.muted ? '#iconMuted' : '#iconSound';
    dom.titleSoundIcon.setAttribute('href', href);
    dom.titleSound.setAttribute('aria-label', state.muted ? 'Unmute sound' : 'Mute sound');
    dom.titleSound.title = state.muted ? 'Sound off' : 'Sound on';
  }

  function toggleMute(force) {
    state.muted = typeof force === 'boolean' ? force : !state.muted;
    Sound.setMuted(state.muted);
    muteIcons();
    try { localStorage.setItem(MUTE_KEY, state.muted ? '1' : '0'); } catch (e) {}
    if (state.modal === 'pause') renderModal('pause');
  }

  /* ───────────── Modals & scorecard ───────────── */

  function scorecardStats() {
    const p = progress();
    return '<div class="sc-stats">' +
      '<div class="sc-stat"><small>Round</small><b class="' + (p.toPar < 0 ? 'under' : p.toPar > 0 ? 'over' : '') + '">' + formatToPar(p.toPar) + '</b></div>' +
      '<div class="sc-stat"><small>Thru</small><b>' + (p.played === 0 ? '—' : p.played === 9 ? 'F' : p.played + ' / 9') + '</b></div>' +
      '<div class="sc-stat"><small>Best</small><b>' + (state.best ? formatToPar(state.best.toPar) : '—') + '</b></div>' +
      '</div>';
  }

  function scorecardTable(opts) {
    opts = opts || {};
    const highlight = opts.highlightCurrent !== false && state.screen === 'play' && state.scores[state.holeIndex] == null;
    const p = progress();
    let head = '<tr><th>Hole</th>', parRow = '<tr><td>Par</td>', scRow = '<tr><td>Score</td>', diffRow = '<tr><td>+/−</td>';
    for (let i = 0; i < HOLES.length; i++) {
      const h = HOLES[i];
      const cur = highlight && i === state.holeIndex;
      const sc = state.scores[i];
      const live = cur ? state.strokes : null;
      const shown = sc != null ? sc : live;
      const diff = shown != null ? shown - h.par : null;
      const cls = cur ? ' class="current"' : '';
      head += '<th' + cls + '>' + h.number + '</th>';
      parRow += '<td' + cls + '><b>' + h.par + '</b></td>';
      scRow += '<td' + cls + (diff != null ? ' ' + scoreDiffClass(diff) : '') + '><b>' + (shown != null ? shown : '–') + '</b></td>';
      diffRow += '<td' + cls + (diff != null ? ' ' + scoreDiffClass(diff) : '') + '><b>' + (diff != null ? formatToPar(diff) : '–') + '</b></td>';
    }
    head += '<th class="total-col">Tot</th></tr>';
    parRow += '<td class="total-col"><b>' + TOTAL_PAR + '</b></td></tr>';
    scRow += '<td class="total-col"><b>' + (p.played || highlight ? p.strokes + (highlight ? state.strokes : 0) : 0) + '</b></td></tr>';
    diffRow += '<td class="total-col"><b>' + formatToPar(p.toPar) + '</b></td></tr>';
    return '<div class="scroll-x"><table class="sc-table"><thead>' + head + '</thead><tbody>' + parRow + scRow + diffRow + '</tbody></table></div>';
  }

  function helpHTML() {
    return '<div class="modal-head"><span class="eyebrow-mini">Clubhouse Guide</span><h2 id="modalTitle">How to Play</h2>' +
      '<p>Nine holes around Cypress Cove. There is no time limit — read the wind, pick your spots and let the ball do the rest.</p></div>' +
      '<div class="help-grid">' +
        '<div class="help-step"><span class="help-num">01</span><span class="help-ico"><svg><use href="#iconBearings"/></svg></span><h3>Aim the shot</h3>' +
          '<p>Move your mouse over the course to aim. On touch screens, press and drag. Use <kbd>A</kbd> / <kbd>D</kbd> or the arrow pads to fine-tune.</p></div>' +
        '<div class="help-step"><span class="help-num">02</span><span class="help-ico"><svg><use href="#iconBreeze"/></svg></span><h3>Hold for power</h3>' +
          '<p>Hold the swing button, anywhere on the course, or <kbd>Space</kbd> to charge the meter. The dashed guide grows with your power.</p></div>' +
        '<div class="help-step"><span class="help-num">03</span><span class="help-ico"><svg><use href="#iconCup"/></svg></span><h3>Release to strike</h3>' +
          '<p>Let go to hit. Pick the right club for the distance — and mind the wind, it carries the ball while it is in the air.</p></div>' +
      '</div>' +
      '<div class="help-controls"><span><kbd>1</kbd>–<kbd>4</kbd> Clubs</span><span><kbd>A</kbd> <kbd>D</kbd> Aim</span><span><kbd>Space</kbd> Charge &amp; release</span><span><kbd>C</kbd> Scorecard</span><span><kbd>Esc</kbd> Menu</span></div>' +
      '<ul class="help-list" style="margin-top:16px">' +
        '<li><b>Clubs:</b> Driver is longest, Wedge is best from sand and thick rough, Putter rolls true on the green.</li>' +
        '<li><b>Wind:</b> the arrow points where the wind blows. It pushes airborne shots sideways and adds or takes distance.</li>' +
        '<li><b>Hazards:</b> water costs one penalty stroke and you replay from where you last hit. Bunkers and rough cut your power and accuracy.</li>' +
      '</ul>' +
      '<div class="modal-actions"><button class="btn btn-primary" data-action="close-modal">Got it</button></div>';
  }

  function pauseHTML() {
    const def = state.rt.def;
    const p = progress();
    return '<div class="modal-head"><span class="eyebrow-mini">Round Paused</span><h2 id="modalTitle">Clubhouse</h2>' +
      '<p>Hole ' + def.number + ' of 9 · ' + def.name + ' · Par ' + def.par + ' · ' + formatToPar(p.toPar) + ' thru ' + p.played + '</p></div>' +
      '<div class="pause-grid">' +
        '<button class="btn btn-primary wide" data-action="close-modal">Resume Round</button>' +
        '<button class="btn btn-ghost" data-action="open-scorecard">Scorecard</button>' +
        '<button class="btn btn-ghost" data-action="open-help">How to Play</button>' +
        '<button class="btn btn-ghost" data-action="toggle-sound">Sound: ' + (state.muted ? 'Off' : 'On') + '</button>' +
        '<button class="btn btn-ghost" data-action="restart-round">Restart Round</button>' +
        '<button class="btn btn-ghost wide" data-action="quit-title">Quit to Clubhouse</button>' +
      '</div>' +
      '<p class="pause-note">Tip: press <kbd>C</kbd> any time to check your card, or <kbd>M</kbd> to mute.</p>';
  }

  function scorecardHTML() {
    return '<div class="modal-head"><span class="eyebrow-mini">Cypress Cove · Front Nine</span><h2 id="modalTitle">Scorecard</h2></div>' +
      scorecardStats() + scorecardTable({ highlightCurrent: true }) +
      '<p class="sc-note">Par ' + TOTAL_PAR + ' · ' + formatYards(TOTAL_YARDS) + ' yards. Water hazards add one penalty stroke.</p>' +
      '<div class="modal-actions"><button class="btn btn-primary" data-action="close-modal">' + (state.modalReturn === 'pause' ? 'Back to Menu' : (state.resultOpen ? 'Back to Result' : 'Back to the Course')) + '</button></div>';
  }

  function renderModal(name) {
    if (name === 'help') dom.modalContent.innerHTML = helpHTML();
    else if (name === 'pause') dom.modalContent.innerHTML = pauseHTML();
    else if (name === 'scorecard') dom.modalContent.innerHTML = scorecardHTML();
  }

  function openModal(name, opts) {
    opts = opts || {};
    if (state.phase === 'charging') cancelCharge();
    state.modal = name;
    state.modalReturn = opts.returnTo || null;
    dom.modalCard.style.width = name === 'scorecard' ? '' : '';
    renderModal(name);
    dom.modalOverlay.classList.remove('hidden');
    state.hintDismissed = state.hintDismissed; /* hint state untouched */
    Sound.open();
    window.setTimeout(function () {
      const first = dom.modalContent.querySelector('.btn-primary, .btn');
      if (first) first.focus({ preventScroll: true });
    }, 40);
  }

  function closeModal() {
    if (!state.modal) return;
    const was = state.modal, ret = state.modalReturn;
    state.modal = null; state.modalReturn = null;
    dom.modalOverlay.classList.add('hidden');
    dom.modalContent.innerHTML = '';
    Sound.close();
    if (ret) { openModal(ret, {}); return; }
    if (was === 'scorecard' && state.resultOpen) {
      const b = dom.resultCard.querySelector('.btn-primary');
      if (b) b.focus({ preventScroll: true });
    }
  }

  function handleModalAction(action) {
    if (action === 'close-modal') closeModal();
    else if (action === 'open-scorecard') { state.modal = null; openModal('scorecard', { returnTo: 'pause' }); }
    else if (action === 'open-help') { state.modal = null; openModal('help', { returnTo: 'pause' }); }
    else if (action === 'toggle-sound') toggleMute();
    else if (action === 'restart-round') { closeModal(); startRound(); }
    else if (action === 'quit-title') { closeModal(); goTitle(); }
  }

  /* ───────────── Round & hole flow ───────────── */

  function refreshBest() {
    try {
      const raw = localStorage.getItem(BEST_KEY);
      if (raw) {
        const b = JSON.parse(raw);
        if (b && Number.isFinite(b.toPar) && Number.isFinite(b.total)) state.best = b;
      }
    } catch (e) {}
  }

  function saveBest() {
    const p = progress();
    const round = { toPar: p.toPar, total: p.strokes, date: new Date().toISOString().slice(0, 10) };
    let isNew = false;
    if (!state.best || round.toPar < state.best.toPar || (round.toPar === state.best.toPar && round.total < state.best.total)) {
      state.best = round; isNew = true;
      try { localStorage.setItem(BEST_KEY, JSON.stringify(round)); } catch (e) {}
    }
    return isNew;
  }

  function refreshInsets() {
    if (state.screen !== 'play') { layout.top = 80; layout.bottom = innerHeight - 150; return; }
    const tb = dom.topbar.getBoundingClientRect();
    const dk = dom.dock.getBoundingClientRect();
    layout.top = Math.max(8, tb.bottom + 4);
    layout.bottom = Math.min(innerHeight - 8, dk.top - 4);
    if (layout.bottom - layout.top < 160) layout.bottom = layout.top + 160;
  }

  function hideResult() {
    state.resultOpen = false;
    dom.resultOverlay.classList.add('hidden');
    dom.resultCard.innerHTML = '';
    dom.resultCard.className = 'result-card';
  }

  function loadHole(index) {
    window.clearTimeout(state.introTimer);
    window.clearTimeout(state.resultTimer);
    state.holeIndex = index;
    state.rt = R.getRuntime(index);
    state.wind = state.rt.wind;
    state.strokes = 0;
    state.phase = 'ready';
    state.power = 0;
    state.chargeSource = null;
    state.trail = [];
    state.particles = [];
    state.shotCount = 0;
    state.hintDismissed = false;
    hideResult();
    dom.hud.classList.remove('is-moving', 'is-charging');
    dom.dock.classList.remove('is-charging');
    dom.swingBtn.classList.remove('is-charging');
    setSwingLabel('HOLD TO <b>SWING</b>', 'release to strike', false);
    showToast('', '', 0);

    const def = state.rt.def;
    const b = state.ball;
    b.x = def.tee.x; b.y = def.tee.y; b.vx = 0; b.vy = 0; b.air = false; b.z = 0;
    b.flight = 0; b.flightT = 0; b.restT = 0;
    b.lastSafe = { x: def.tee.x, y: def.tee.y };
    state.currentLie = R.terrainAtRt(state.rt, b.x, b.y);
    const target = def.par === 3 ? def.cup : def.fairway[1];
    state.aimAngle = Math.atan2(target.y - b.y, target.x - b.x);
    state.clubIndex = recommendClub(distToPin(), state.currentLie);
    updateClubUI(); updateLieUI(); updateHoleUI(); updateScoreUI(false); updatePowerUI(0);
    cam.init = false;
    requestAnimationFrame(refreshInsets);

    dom.introKicker.textContent = 'HOLE ' + def.number + ' · PAR ' + def.par;
    dom.introName.textContent = def.name;
    dom.introMeta.textContent = formatYards(def.yards) + ' yards';
    dom.hintBar.classList.add('is-hidden');
    dom.holeIntro.classList.remove('show');
    void dom.holeIntro.offsetWidth;
    dom.holeIntro.classList.add('show');
    state.introTimer = window.setTimeout(function () {
      dom.holeIntro.classList.remove('show');
      if (state.screen === 'play' && !state.hintDismissed) dom.hintBar.classList.remove('is-hidden');
    }, 2100);

    /* quietly prepare the next hole so the turn is instant */
    if (index < HOLES.length - 1) {
      window.setTimeout(function () { if (state.screen === 'play') R.getRuntime(index + 1); }, 700);
    }
  }

  function startRound() {
    Sound.init(); Sound.start();
    state.scores = new Array(HOLES.length).fill(null);
    state.screen = 'play';
    state.modal = null; state.modalReturn = null;
    dom.modalOverlay.classList.add('hidden');
    state.hintDismissed = false;
    dom.titleScreen.classList.add('leaving');
    window.setTimeout(function () { if (state.screen === 'play') dom.titleScreen.classList.add('hidden'); }, 620);
    dom.hud.classList.remove('is-hidden');
    dom.hud.setAttribute('aria-hidden', 'false');
    if (!dom.clubButtons.children.length) buildClubButtons();
    refreshBest();
    loadHole(0);
    updateScoreUI(false);
    refreshInsets();
    window.setTimeout(refreshInsets, 120);
  }

  function goTitle() {
    window.clearTimeout(state.introTimer);
    window.clearTimeout(state.resultTimer);
    window.clearTimeout(state.toastTimer);
    if (state.phase === 'charging') cancelCharge();
    state.screen = 'title'; state.modal = null; state.modalReturn = null; state.phase = 'ready';
    state.resultOpen = false; state.particles = []; state.trail = [];
    dom.modalOverlay.classList.add('hidden'); dom.modalContent.innerHTML = '';
    dom.resultOverlay.classList.add('hidden'); dom.resultCard.innerHTML = '';
    dom.hud.classList.add('is-hidden'); dom.hud.setAttribute('aria-hidden', 'true');
    dom.holeIntro.classList.remove('show'); dom.shotToast.classList.remove('show');
    dom.titleScreen.classList.remove('hidden');
    void dom.titleScreen.offsetWidth;
    dom.titleScreen.classList.remove('leaving');
    refreshBestLabel();
    cam.init = false;
  }

  function selectClub(i) {
    if (isBlocked() || state.phase !== 'ready') return;
    if (i < 0 || i >= CLUBS.length || i === state.clubIndex) return;
    state.clubIndex = i;
    updateClubUI();
    Sound.click();
  }

  function startCharge(source, pointerId) {
    if (state.phase !== 'ready' || isBlocked()) return;
    state.phase = 'charging';
    state.chargeSource = source;
    state.pointerId = pointerId == null ? null : pointerId;
    state.chargeStart = performance.now();
    state.power = 0;
    dom.dock.classList.add('is-charging');
    dom.swingBtn.classList.add('is-charging');
    setSwingLabel('RELEASE TO <b>SWING</b>', 'let it fly', false);
    updatePowerUI(0);
    Sound.chargeStart();
  }

  function cancelCharge() {
    if (state.phase !== 'charging') return;
    state.phase = 'ready';
    state.chargeSource = null; state.pointerId = null;
    state.power = 0;
    dom.dock.classList.remove('is-charging');
    dom.swingBtn.classList.remove('is-charging');
    setSwingLabel('HOLD TO <b>SWING</b>', 'release to strike', false);
    updatePowerUI(0);
    Sound.chargeStop();
  }

  function releaseCharge(source, pointerId) {
    if (state.phase !== 'charging' || state.chargeSource !== source) return;
    if (pointerId != null && state.pointerId != null && pointerId !== state.pointerId) return;
    takeSwing();
  }

  function takeSwing() {
    if (state.phase !== 'charging') return;
    let p = clamp(state.power, 0, 1);
    if (p < 0.06) p = 0.06;
    Sound.chargeStop();
    dom.dock.classList.remove('is-charging');
    dom.swingBtn.classList.remove('is-charging');
    dom.swingBtn.classList.remove('is-charging');

    const club = CLUBS[state.clubIndex];
    const lie = LIES[state.currentLie] || LIES[T.ROUGH];
    const b = state.ball;
    const hc = state.rt.def.cup;
    let aim = state.aimAngle;
    const jitter = ((Math.random() + Math.random()) - 1) * club.spread * lie.acc * (1 + (1 - p) * 0.28);
    aim += jitter;
    const speed = club.speed * shotFactor(p) * lie.power;
    b.lastSafe = { x: b.x, y: b.y };
    b.vx = Math.cos(aim) * speed;
    b.vy = Math.sin(aim) * speed;
    b.flight = club.flight; b.flightT = 0; b.drag = club.drag; b.grip = club.grip; b.peak = club.peak;
    b.restT = 0; b.z = 0;
    if (club.id === 'putter') {
      b.air = false;
      b.vx *= club.grip; b.vy *= club.grip;
    } else {
      b.air = true;
    }
    state.strokes++;
    state.shotCount++;
    state.phase = 'moving';
    state.power = p;
    state.pointerId = null; state.chargeSource = null;
    state.trail = [];
    state.lastTrailX = b.x; state.lastTrailY = b.y;
    updatePowerUI(p);
    setSwingLabel('BALL IN <b>MOTION</b>', 'sit tight', true);
    state.hintDismissed = true;
    dom.hintBar.classList.add('is-hidden');
    showToast('', '', 0);
    emitDivot(b.x, b.y, state.currentLie);
    Sound.hit(club, p);
  }

  /* ───────────── Ball physics ───────────── */

  const BOUNDS = { minX: 30, maxX: WORLD_W - 30, minY: 30, maxY: WORLD_H - 30 };

  function addTrail() {
    const b = state.ball;
    const d = Math.hypot(b.x - state.lastTrailX, b.y - state.lastTrailY);
    if (d < 5 && !b.air) return;
    if (state.time - b.trailT < 0.035) return;
    b.trailT = state.time;
    state.lastTrailX = b.x; state.lastTrailY = b.y;
    state.trail.push({ x: b.x, y: b.y, t: state.time });
    if (state.trail.length > 34) state.trail.shift();
  }

  function landBall() {
    const b = state.ball;
    b.air = false; b.z = 0; b.flightT = 0;
    b.vx *= b.grip; b.vy *= b.grip;
    const tid = R.terrainAtRt(state.rt, b.x, b.y);
    const key = (LIES[tid] || LIES[T.ROUGH]).key;
    if (tid === T.WATER) { handleWater(); return; }
    emitLanding(b.x, b.y, key);
    Sound.land(key);
    if (key === 'sand') showToast('Heavy sand · the ball stops quickly', 'warn', 1400);
  }

  function bounceBounds(b) {
    let hit = false;
    if (b.x < BOUNDS.minX) { b.x = BOUNDS.minX; b.vx = Math.abs(b.vx) * 0.42; hit = true; }
    if (b.x > BOUNDS.maxX) { b.x = BOUNDS.maxX; b.vx = -Math.abs(b.vx) * 0.42; hit = true; }
    if (b.y < BOUNDS.minY) { b.y = BOUNDS.minY; b.vy = Math.abs(b.vy) * 0.42; hit = true; }
    if (b.y > BOUNDS.maxY) { b.y = BOUNDS.maxY; b.vy = -Math.abs(b.vy) * 0.42; hit = true; }
    if (hit) {
      if (state.time - state.lastBounceSfx > 0.15) {
        state.lastBounceSfx = state.time;
        Sound.bounce();
        emitDust(b.x, b.y);
      }
      return true;
    }
    return false;
  }

  function collideTrees(b) {
    const trees = state.rt.trees;
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      const cr = t.r * 0.42 + BALL_R * 0.85;
      const dx = b.x - t.x, dy = b.y - t.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < cr * cr && d2 > 0.0001) {
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        b.x = t.x + nx * (cr + 0.4); b.y = t.y + ny * (cr + 0.4);
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= (1 + 0.42) * vn * nx;
          b.vy -= (1 + 0.42) * vn * ny;
        }
        b.vx *= 0.7; b.vy *= 0.7;
        if (state.time - state.lastTreeSfx > 0.4) {
          state.lastTreeSfx = state.time;
          Sound.tree();
          showToast('Tree trouble!', 'warn', 1400);
          emitLeaves(b.x, b.y);
        }
        return true;
      }
    }
    return false;
  }

  function stepPhysics(dt) {
    const b = state.ball, rt = state.rt, def = rt.def;

    if (b.air) {
      b.flightT += dt;
      b.vx += state.wind.ax * dt;
      b.vy += state.wind.ay * dt;
      const dragF = Math.exp(-b.drag * dt);
      b.vx *= dragF; b.vy *= dragF;
      b.x += b.vx * dt; b.y += b.vy * dt;
      bounceBounds(b);
      const prog = clamp(b.flightT / b.flight, 0, 1);
      b.z = Math.sin(Math.PI * prog) * b.peak;
      addTrail();
      if (b.flightT >= b.flight) landBall();
      return;
    }

    let tid = R.terrainAtRt(rt, b.x, b.y);
    if (tid === T.WATER) { handleWater(); return; }
    const lie = LIES[tid] || LIES[T.ROUGH];
    const sp = Math.hypot(b.vx, b.vy);

    /* rolling */
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.vx += state.wind.ax * 0.045 * dt;
    b.vy += state.wind.ay * 0.045 * dt;
    bounceBounds(b);
    collideTrees(b);

    tid = R.terrainAtRt(rt, b.x, b.y);
    if (tid === T.WATER) { handleWater(); return; }

    /* cup */
    const cdx = def.cup.x - b.x, cdy = def.cup.y - b.y;
    const cd = Math.hypot(cdx, cdy);
    if (cd < CUP_CAPTURE) {
      if (sp < CUP_SPEED || cd < CUP_CAPTURE * 0.5) { holeOut(); return; }
      const nx = cdx / cd, ny = cdy / cd;
      const vn = b.vx * nx + b.vy * ny;
      b.x = def.cup.x - nx * (CUP_CAPTURE + 2.5);
      b.y = def.cup.y - ny * (CUP_CAPTURE + 2.5);
      b.vx = (b.vx - 2 * vn * nx) * 0.55;
      b.vy = (b.vy - 2 * vn * ny) * 0.55;
      if (state.time - state.lastBounceSfx > 0.25) {
        state.lastBounceSfx = state.time;
        Sound.rim();
        showToast('Lip out! A little too much pace', 'warn', 1600);
        emitParticles({ x: def.cup.x, y: def.cup.y, count: 1, type: 'ring', color: '244,201,93', life: 0.5, vx: 0, vy: 0, size: 6, grow: 46 });
      }
    }

    /* friction */
    const decel = lie.friction;
    const sp2 = Math.hypot(b.vx, b.vy);
    if (sp2 > 0.0001) {
      const ns = Math.max(0, sp2 - decel * dt);
      const sc = ns / sp2;
      b.vx *= sc; b.vy *= sc;
    }
    addTrail();
    const sp3 = Math.hypot(b.vx, b.vy);
    if (sp3 < 7 || sp3 <= decel * dt + 2.6) {
      b.restT += dt;
      if (b.restT > 0.075) finalizeShot();
    } else {
      b.restT = 0;
    }
  }

  function handleWater() {
    const b = state.ball;
    Sound.splash();
    emitSplash(b.x, b.y);
    state.strokes++; /* one-stroke penalty */
    b.x = b.lastSafe.x; b.y = b.lastSafe.y;
    b.vx = 0; b.vy = 0; b.air = false; b.z = 0; b.restT = 0;
    state.phase = 'ready';
    state.power = 0; state.chargeSource = null;
    state.trail = [];
    dom.hud.classList.remove('is-moving', 'is-charging');
    dom.dock.classList.remove('is-charging'); dom.swingBtn.classList.remove('is-charging');
    setSwingLabel('HOLD TO <b>SWING</b>', 'release to strike', false);
    updatePowerUI(0);
    state.currentLie = R.terrainAtRt(state.rt, b.x, b.y);
    autoSelectClub();
    updateLieUI(); updateHoleUI();
    showToast('Water hazard — +1 penalty stroke', 'danger', 2600);
    cam.init = false;
  }

  function finalizeShot() {
    const b = state.ball, def = state.rt.def;
    b.vx = 0; b.vy = 0; b.z = 0; b.air = false; b.restT = 0;
    state.phase = 'ready'; state.power = 0; state.chargeSource = null;
    dom.hud.classList.remove('is-moving', 'is-charging');
    dom.dock.classList.remove('is-charging'); dom.swingBtn.classList.remove('is-charging');
    setSwingLabel('HOLD TO <b>SWING</b>', 'release to strike', false);
    updatePowerUI(0);
    state.currentLie = R.terrainAtRt(state.rt, b.x, b.y);
    autoSelectClub();
    updateLieUI(); updateHoleUI();
    const d = distToPin();
    const key = LIES[state.currentLie].key;
    if (state.currentLie === T.GREEN) showToast(d < 75 ? 'On the green — a good look at birdie' : 'On the green', 'great', 1700);
    else if (state.currentLie === T.SAND) showToast('In the bunker — a wedge gets you out', 'warn', 2100);
    else if (state.currentLie === T.ROUGH) showToast('Into the rough', 'warn', 1500);
    else if (state.currentLie === T.FRINGE) showToast('On the fringe', '', 1400);
    else if (state.shotCount > 0 && def.par >= 4 && b.x > def.tee.x + 100) showToast(state.shotCount === 1 ? 'Fairway found' : 'Fairway', '', 1300);
    b.lastSafe = { x: b.x, y: b.y };
  }

  function holeOut() {
    const b = state.ball, def = state.rt.def;
    window.clearTimeout(state.resultTimer);
    if (state.phase === 'charging') { Sound.chargeStop(); dom.dock.classList.remove('is-charging'); dom.swingBtn.classList.remove('is-charging'); }
    b.x = def.cup.x; b.y = def.cup.y; b.vx = 0; b.vy = 0; b.air = false; b.z = 0;
    state.phase = 'holed';
    state.power = 0; state.chargeSource = null;
    state.holedAt = state.time;
    state.trail = [];
    state.scores[state.holeIndex] = state.strokes;
    dom.hud.classList.remove('is-moving', 'is-charging');
    setSwingLabel('HOLE <b>COMPLETE</b>', 'what a hole', true);
    updatePowerUI(0);
    showToast('', '', 0);
    dom.hintBar.classList.add('is-hidden');
    const diff = state.strokes - def.par;
    Sound.cup(diff);
    emitConfetti(def.cup.x, def.cup.y);
    updateScoreUI(true);
    dom.hudPinDist.textContent = 'Holed out';
    const idx = state.holeIndex;
    state.resultTimer = window.setTimeout(function () {
      if (state.screen === 'play' && state.phase === 'holed' && state.holeIndex === idx && !state.resultOpen) {
        if (idx === HOLES.length - 1) showSummary();
        else showHoleResult();
      }
    }, 950);
  }

  /* ───────────── Results & summary ───────────── */

  function scoreName(strokes, par) {
    if (strokes === 1) return 'Hole in One!';
    const d = strokes - par;
    if (d <= -3) return 'Albatross';
    if (d === -2) return 'Eagle';
    if (d === -1) return 'Birdie';
    if (d === 0) return 'Par';
    if (d === 1) return 'Bogey';
    if (d === 2) return 'Double Bogey';
    if (d === 3) return 'Triple Bogey';
    return '+' + d;
  }

  function showHoleResult() {
    const idx = state.holeIndex, def = state.rt.def;
    const sc = state.scores[idx], diff = sc - def.par;
    const cls = scoreDiffClass(diff);
    const name = scoreName(sc, def.par);
    const p = progress();
    const badge = sc === 1 ? '1' : formatToPar(diff);
    const next = HOLES[idx + 1];
    dom.resultCard.className = 'result-card';
    dom.resultCard.innerHTML =
      '<div class="result-kicker">Hole ' + def.number + ' complete · ' + def.name + '</div>' +
      '<div class="result-badge ' + cls + '">' + badge + '</div>' +
      '<h2 class="result-name ' + cls + '" id="resultName">' + name + '</h2>' +
      '<div class="result-sub"><b>' + sc + '</b> ' + (sc === 1 ? 'stroke' : 'strokes') + ' · Par ' + def.par + '</div>' +
      '<div class="result-stats">' +
        '<div><small>Round</small><b>' + formatToPar(p.toPar) + '</b></div>' +
        '<div><small>Thru</small><b>' + p.played + ' / 9</b></div>' +
        '<div><small>Next</small><b>Hole ' + next.number + '</b></div>' +
      '</div>' +
      '<div class="result-actions">' +
        '<button class="btn btn-primary" data-action="next-hole">Next Hole <svg style="width:16px;height:16px"><use href="#iconArrow"/></svg></button>' +
        '<button class="btn btn-ghost" data-action="view-card">Scorecard</button>' +
      '</div>';
    dom.resultOverlay.classList.remove('hidden');
    state.resultOpen = true;
    Sound.open();
    window.setTimeout(function () {
      const b = dom.resultCard.querySelector('.btn-primary');
      if (b) b.focus({ preventScroll: true });
    }, 60);
  }

  function ratingFor(toPar) {
    if (toPar <= -4) return { title: 'Club Champion', sub: 'Simply sublime. You dissected Cypress Cove and rewrote the record book.', cls: 'under' };
    if (toPar <= -1) return { title: 'Course Legend', sub: 'A round to write home about — crisp irons, brave putts and a score under par.', cls: 'under' };
    if (toPar === 0) return { title: 'Scratch Golfer', sub: 'Level par around Cypress Cove. That is a card worthy of the clubhouse wall.', cls: 'gold' };
    if (toPar <= 4) return { title: 'Weekend Warrior', sub: 'Plenty of good golf in there. A couple of putts drop and you are under par next time.', cls: 'gold' };
    if (toPar <= 9) return { title: 'Happy Hacker', sub: 'The course bit back today, but the nineteenth hole is always open.', cls: 'over' };
    return { title: 'Back to the Range', sub: 'A character-building round. The wind at Lighthouse Bluff awaits your revenge.', cls: 'over' };
  }

  function showSummary() {
    const p = progress();
    const rating = ratingFor(p.toPar);
    const isNew = saveBest();
    refreshBestLabel();
    const bestLine = isNew
      ? 'New personal best — saved to the clubhouse'
      : 'Personal best: ' + formatToPar(state.best.toPar) + ' (' + state.best.total + ')';
    dom.resultCard.className = 'result-card summary-card';
    dom.resultCard.innerHTML =
      '<div class="summary-head">' +
        '<div>' +
          '<div class="result-kicker">Round complete · Cypress Cove</div>' +
          '<h2 class="summary-title" id="resultName">' + rating.title + '</h2>' +
          '<p class="summary-sub">' + rating.sub + '</p>' +
        '</div>' +
        '<div class="summary-trophy" aria-hidden="true"><svg><use href="#iconTrophy"/></svg></div>' +
      '</div>' +
      '<div class="summary-hero">' +
        '<div class="summary-big"><small>Total score</small><b>' + p.strokes + '</b><span>strokes · Par ' + TOTAL_PAR + '</span></div>' +
        '<div class="summary-big ' + (p.toPar < 0 ? 'under' : p.toPar > 0 ? 'over' : 'gold') + '"><small>To par</small><b>' + formatToPar(p.toPar) + '</b><span>vs par ' + TOTAL_PAR + '</span></div>' +
        '<div class="summary-best' + (isNew ? '' : ' is-muted') + '"><svg><use href="#iconTrophy"/></svg><span>' + bestLine + '</span></div>' +
      '</div>' +
      scorecardTable({ highlightCurrent: false }) +
      '<div class="result-actions summary-actions">' +
        '<button class="btn btn-primary" data-action="play-again">Play Again <svg style="width:16px;height:16px"><use href="#iconArrow"/></svg></button>' +
        '<button class="btn btn-ghost" data-action="clubhouse">Back to Clubhouse</button>' +
      '</div>';
    dom.resultOverlay.classList.remove('hidden');
    state.resultOpen = true;
    Sound.open();
    window.setTimeout(function () {
      const b = dom.resultCard.querySelector('.btn-primary');
      if (b) b.focus({ preventScroll: true });
    }, 60);
  }

  function handleResultAction(action) {
    if (action === 'next-hole') {
      hideResult();
      loadHole(state.holeIndex + 1);
      Sound.click();
    } else if (action === 'view-card') {
      openModal('scorecard', {});
    } else if (action === 'play-again') {
      hideResult();
      startRound();
    } else if (action === 'clubhouse') {
      hideResult();
      goTitle();
    }
  }

  /* ───────────── Particles ───────────── */

  function pushP(p) {
    if (state.particles.length > 280) state.particles.shift();
    state.particles.push(p);
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function emitDivot(x, y, lieId) {
    const key = (LIES[lieId] || LIES[T.ROUGH]).key;
    const colors = key === 'sand' ? ['#f3e2b3', '#d9bd87', '#fff3cf'] : ['#6fae52', '#3c7b42', '#a6cf72', '#7d5a33'];
    for (let i = 0; i < 11; i++) {
      pushP({ type: 'dot', x: x + rand(-6, 6), y: y + rand(-2, 4), vx: rand(-75, 75), vy: rand(-150, -35), g: 360, drag: 0.985, size: rand(1.6, 3.4), color: colors[(Math.random() * colors.length) | 0], life: rand(0.35, 0.7), maxLife: 0.7, rot: 0, vr: 0 });
    }
    pushP({ type: 'ring', x: x, y: y, vx: 0, vy: 0, g: 0, drag: 1, size: 10, grow: 28, color: '255,255,255', life: 0.32, maxLife: 0.32, rot: 0, vr: 0, lw: 2.2 });
  }

  function emitLanding(x, y, key) {
    const colors = key === 'sand' ? ['#f5e4b6', '#d8bb83', '#fff2cb'] : key === 'green' || key === 'fringe' ? ['#b6e07e', '#8fc75c', '#e3f5b7'] : ['#6fae52', '#3c7b42', '#95c469', '#d8c999'];
    const n = key === 'sand' ? 15 : 8;
    for (let i = 0; i < n; i++) {
      pushP({ type: 'dot', x: x + rand(-4, 4), y: y + rand(-2, 2), vx: rand(-85, 85), vy: rand(-130, -25), g: 320, drag: 0.985, size: rand(1.2, 2.8), color: colors[(Math.random() * colors.length) | 0], life: rand(0.3, 0.6), maxLife: 0.6, rot: 0, vr: 0 });
    }
    if (key === 'sand') pushP({ type: 'ring', x: x, y: y, vx: 0, vy: 0, g: 0, drag: 1, size: 8, grow: 34, color: '245,228,182', life: 0.4, maxLife: 0.4, rot: 0, vr: 0, lw: 3 });
  }

  function emitDust(x, y) {
    for (let i = 0; i < 5; i++) {
      pushP({ type: 'dot', x: x + rand(-4, 4), y: y + rand(-3, 3), vx: rand(-40, 40), vy: rand(-50, -10), g: 60, drag: 0.96, size: rand(2, 4.5), color: '#e6dcc2', life: rand(0.25, 0.45), maxLife: 0.45, rot: 0, vr: 0 });
    }
  }

  function emitLeaves(x, y) {
    const cols = ['#39834b', '#74b25a', '#256742', '#a7c95f'];
    for (let i = 0; i < 12; i++) {
      const a = rand(0, TAU);
      pushP({ type: 'leaf', x: x + rand(-8, 8), y: y + rand(-8, 8), vx: Math.cos(a) * rand(30, 110), vy: Math.sin(a) * rand(30, 90) - 30, g: 150, drag: 0.97, size: rand(2.4, 4.6), color: cols[(Math.random() * cols.length) | 0], life: rand(0.5, 0.9), maxLife: 0.9, rot: rand(0, TAU), vr: rand(-8, 8) });
    }
  }

  function emitSplash(x, y) {
    const cols = ['#dff8fc', '#9fe4ee', '#5ec4d8', '#ffffff', '#3ca3bd'];
    for (let i = 0; i < 26; i++) {
      const a = rand(-Math.PI, 0) * 0.85;
      const sp = rand(80, 250);
      pushP({ type: 'dot', x: x + rand(-10, 10), y: y + rand(-5, 5), vx: Math.cos(a) * sp + rand(-35, 35), vy: Math.sin(a) * sp - rand(40, 140), g: 520, drag: 0.992, size: rand(1.8, 4.6), color: cols[(Math.random() * cols.length) | 0], life: rand(0.45, 0.95), maxLife: 0.95, rot: 0, vr: 0 });
    }
    pushP({ type: 'ring', x: x, y: y, vx: 0, vy: 0, g: 0, drag: 1, size: 8, grow: 62, color: '223,248,252', life: 0.65, maxLife: 0.65, rot: 0, vr: 0, lw: 3 });
    pushP({ type: 'ring', x: x, y: y, vx: 0, vy: 0, g: 0, drag: 1, size: 4, grow: 36, color: '255,255,255', life: 0.45, maxLife: 0.45, rot: 0, vr: 0, lw: 2 });
  }

  function emitConfetti(cupX, cupY) {
    const cols = ['#f4c95d', '#ffe08a', '#c9f26b', '#ff6b57', '#f7f3e6', '#67d4e2', '#ffb84d', '#ffffff'];
    /* a burst from the cup */
    for (let i = 0; i < 44; i++) {
      const a = rand(-Math.PI * 0.95, -Math.PI * 0.05);
      const sp = rand(110, 360);
      pushP({ type: 'confetti', x: cupX + rand(-8, 8), y: cupY - 12 + rand(-8, 8), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 280, drag: 0.985, size: rand(4, 7.5), color: cols[(Math.random() * cols.length) | 0], life: rand(1.9, 2.9), maxLife: 2.9, rot: rand(0, TAU), vr: rand(-10, 10), flutter: rand(4, 9) });
    }
    /* gentle confetti rain across the view */
    const spanX = innerWidth < 700 ? 780 : 1280;
    const top = isPortrait() ? Math.max(40, cam.y - (innerHeight / cam.zoom) * 0.45) : 40;
    for (let i = 0; i < 64; i++) {
      const lx = clamp(cupX + rand(-spanX / 2, spanX / 2), 40, WORLD_W - 40);
      const ly = clamp(top + rand(0, 180), 30, WORLD_H * 0.45);
      pushP({ type: 'confetti', x: lx, y: ly, vx: rand(-35, 35), vy: rand(40, 115), g: 55, drag: 0.994, size: rand(3.5, 7), color: cols[(Math.random() * cols.length) | 0], life: rand(2.5, 3.6), maxLife: 3.6, rot: rand(0, TAU), vr: rand(-7, 7), flutter: rand(3, 8) });
    }
  }

  function updateParticles(dt) {
    const ps = state.particles;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.life -= dt;
      if (p.life <= 0) { ps.splice(i, 1); continue; }
      if (p.type === 'ring') { p.size += p.grow * dt; continue; }
      p.vy += p.g * dt;
      const d = Math.pow(p.drag, dt * 60);
      p.vx *= d; p.vy *= d;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.flutter) p.x += Math.sin(state.time * p.flutter + p.rot) * 22 * dt;
    }
    /* age out old trail points */
    if (state.trail.length) state.trail = state.trail.filter(function (t) { return state.time - t.t < 1.5; });
  }

  function drawParticles(ctx) {
    const ps = state.particles;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      const a = clamp(p.life / p.maxLife, 0, 1);
      if (p.type === 'ring') {
        ctx.save(); ctx.globalAlpha = a * 0.75; ctx.strokeStyle = 'rgba(' + p.color + ',1)'; ctx.lineWidth = p.lw * (0.5 + a * 0.5);
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size, p.size * 0.62, 0, 0, TAU); ctx.stroke(); ctx.restore();
      } else if (p.type === 'confetti') {
        ctx.save(); ctx.globalAlpha = Math.min(1, a * 2.2);
        ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, 0.55 + 0.45 * Math.sin(state.time * (p.flutter || 5) + p.rot));
        ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64);
        ctx.restore();
      } else if (p.type === 'leaf') {
        ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.7); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.48, 0, 0, TAU); ctx.fill();
        ctx.restore();
      } else {
        ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.8); ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill(); ctx.restore();
      }
    }
  }

  /* ───────────── Rendering ───────────── */

  function updateCamera(dt, snap) {
    const w = view.w, h = view.h;
    let tx = 640, ty = 400, tz, focusY = h / 2;
    if (state.screen === 'title') {
      if (isPortrait()) {
        tz = Math.min((w * 0.96) / WORLD_W, 0.64);
        focusY = h * 0.46;
      } else {
        tz = Math.max(w / WORLD_W, h / WORLD_H);
      }
    } else if (isPortrait()) {
      const availH = Math.max(180, layout.bottom - layout.top);
      const b = state.ball, c = state.rt.def.cup;
      const dx = Math.abs(c.x - b.x), dy = Math.abs(c.y - b.y);
      tz = clamp(Math.min((w - 20) / (dx + 250), availH / (dy + 240)), 0.34, 0.95);
      tx = b.x * 0.56 + c.x * 0.44;
      ty = b.y * 0.56 + c.y * 0.44;
      focusY = (layout.top + layout.bottom) / 2;
    } else {
      tz = Math.max(w / WORLD_W, h / WORLD_H);
    }
    if (snap || !cam.init) { cam.x = tx; cam.y = ty; cam.zoom = tz; cam.init = true; }
    else {
      const k = 1 - Math.exp(-dt * 4.4);
      cam.x = lerp(cam.x, tx, k); cam.y = lerp(cam.y, ty, k); cam.zoom = lerp(cam.zoom, tz, k);
    }
    const vw = w / cam.zoom, vh = h / cam.zoom;
    cam.x = vw <= WORLD_W ? clamp(cam.x, vw / 2, WORLD_W - vw / 2) : 640;
    cam.y = vh <= WORLD_H ? clamp(cam.y, vh / 2, WORLD_H - vh / 2) : 400;
    cam.ox = w / 2 - cam.x * cam.zoom;
    cam.oy = focusY - cam.y * cam.zoom;
  }

  function worldFromClient(clientX, clientY) {
    const rect = dom.course.getBoundingClientRect();
    return { x: (clientX - rect.left - cam.ox) / cam.zoom, y: (clientY - rect.top - cam.oy) / cam.zoom };
  }

  function softBlob(ctx, x, y, rx, ry, rgb, alpha) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')');
    g.addColorStop(0.6, 'rgba(' + rgb + ',' + (alpha * 0.6) + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawClouds(ctx, t) {
    if (reduceMotion) return;
    const drift = t * 5.5;
    for (let i = 0; i < 3; i++) {
      const x = ((drift + i * 640 + 200) % 1900) - 310;
      const y = [190, 610, 380][i];
      softBlob(ctx, x, y, [250, 300, 190][i], [105, 120, 80][i], '4,24,16', 0.085);
    }
  }

  function drawWaterGlints(ctx, rt, t) {
    for (let i = 0; i < rt.water.length; i++) {
      const w = rt.water[i];
      if (!w.glints.length) continue;
      ctx.save();
      ctx.clip(w.path);
      ctx.lineCap = 'round';
      for (let j = 0; j < w.glints.length; j++) {
        const gl = w.glints[j];
        const sx = gl.x + Math.sin(t * gl.speed + gl.phase) * gl.drift;
        const sy = gl.y + Math.cos(t * gl.speed * 0.7 + gl.phase) * 2.2;
        const k = 0.5 + 0.5 * Math.sin(t * 1.3 + gl.phase * 1.7);
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.08 + 0.28 * k).toFixed(3) + ')';
        ctx.lineWidth = gl.lw;
        ctx.beginPath();
        ctx.moveTo(sx - gl.len * 0.5, sy);
        ctx.quadraticCurveTo(sx, sy - 2.4, sx + gl.len * 0.5, sy);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawTrail(ctx) {
    const tr = state.trail;
    if (tr.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < tr.length; i++) {
      const p = tr[i], prev = tr[i - 1];
      const age = state.time - p.t;
      const a = clamp(1 - age / 1.5, 0, 1) * 0.34;
      if (a <= 0.01) continue;
      ctx.strokeStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
      ctx.lineWidth = 1.6 + 2.2 * a;
      ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    ctx.restore();
  }

  function drawPin(ctx, rt, t) {
    const cup = rt.def.cup, wind = rt.wind;
    const boost = clamp(0.85 / cam.zoom, 1, 1.7);
    const dir = wind.ax >= 0 ? 1 : -1;
    const sway = Math.sin(t * 3.1 + rt.def.id * 1.3) * 2.2 * clamp(wind.mph / 5, 0.45, 1.5);
    const poleH = 62 * boost, flagW = 35 * boost, flagH = 25 * boost;
    const topY = cup.y - poleH, topX = cup.x + sway * 0.6;
    ctx.save();
    /* cup mouth */
    ctx.fillStyle = 'rgba(4,18,12,.35)';
    ctx.beginPath(); ctx.ellipse(cup.x + 3 * boost, cup.y + 3.5 * boost, 12 * boost, 7.6 * boost, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0a1d15';
    ctx.beginPath(); ctx.ellipse(cup.x, cup.y, 10.5 * boost, 6.8 * boost, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.62)'; ctx.lineWidth = 1.8 * boost;
    ctx.beginPath(); ctx.ellipse(cup.x, cup.y, 10.5 * boost, 6.8 * boost, 0, 0, TAU); ctx.stroke();
    /* pole shadow on the turf */
    ctx.strokeStyle = 'rgba(5,25,16,.22)'; ctx.lineWidth = 3.2 * boost; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cup.x + 2 * boost, cup.y + 2 * boost); ctx.lineTo(cup.x + 17 * boost, cup.y + 21 * boost); ctx.stroke();
    /* pole */
    const pg = ctx.createLinearGradient(cup.x - 2 * boost, 0, cup.x + 2 * boost, 0);
    pg.addColorStop(0, '#fff8e6'); pg.addColorStop(0.55, '#eadfc6'); pg.addColorStop(1, '#a8946f');
    ctx.strokeStyle = pg; ctx.lineWidth = 2.6 * boost;
    ctx.beginPath(); ctx.moveTo(cup.x, cup.y + 1); ctx.lineTo(topX, topY); ctx.stroke();
    /* flag */
    const fx = topX, fy = topY + 2.4 * boost;
    const wave = Math.sin(t * 4.2 + rt.def.id) * 3 * boost;
    const tipX = fx + dir * flagW;
    const fp = new Path2D();
    fp.moveTo(fx, fy);
    fp.bezierCurveTo(fx + dir * flagW * 0.35, fy - flagH * 0.3 + wave, fx + dir * flagW * 0.72, fy + flagH * 0.08 + wave, tipX, fy + flagH * 0.32 + wave * 0.6);
    fp.bezierCurveTo(fx + dir * flagW * 0.68, fy + flagH * 0.58 + wave * 0.4, fx + dir * flagW * 0.34, fy + flagH * 0.95, fx, fy + flagH);
    fp.closePath();
    const fg = ctx.createLinearGradient(fx, fy, tipX, fy + flagH);
    fg.addColorStop(0, '#ff7563'); fg.addColorStop(0.55, '#ff5a48'); fg.addColorStop(1, '#e13c2f');
    ctx.fillStyle = fg; ctx.fill(fp);
    ctx.save(); ctx.clip(fp);
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.beginPath(); ctx.moveTo(fx, fy + flagH * 0.05); ctx.lineTo(fx + dir * flagW * 0.75, fy + flagH * 0.3); ctx.lineTo(fx + dir * flagW * 0.55, fy + flagH * 0.48); ctx.lineTo(fx, fy + flagH * 0.22); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(90,20,15,.38)'; ctx.lineWidth = 1.2 * boost; ctx.stroke(fp);
    /* gold finial */
    ctx.fillStyle = '#f4c95d'; ctx.beginPath(); ctx.arc(topX, topY, 3.3 * boost, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,10,.42)'; ctx.lineWidth = 1 * boost; ctx.stroke();
    ctx.restore();
  }

  function drawAim(ctx) {
    if (state.phase !== 'ready' && state.phase !== 'charging') return;
    const b = state.ball, club = CLUBS[state.clubIndex], lie = LIES[state.currentLie] || LIES[T.ROUGH];
    const charging = state.phase === 'charging';
    const p = charging ? Math.max(state.power, 0.05) : 1;
    const len = Math.max(24, estimateDistance(club, p, lie, state.aimAngle));
    const boost = clamp(0.88 / cam.zoom, 1, 1.9);
    const col = p < 0.56 ? '201,242,107' : p < 0.86 ? '255,214,110' : '255,138,95';
    const dx = Math.cos(state.aimAngle), dy = Math.sin(state.aimAngle);
    const sx = b.x + dx * 19 * boost, sy = b.y + dy * 19 * boost;
    const ex = b.x + dx * (len - 8 * boost), ey = b.y + dy * (len - 8 * boost);
    ctx.save();
    /* pulsing ring around the ball */
    const pulse = 0.5 + 0.5 * Math.sin(state.time * (charging ? 9 : 3.2));
    ctx.strokeStyle = charging ? 'rgba(' + col + ',' + (0.5 + 0.3 * pulse) + ')' : 'rgba(255,255,255,.34)';
    ctx.lineWidth = (charging ? 2.2 : 1.5) * boost;
    ctx.beginPath(); ctx.arc(b.x, b.y, (15 + (charging ? 4 * state.power : pulse * 2)) * boost, 0, TAU); ctx.stroke();
    /* main dashed guide */
    const grad = ctx.createLinearGradient(b.x, b.y, ex, ey);
    grad.addColorStop(0, 'rgba(' + col + ',.95)');
    grad.addColorStop(0.65, 'rgba(' + col + ',.62)');
    grad.addColorStop(1, 'rgba(' + col + ',.18)');
    ctx.strokeStyle = grad; ctx.lineWidth = 3.2 * boost; ctx.lineCap = 'round';
    ctx.setLineDash([1.2 * boost, 12.5 * boost]);
    ctx.lineDashOffset = -((state.time * 28) % 1000);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.setLineDash([]);
    /* arrow head */
    const head = 9.5 * boost;
    ctx.fillStyle = 'rgba(' + col + ',.96)';
    ctx.beginPath();
    ctx.moveTo(ex + dx * head, ey + dy * head);
    ctx.lineTo(ex - dx * head * 0.2 - dy * head * 0.62, ey - dy * head * 0.2 + dx * head * 0.62);
    ctx.lineTo(ex - dx * head * 0.2 + dy * head * 0.62, ey - dy * head * 0.2 - dx * head * 0.62);
    ctx.closePath(); ctx.fill();
    /* target ring */
    const tx = b.x + dx * len, ty = b.y + dy * len;
    ctx.strokeStyle = 'rgba(' + col + ',.75)'; ctx.lineWidth = 2.1 * boost;
    ctx.beginPath(); ctx.arc(tx, ty, 6.2 * boost, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(' + col + ',.9)';
    ctx.beginPath(); ctx.arc(tx, ty, 2.2 * boost, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawBall(ctx) {
    const b = state.ball;
    const boost = clamp(0.9 / cam.zoom, 1, 1.8);
    const r = BALL_R * boost;
    let bx = b.x, by = b.y - b.z;
    let scale = 1, alpha = 1;
    if (state.phase === 'holed') {
      const drop = clamp((state.time - state.holedAt) / 0.34, 0, 1);
      if (drop >= 1) return;
      scale = 1 - drop * 0.72;
      alpha = 1 - drop * 0.8;
      by += drop * 9 * boost;
    }
    const lift = b.z;
    ctx.save();
    ctx.globalAlpha = alpha;
    /* shadow */
    if (scale > 0.4) {
      ctx.fillStyle = 'rgba(4,20,13,' + (0.3 - Math.min(0.14, lift * 0.0028)).toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(b.x + 3.6 * boost + lift * 0.12, b.y + 4.6 * boost, r * (1.02 - Math.min(0.28, lift * 0.006)), r * (0.7 - Math.min(0.18, lift * 0.004)), 0, 0, TAU);
      ctx.fill();
    }
    /* ball */
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(scale, scale);
    const g = ctx.createRadialGradient(-r * 0.36, -r * 0.4, r * 0.08, 0, 0, r * 1.08);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#f7f3e7'); g.addColorStop(1, '#bcc9c2');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(8,30,22,.6)'; ctx.lineWidth = 1.25 * Math.min(boost, 1.4); ctx.stroke();
    ctx.fillStyle = 'rgba(84,108,98,.34)';
    ctx.beginPath(); ctx.arc(-r * 0.16, r * 0.12, r * 0.13, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.22, r * 0.08, r * 0.12, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.02, r * 0.38, r * 0.11, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.arc(-r * 0.34, -r * 0.38, r * 0.2, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  /* ───────────── Frame update & render ───────────── */

  function update(dt, now) {
    updateParticles(dt);
    if (state.screen !== 'play' || state.modal !== null) return;

    if (state.phase === 'ready' || state.phase === 'charging') {
      let dir = 0;
      if (state.keys.left) dir -= 1;
      if (state.keys.right) dir += 1;
      if (dir) state.aimAngle += dir * AIM_RATE * dt;
    }

    if (state.phase === 'charging') {
      state.power = clamp((now - state.chargeStart) / CHARGE_MS, 0, 1);
      updatePowerUI(state.power);
      Sound.chargeUpdate(state.power);
    } else if (state.phase === 'moving') {
      stepPhysics(dt);
    }
  }

  function render() {
    const ctx = dom.ctx;
    const playing = state.screen === 'play';
    const rt = playing ? state.rt : R.getRuntime(0);
    const t = state.time;

    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);

    ctx.save();
    ctx.translate(cam.ox, cam.oy);
    ctx.scale(cam.zoom, cam.zoom);

    /* seamless grass beyond the course boundary (visible on tall screens) */
    ctx.fillStyle = R.getGrassPattern(ctx);
    ctx.fillRect(-2400, -2400, 6400, 6400);

    ctx.drawImage(rt.base, 0, 0, WORLD_W, WORLD_H);

    ctx.save();
    ctx.beginPath(); ctx.rect(-1, -1, WORLD_W + 2, WORLD_H + 2); ctx.clip();
    drawClouds(ctx, t);
    drawWaterGlints(ctx, rt, t);
    drawTrail(ctx);
    drawPin(ctx, rt, t);
    if (playing) {
      drawAim(ctx);
      drawBall(ctx);
    }
    drawParticles(ctx);
    ctx.restore();
    ctx.restore();
  }

  /* ───────────── Input ───────────── */

  function nudgeAim(d) {
    if (state.screen !== 'play' || isBlocked()) return;
    if (state.phase === 'ready' || state.phase === 'charging') state.aimAngle += d;
  }

  function clearAimHold() {
    window.clearTimeout(state.aimHoldTimer); window.clearInterval(state.aimHoldInterval);
    state.aimHoldTimer = null; state.aimHoldInterval = null;
    dom.aimLeft.classList.remove('pressed'); dom.aimRight.classList.remove('pressed');
  }

  function bindAimHold(btn, dir) {
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (state.screen !== 'play' || isBlocked()) return;
      if (state.phase !== 'ready' && state.phase !== 'charging') return;
      btn.classList.add('pressed');
      nudgeAim(dir * 0.036);
      clearAimHold();
      btn.classList.add('pressed');
      state.aimHoldTimer = window.setTimeout(function () {
        state.aimHoldInterval = window.setInterval(function () { nudgeAim(dir * 0.052); }, 55);
      }, 280);
      try { btn.setPointerCapture(e.pointerId); } catch (err) {}
    });
    ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'].forEach(function (ev) {
      btn.addEventListener(ev, clearAimHold);
    });
    btn.addEventListener('click', function (e) { if (e.detail === 0) nudgeAim(dir * 0.036); });
  }

  function setAimFromPointer(clientX, clientY) {
    const p = worldFromClient(clientX, clientY);
    const dx = p.x - state.ball.x, dy = p.y - state.ball.y;
    if (Math.hypot(dx, dy) > 7) state.aimAngle = Math.atan2(dy, dx);
  }

  function bindEvents() {
    /* title */
    dom.btnTeeOff.addEventListener('click', function () { startRound(); });
    dom.btnHowToTitle.addEventListener('click', function () { Sound.init(); openModal('help'); });
    dom.titleSound.addEventListener('click', function () { toggleMute(); });

    /* hud */
    dom.btnCard.addEventListener('click', function () { openModal('scorecard', {}); });
    dom.btnPause.addEventListener('click', function () { openModal('pause', {}); });
    dom.clubButtons.addEventListener('click', function (e) {
      const b = e.target.closest('.club');
      if (b) selectClub(Number(b.dataset.index));
    });
    bindAimHold(dom.aimLeft, -1);
    bindAimHold(dom.aimRight, 1);

    /* modal */
    dom.modalClose.addEventListener('click', closeModal);
    dom.modalOverlay.addEventListener('pointerdown', function (e) { if (e.target === dom.modalOverlay) closeModal(); });
    dom.modalContent.addEventListener('click', function (e) {
      const b = e.target.closest('[data-action]');
      if (b) handleModalAction(b.dataset.action);
    });

    /* result */
    dom.resultCard.addEventListener('click', function (e) {
      const b = e.target.closest('[data-action]');
      if (b) handleResultAction(b.dataset.action);
    });

    /* swing button */
    dom.swingBtn.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (state.phase !== 'ready' || isBlocked()) return;
      try { dom.swingBtn.setPointerCapture(e.pointerId); } catch (err) {}
      startCharge('button', e.pointerId);
    });
    dom.swingBtn.addEventListener('pointerup', function (e) { e.preventDefault(); releaseCharge('button', e.pointerId); });
    dom.swingBtn.addEventListener('pointercancel', function () { if (state.chargeSource === 'button') cancelCharge(); });
    dom.swingBtn.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    /* course pointer controls */
    dom.course.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (state.phase !== 'ready' || isBlocked()) return;
      e.preventDefault();
      setAimFromPointer(e.clientX, e.clientY);
      try { dom.course.setPointerCapture(e.pointerId); } catch (err) {}
      startCharge('canvas', e.pointerId);
    });
    dom.course.addEventListener('pointermove', function (e) {
      if (state.screen !== 'play' || isBlocked()) return;
      if (state.phase === 'ready') {
        if (e.pointerType === 'mouse' || e.pointerType === 'pen' || e.pressure > 0) setAimFromPointer(e.clientX, e.clientY);
      } else if (state.phase === 'charging' && state.chargeSource === 'canvas' && e.pointerId === state.pointerId) {
        setAimFromPointer(e.clientX, e.clientY);
      }
    });
    function endCanvasPointer(e, cancelled) {
      if (state.phase === 'charging' && state.chargeSource === 'canvas' && e.pointerId === state.pointerId) {
        if (cancelled) cancelCharge(); else releaseCharge('canvas', e.pointerId);
      }
    }
    dom.course.addEventListener('pointerup', function (e) { endCanvasPointer(e, false); });
    dom.course.addEventListener('pointercancel', function (e) { endCanvasPointer(e, true); });
    dom.course.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    /* keyboard */
    window.addEventListener('keydown', function (e) {
      const code = e.code;
      if (code === 'Escape') {
        if (state.modal) { e.preventDefault(); closeModal(); }
        else if (state.screen === 'play' && !state.resultOpen) { e.preventDefault(); openModal('pause', {}); }
        else if (state.resultOpen && state.screen === 'play') { e.preventDefault(); handleResultAction(state.holeIndex === HOLES.length - 1 ? 'clubhouse' : 'next-hole'); }
        return;
      }
      if (state.modal) return;
      if (state.screen !== 'play') return;

      if (state.resultOpen) {
        if (code === 'KeyC') { e.preventDefault(); openModal('scorecard', {}); }
        else if (code === 'Enter') {
          if (!dom.resultCard.contains(document.activeElement)) {
            e.preventDefault();
            const b = dom.resultCard.querySelector('.btn-primary');
            if (b) b.click();
          }
        }
        return;
      }

      if (code === 'KeyA' || code === 'ArrowLeft') {
        e.preventDefault();
        if (!e.repeat) nudgeAim(-0.022);
        state.keys.left = true;
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        e.preventDefault();
        if (!e.repeat) nudgeAim(0.022);
        state.keys.right = true;
      } else if (code === 'Space') {
        e.preventDefault();
        if (e.repeat) return;
        if (state.phase === 'ready') startCharge('key', null);
      } else if (/^Digit[1-4]$/.test(code)) {
        e.preventDefault();
        selectClub(Number(code.slice(-1)) - 1);
      } else if (code === 'KeyC') {
        e.preventDefault(); openModal('scorecard', {});
      } else if (code === 'KeyM') {
        e.preventDefault(); toggleMute();
      }
    });
    window.addEventListener('keyup', function (e) {
      const code = e.code;
      if (code === 'KeyA' || code === 'ArrowLeft') state.keys.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') state.keys.right = false;
      if (code === 'Space') {
        if (state.phase === 'charging' && state.chargeSource === 'key') { e.preventDefault(); takeSwing(); }
      }
    });

    /* never leave a charge hanging */
    window.addEventListener('blur', function () {
      state.keys.left = false; state.keys.right = false;
      clearAimHold();
      if (state.phase === 'charging') cancelCharge();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        state.keys.left = false; state.keys.right = false;
        clearAimHold();
        if (state.phase === 'charging') cancelCharge();
      }
    });
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () { window.setTimeout(resize, 120); });
  }

  function resize() {
    view.w = window.innerWidth; view.h = window.innerHeight;
    view.dpr = Math.min(window.devicePixelRatio || 1, 2);
    view.portrait = isPortrait();
    dom.course.width = Math.round(view.w * view.dpr);
    dom.course.height = Math.round(view.h * view.dpr);
    dom.course.style.width = view.w + 'px';
    dom.course.style.height = view.h + 'px';
    if (state.phase === 'charging') cancelCharge();
    refreshInsets();
    cam.init = false;
  }

  /* ───────────── Boot ───────────── */

  let lastFrame = 0;
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    state.time = now / 1000;
    updateCamera(dt, false);
    update(dt, now);
    render();
    window.requestAnimationFrame(frame);
  }

  function init() {
    try { state.muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}
    Sound.muted = state.muted;

    /* Title shows the first hole even before a round begins. */
    state.rt = R.getRuntime(0);
    state.ball.x = HOLES[0].tee.x; state.ball.y = HOLES[0].tee.y;
    refreshBest();
    initTitle();
    updateHintCopy();
    buildClubButtons();
    muteIcons();
    state.currentLie = T.TEE;
    dom.liePill.textContent = 'TEE BOX'; dom.liePill.dataset.lie = 'tee';
    dom.hudLieNote.textContent = LIES[T.FAIRWAY].note;
    dom.hudClubInfo.textContent = CLUBS[0].name + ' · ' + CLUBS[0].yds + ' yds full';
    dom.course.width = view.w; dom.course.height = view.h;
    resize();
    bindEvents();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (state.screen === 'play') refreshInsets(); });
    lastFrame = performance.now();
    window.requestAnimationFrame(frame);
  }

  init();
})();
