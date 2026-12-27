/* Golf Challenge — course renderer. Builds each hole's terrain map and a
 * richly illustrated pre-rendered canvas the first time it is played.
 */
(function () {
  'use strict';

  const COURSE = window.GOLF_COURSE;
  const HOLES = COURSE.HOLES;
  const TAU = Math.PI * 2;
  const WORLD_W = 1280;
  const WORLD_H = 800;
  const BASE_SCALE = 1.5;
  const WIND_PX = 8.5;

  const T = { ROUGH: 0, FAIRWAY: 1, FRINGE: 2, GREEN: 3, SAND: 4, WATER: 5, TEE: 6 };

  const TREE_PALETTES = [
    { dark: '#1b5136', mid: '#256742', light: '#39834b', hi: '#74b25a' },
    { dark: '#184b39', mid: '#225f48', light: '#347a52', hi: '#66a769' },
    { dark: '#225a32', mid: '#2d7040', light: '#479052', hi: '#86c060' },
    { dark: '#3d5b2b', mid: '#557733', light: '#7a973c', hi: '#b8c65f' },
    { dark: '#163f3b', mid: '#1f5750', light: '#2f7361', hi: '#62a58a' }
  ];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ───────────── Path helpers ───────────── */

  function catmullSamples(pts, perSeg) {
    const out = [];
    if (pts.length === 1) return [{ x: pts[0].x, y: pts[0].y, w: pts[0].w }];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let j = 0; j < perSeg; j++) {
        const t = j / perSeg, t2 = t * t, t3 = t2 * t;
        out.push({
          x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
          w: lerp(p1.w, p2.w, t)
        });
      }
    }
    const last = pts[pts.length - 1];
    out.push({ x: last.x, y: last.y, w: last.w });
    return out;
  }

  function fairwayPath(pts) {
    const s = catmullSamples(pts, 10);
    const L = [], R = [], A = [];
    for (let i = 0; i < s.length; i++) {
      const prev = s[i - 1] || s[i], next = s[i + 1] || s[i];
      let tx = next.x - prev.x, ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      tx /= len; ty /= len;
      const r = s[i].w / 2;
      L.push({ x: s[i].x - ty * r, y: s[i].y + tx * r });
      R.push({ x: s[i].x + ty * r, y: s[i].y - tx * r });
      A.push(Math.atan2(ty, tx));
    }
    const p = new Path2D();
    p.moveTo(L[0].x, L[0].y);
    for (let i = 1; i < L.length; i++) p.lineTo(L[i].x, L[i].y);
    const last = s[s.length - 1], first = s[0];
    p.arc(last.x, last.y, last.w / 2, A[A.length - 1] + Math.PI / 2, A[A.length - 1] - Math.PI / 2, true);
    for (let i = R.length - 1; i >= 0; i--) p.lineTo(R[i].x, R[i].y);
    p.arc(first.x, first.y, first.w / 2, A[0] - Math.PI / 2, A[0] + Math.PI / 2, true);
    p.closePath();
    return p;
  }

  function ellipsePath(e, grow) {
    const p = new Path2D();
    p.ellipse(e.x, e.y, e.rx + (grow || 0), e.ry + (grow || 0), e.rot || 0, 0, TAU);
    return p;
  }

  function rotateXY(x, y, rot) {
    const c = Math.cos(rot), s = Math.sin(rot);
    return { x: x * c - y * s, y: x * s + y * c };
  }

  function blobPath(e, seed) {
    const r = mulberry32(seed * 7919 + 13);
    const n = 18, pts = [];
    const ph1 = r() * TAU, ph2 = r() * TAU, ph3 = r() * TAU;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU;
      const wob = 1 + 0.085 * Math.sin(t * 3 + ph1) + 0.06 * Math.sin(t * 5 + ph2) + 0.03 * Math.sin(t * 7 + ph3);
      let lx = Math.cos(t) * e.rx * wob, ly = Math.sin(t) * e.ry * wob;
      const q = rotateXY(lx, ly, e.rot || 0);
      pts.push({ x: e.x + q.x, y: e.y + q.y });
    }
    const p = new Path2D();
    p.moveTo((pts[0].x + pts[n - 1].x) / 2, (pts[0].y + pts[n - 1].y) / 2);
    for (let i = 0; i < n; i++) {
      const cur = pts[i], next = pts[(i + 1) % n];
      p.quadraticCurveTo(cur.x, cur.y, (cur.x + next.x) / 2, (cur.y + next.y) / 2);
    }
    p.closePath();
    return p;
  }

  function roundedRectRotated(cx, cy, w, h, r, rot) {
    const p = new Path2D();
    const c = Math.cos(rot), s = Math.sin(rot);
    const pt = (x, y) => [cx + x * c - y * s, cy + x * s + y * c];
    const x = -w / 2, y = -h / 2;
    let q = pt(x + r, y); p.moveTo(q[0], q[1]);
    q = pt(x + w - r, y); p.lineTo(q[0], q[1]);
    q = pt(x + w, y); let q2 = pt(x + w, y + r); p.quadraticCurveTo(q[0], q[1], q2[0], q2[1]);
    q = pt(x + w, y + h - r); p.lineTo(q[0], q[1]);
    q = pt(x + w, y + h); q2 = pt(x + w - r, y + h); p.quadraticCurveTo(q[0], q[1], q2[0], q2[1]);
    q = pt(x + r, y + h); p.lineTo(q[0], q[1]);
    q = pt(x, y + h); q2 = pt(x, y + h - r); p.quadraticCurveTo(q[0], q[1], q2[0], q2[1]);
    q = pt(x, y + r); p.lineTo(q[0], q[1]);
    q = pt(x, y); q2 = pt(x + r, y); p.quadraticCurveTo(q[0], q[1], q2[0], q2[1]);
    p.closePath();
    return p;
  }

  function traceRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ───────────── Grass texture ───────────── */

  let grassPattern = null;

  function makeGrassPattern() {
    const c = document.createElement('canvas');
    c.width = 220; c.height = 220;
    const x = c.getContext('2d');
    x.fillStyle = '#357240';
    x.fillRect(0, 0, 220, 220);
    const r = mulberry32(9173);
    const cols = ['rgba(28,84,48,.55)', 'rgba(80,137,68,.46)', 'rgba(56,112,58,.5)', 'rgba(104,156,80,.3)', 'rgba(25,78,45,.42)'];
    for (let i = 0; i < 1900; i++) {
      const px = r() * 220, py = r() * 220, len = 1.8 + r() * 4, dx = (r() - 0.5) * 2.4;
      const col = cols[(r() * cols.length) | 0], lw = 0.7 + r() * 0.9;
      for (let ox = -220; ox <= 220; ox += 220) {
        for (let oy = -220; oy <= 220; oy += 220) {
          const qx = px + ox, qy = py + oy;
          if (qx < -6 || qx > 226 || qy < -6 || qy > 226) continue;
          x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round';
          x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + dx, qy - len); x.stroke();
        }
      }
    }
    for (let i = 0; i < 110; i++) {
      const px = r() * 220, py = r() *220;
      x.fillStyle = r() < 0.5 ? 'rgba(120,170,90,.35)' : 'rgba(24,76,44,.35)';
      x.beginPath(); x.arc(px, py, 0.7 + r() * 0.9, 0, TAU); x.fill();
    }
    return c;
  }

  function getGrassPattern(ctx) {
    if (!grassPattern) grassPattern = makeGrassPattern();
    return ctx.createPattern(grassPattern, 'repeat');
  }

  /* ───────────── Runtime builder ───────────── */

  function terrainAtRt(rt, x, y) {
    const ix = x < 0 ? 0 : x >= WORLD_W ? WORLD_W - 1 : x | 0;
    const iy = y < 0 ? 0 : y >= WORLD_H ? WORLD_H - 1 : y | 0;
    return rt.terrain[iy * WORLD_W + ix];
  }

  function buildRuntime(index) {
    const def = HOLES[index];
    const rng = mulberry32(def.seed * 7919 + 11);
    const fairway = fairwayPath(def.fairway);
    const green = ellipsePath(def.green, 0);
    const fringe = ellipsePath(def.green, 14);
    const sand = def.sand.map(function (s, i) {
      return { def: s, path: blobPath(s, def.seed + i * 31 + 5) };
    });
    const water = def.water.map(function (w, i) {
      return { def: w, path: blobPath(w, def.seed + i * 47 + 9), glints: [], lilies: [] };
    });
    const first = def.fairway[0];
    const teeRot = Math.atan2(first.y - def.tee.y, first.x - def.tee.x);
    const teePath = roundedRectRotated(def.tee.x, def.tee.y, 64, 40, 10, teeRot);
    const rad = def.wind.deg * Math.PI / 180;
    const wind = {
      deg: def.wind.deg, mph: def.wind.mph,
      ax: Math.cos(rad) * def.wind.mph * WIND_PX,
      ay: Math.sin(rad) * def.wind.mph * WIND_PX
    };

    const rt = {
      index: index, def: def, fairway: fairway, green: green, fringe: fringe,
      sand: sand, water: water, teePath: teePath, teeRot: teeRot, wind: wind,
      terrain: null, trees: [], decor: [], base: null,
      stripeAngle: def.stripeAngle == null ? -0.45 : def.stripeAngle
    };

    /* terrain id map (R channel stores the terrain id) */
    const mapC = document.createElement('canvas');
    mapC.width = WORLD_W; mapC.height = WORLD_H;
    const mx = mapC.getContext('2d', { willReadFrequently: true });
    mx.fillStyle = '#000'; mx.fillRect(0, 0, WORLD_W, WORLD_H);
    function fillId(path, id) {
      mx.fillStyle = 'rgb(' + id + ',0,0)';
      mx.fill(path);
    }
    fillId(fairway, T.FAIRWAY);
    water.forEach(function (w) { fillId(w.path, T.WATER); });
    fillId(fringe, T.FRINGE);
    fillId(green, T.GREEN);
    sand.forEach(function (s) { fillId(s.path, T.SAND); });
    fillId(teePath, T.TEE);
    const data = mx.getImageData(0, 0, WORLD_W, WORLD_H).data;
    const terrain = new Uint8Array(WORLD_W * WORLD_H);
    for (let i = 0; i < terrain.length; i++) terrain[i] = data[i * 4];
    rt.terrain = terrain;

    /* water glints and lily pads, only where water actually exists */
    water.forEach(function (w) {
      const e = w.def;
      let tries = 0;
      while (w.glints.length < 13 && tries++ < 120) {
        const a = rng() * TAU, d = Math.sqrt(rng()) * 0.72;
        const q = rotateXY(Math.cos(a) * e.rx * d, Math.sin(a) * e.ry * d, e.rot || 0);
        const gx = e.x + q.x, gy = e.y + q.y;
        if (terrainAtRt(rt, gx, gy) !== T.WATER) continue;
        w.glints.push({ x: gx, y: gy, len: 7 + rng() * 17, phase: rng() * TAU, speed: 0.5 + rng() * 0.8, drift: 2 + rng() * 5, lw: 1.5 + rng() * 1.4 });
      }
      tries = 0;
      const lilyCount = Math.min(4, Math.floor(e.rx / 34));
      while (w.lilies.length < lilyCount && tries++ < 80) {
        const a = rng() * TAU, d = Math.sqrt(rng()) * 0.55;
        const q = rotateXY(Math.cos(a) * e.rx * d, Math.sin(a) * e.ry * d, e.rot || 0);
        const lx = e.x + q.x, ly = e.y + q.y;
        if (terrainAtRt(rt, lx, ly) !== T.WATER) continue;
        let ok = true;
        for (const other of w.lilies) if (Math.hypot(other.x - lx, other.y - ly) < 22) ok = false;
        if (!ok) continue;
        w.lilies.push({ x: lx, y: ly, r: 4.8 + rng() * 3.2, rot: rng() * TAU });
      }
    });

    /* flowers and little bushes on the rough */
    const trees = def.trees.map(function (t) { return { x: t.x, y: t.y, r: t.r }; });
    function nearTree(x, y, margin) {
      for (const t of trees) if (Math.hypot(t.x - x, t.y - y) < t.r * 0.9 + margin) return true;
      return false;
    }
    let attempts = 0;
    while (rt.decor.length < 34 && attempts++ < 900) {
      const x = 30 + rng() * (WORLD_W - 60), y = 30 + rng() * (WORLD_H - 60);
      if (terrainAtRt(rt, x, y) !== T.ROUGH) continue;
      if (nearTree(x, y, 16)) continue;
      if (Math.hypot(x - def.tee.x, y - def.tee.y) < 55) continue;
      if (rng() < 0.4) {
        const br = 7 + rng() * 7;
        let ok = true;
        for (let k = 0; k < 6; k++) {
          if (terrainAtRt(rt, x + Math.cos(k / 6 * TAU) * br * 1.5, y + Math.sin(k / 6 * TAU) * br * 1.5) !== T.ROUGH) { ok = false; break; }
        }
        if (!ok) continue;
        rt.decor.push({ type: 'bush', x: x, y: y, r: br, seed: rng() * 1000 });
      } else {
        const cols = ['#fff7df', '#ffe08a', '#ffb39b', '#f7f3e6', '#ffd166'];
        const col = cols[(rng() * cols.length) | 0];
        const pts = [], n = 2 + ((rng() * 3) | 0);
        for (let k = 0; k < n; k++) pts.push({ x: x + (rng() - 0.5) * 18, y: y + (rng() - 0.5) * 13, r: 1.4 + rng() * 1.3 });
        rt.decor.push({ type: 'flowers', pts: pts, col: col });
      }
    }

    /* deep border forest, kept off every playable surface */
    function canPlaceTree(x, y, r) {
      if (x < r * 0.7 || x > WORLD_W - r * 0.7 || y < r * 0.7 || y > WORLD_H - r * 0.7) return false;
      if (terrainAtRt(rt, x, y) !== T.ROUGH) return false;
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * TAU, rr = r * 0.82 + 4;
        if (terrainAtRt(rt, x + Math.cos(a) * rr, y + Math.sin(a) * rr) !== T.ROUGH) return false;
      }
      for (const t of trees) if (Math.hypot(t.x - x, t.y - y) < (r + t.r) * 0.74) return false;
      if (Math.hypot(x - def.tee.x, y - def.tee.y) < r + 78) return false;
      if (Math.hypot(x - def.cup.x, y - def.cup.y) < r + 92) return false;
      for (const d of rt.decor) if (Math.hypot(d.x - x, d.y - y) < r * 0.8) return false;
      return true;
    }
    const candidates = [];
    for (let x = 12; x < WORLD_W; x += 30) {
      candidates.push({ x: x + (rng() - 0.5) * 16, y: 12 + rng() * 52, r: 20 + rng() * 15 });
      candidates.push({ x: x + (rng() - 0.5) * 16, y: WORLD_H - 12 - rng() * 52, r: 20 + rng() * 15 });
    }
    for (let y = 16; y < WORLD_H; y += 34) {
      candidates.push({ x: 12 + rng() * 58, y: y + (rng() - 0.5) * 16, r: 20 + rng() * 15 });
      candidates.push({ x: WORLD_W - 12 - rng() * 58, y: y + (rng() - 0.5) * 16, r: 20 + rng() * 15 });
    }
    for (const c of candidates) {
      if (trees.length > 96) break;
      if (canPlaceTree(c.x, c.y, c.r)) trees.push(c);
    }
    trees.sort(function (a, b) { return a.y - b.y; });
    rt.trees = trees;

    rt.base = renderBase(rt);
    return rt;
  }

  /* ───────────── Base canvas painting ───────────── */

  function drawTree(b, tree) {
    const x = tree.x, y = tree.y, rad = tree.r;
    const seed = Math.abs(Math.floor(x * 13.37 + y * 7.77)) + 3;
    const r = mulberry32(seed * 99991 + 7);
    const idx = seed % 11 === 0 ? 3 : (seed % 4 === 0 ? 4 : (seed % 7 === 0 ? 1 : (seed % 5 === 0 ? 2 : 0)));
    const pal = TREE_PALETTES[idx];

    b.save();
    b.fillStyle = 'rgba(7,28,17,.32)';
    b.beginPath(); b.ellipse(x + rad * 0.26, y + rad * 0.32, rad * 0.98, rad * 0.72, 0, 0, TAU); b.fill();
    b.restore();

    b.fillStyle = '#4f3a22';
    b.beginPath(); b.arc(x + rad * 0.04, y + rad * 0.1, rad * 0.2, 0, TAU); b.fill();

    b.fillStyle = pal.dark;
    b.beginPath(); b.arc(x, y, rad * 0.82, 0, TAU); b.fill();

    const n = 9;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + (r() - 0.5) * 0.5;
      const d = rad * (0.38 + r() * 0.2);
      b.fillStyle = i % 2 ? pal.mid : pal.dark;
      b.beginPath(); b.arc(x + Math.cos(ang) * d, y + Math.sin(ang) * d * 0.88, rad * (0.38 + r() * 0.16), 0, TAU); b.fill();
    }
    for (let i = 0; i < 6; i++) {
      const ang = Math.PI * (0.85 + r() * 0.75);
      const d = rad * (0.14 + r() * 0.36);
      b.fillStyle = pal.mid;
      b.beginPath(); b.arc(x + Math.cos(ang) * d, y + Math.sin(ang) * d * 0.9, rad * (0.22 + r() * 0.18), 0, TAU); b.fill();
    }
    for (let i = 0; i < 7; i++) {
      const ang = Math.PI * (0.95 + r() * 0.65);
      const d = rad * (0.15 + r() * 0.4);
      b.fillStyle = pal.light;
      b.beginPath(); b.arc(x + Math.cos(ang) * d, y + Math.sin(ang) * d * 0.9, rad * (0.12 + r() * 0.12), 0, TAU); b.fill();
    }
    for (let i = 0; i < 6; i++) {
      b.fillStyle = pal.hi;
      b.globalAlpha = 0.4 + r() * 0.3;
      b.beginPath(); b.arc(x - rad * (0.1 + r() * 0.4) + (r() - 0.5) * rad * 0.25, y - rad * (0.05 + r() * 0.4), rad * (0.05 + r() * 0.06), 0, TAU); b.fill();
    }
    b.globalAlpha = 1;
    b.strokeStyle = 'rgba(255,255,255,.07)';
    b.lineWidth = Math.max(1.5, rad * 0.08);
    b.lineCap = 'round';
    b.beginPath(); b.arc(x, y, rad * 0.68, Math.PI * 1.08, Math.PI * 1.55); b.stroke();
  }

  function renderBase(rt) {
    const def = rt.def;
    const c = document.createElement('canvas');
    c.width = Math.round(WORLD_W * BASE_SCALE);
    c.height = Math.round(WORLD_H * BASE_SCALE);
    const b = c.getContext('2d');
    b.setTransform(BASE_SCALE, 0, 0, BASE_SCALE, 0, 0);

    /* 1 — rough */
    b.fillStyle = getGrassPattern(b);
    b.fillRect(0, 0, WORLD_W, WORLD_H);
    const rng = mulberry32(def.seed * 131 + 7);
    for (let i = 0; i < 34; i++) {
      const x = rng() * WORLD_W, y = rng() * WORLD_H, r = 70 + rng() * 190;
      const light = rng() < 0.45;
      const g = b.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, light ? 'rgba(112,166,84,.14)' : 'rgba(18,62,34,.15)');
      g.addColorStop(1, light ? 'rgba(112,166,84,0)' : 'rgba(18,62,34,0)');
      b.save(); b.translate(x, y); b.scale(1, 0.62); b.translate(-x, -y);
      b.fillStyle = g; b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill();
      b.restore();
    }

    /* 2 — fairway */
    b.save();
    b.fillStyle = 'rgba(7,30,18,.3)';
    b.translate(5, 7); b.fill(rt.fairway);
    b.restore();
    b.lineJoin = 'round';
    b.strokeStyle = '#2a6138'; b.lineWidth = 20; b.stroke(rt.fairway);
    b.strokeStyle = '#6b9f50'; b.lineWidth = 11; b.stroke(rt.fairway);
    b.fillStyle = '#6caa51'; b.fill(rt.fairway);
    b.save();
    b.clip(rt.fairway);
    b.save();
    b.translate(640, 400); b.rotate(rt.stripeAngle);
    for (let i = -28; i <= 28; i++) {
      b.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,.062)' : 'rgba(8,47,24,.045)';
      b.fillRect(i * 42, -1400, 42, 2800);
    }
    b.restore();
    b.globalAlpha = 0.16;
    b.fillStyle = getGrassPattern(b);
    b.fillRect(0, 0, WORLD_W, WORLD_H);
    b.globalAlpha = 1;
    /* soft light pool along the middle of the fairway */
    for (let i = 1; i < def.fairway.length - 1; i++) {
      const p = def.fairway[i];
      const g = b.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.w * 1.05);
      g.addColorStop(0, 'rgba(255,255,220,.11)'); g.addColorStop(1, 'rgba(255,255,220,0)');
      b.fillStyle = g; b.beginPath(); b.arc(p.x, p.y, p.w * 1.05, 0, TAU); b.fill();
    }
    b.restore();
    b.save();
    b.strokeStyle = 'rgba(18,62,32,.25)'; b.lineWidth = 2; b.stroke(rt.fairway);
    b.restore();

    /* 3 — water (before the island green so greens can sit on top) */
    rt.water.forEach(function (w) {
      const e = w.def;
      b.save(); b.fillStyle = 'rgba(7,30,18,.32)'; b.translate(4, 6); b.fill(w.path); b.restore();
      const g = b.createLinearGradient(e.x - e.rx, e.y - e.ry, e.x + e.rx, e.y + e.ry);
      g.addColorStop(0, '#1b7694'); g.addColorStop(0.5, '#2a93ad'); g.addColorStop(1, '#57c3d2');
      b.save();
      b.lineJoin = 'round';
      b.strokeStyle = 'rgba(22,64,46,.52)'; b.lineWidth = 13; b.stroke(w.path);
      b.fillStyle = g; b.fill(w.path);
      b.save();
      b.clip(w.path);
      b.strokeStyle = 'rgba(8,50,68,.5)'; b.lineWidth = 22; b.stroke(w.path);
      b.strokeStyle = 'rgba(96,208,224,.22)'; b.lineWidth = 7; b.stroke(w.path);
      const hg = b.createRadialGradient(e.x - e.rx * 0.3, e.y - e.ry * 0.35, 4, e.x, e.y, e.rx * 1.15);
      hg.addColorStop(0, 'rgba(155,240,250,.26)'); hg.addColorStop(0.5, 'rgba(80,190,215,.05)'); hg.addColorStop(1, 'rgba(4,38,58,.24)');
      b.fillStyle = hg; b.fillRect(e.x - e.rx - 30, e.y - e.ry - 30, e.rx * 2 + 60, e.ry * 2 + 60);
      for (const gl of w.glints.slice(0, 10)) {
        b.strokeStyle = 'rgba(5,45,65,.24)'; b.lineWidth = gl.lw; b.lineCap = 'round';
        b.beginPath(); b.moveTo(gl.x - gl.len * 0.35, gl.y + 3.5);
        b.quadraticCurveTo(gl.x, gl.y + 2, gl.x + gl.len * 0.4, gl.y + 3.5); b.stroke();
      }
      for (const l of w.lilies) {
        b.save(); b.translate(l.x, l.y); b.rotate(l.rot);
        b.fillStyle = 'rgba(5,35,25,.28)'; b.beginPath(); b.arc(1.6, 2.2, l.r, 0, TAU); b.fill();
        b.fillStyle = '#3d8c53'; b.beginPath(); b.moveTo(0, 0); b.arc(0, 0, l.r, -0.36, TAU - 0.36); b.closePath(); b.fill();
        b.strokeStyle = 'rgba(12,55,35,.55)'; b.lineWidth = 1; b.stroke();
        b.fillStyle = 'rgba(188,236,168,.46)'; b.beginPath(); b.arc(-l.r * 0.28, -l.r * 0.3, l.r * 0.28, 0, TAU); b.fill();
        b.restore();
      }
      b.restore();
      b.strokeStyle = 'rgba(255,255,255,.14)'; b.lineWidth = 1.6; b.stroke(w.path);
      b.restore();
    });

    /* 4 — green and fringe */
    b.save();
    b.fillStyle = 'rgba(7,30,18,.3)';
    b.beginPath(); b.ellipse(def.green.x + 5, def.green.y + 7, def.green.rx + 14, def.green.ry + 14, def.green.rot || 0, 0, TAU); b.fill();
    b.restore();
    b.fillStyle = '#82bb59'; b.fill(rt.fringe);
    b.strokeStyle = 'rgba(25,72,40,.42)'; b.lineWidth = 2.2; b.stroke(rt.fringe);
    b.save();
    b.clip(rt.fringe);
    b.strokeStyle = 'rgba(255,255,255,.16)'; b.lineWidth = 3; b.stroke(rt.fringe);
    b.restore();
    b.fillStyle = '#a7d86c'; b.fill(rt.green);
    b.save();
    b.clip(rt.green);
    b.save();
    b.translate(def.green.x, def.green.y); b.rotate((def.green.rot || 0) + rt.stripeAngle * 0.25);
    for (let i = -16; i <= 16; i++) {
      b.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,.072)' : 'rgba(10,58,25,.035)';
      b.fillRect(-500, i * 17, 1000, 17);
    }
    b.restore();
    const gg = b.createRadialGradient(def.green.x - def.green.rx * 0.3, def.green.y - def.green.ry * 0.35, 4, def.green.x, def.green.y, def.green.rx * 1.15);
    gg.addColorStop(0, 'rgba(255,255,255,.2)'); gg.addColorStop(0.55, 'rgba(255,255,255,0)'); gg.addColorStop(1, 'rgba(8,50,22,.17)');
    b.fillStyle = gg; b.fillRect(def.green.x - def.green.rx - 20, def.green.y - def.green.ry - 20, def.green.rx * 2 + 40, def.green.ry * 2 + 40);
    b.restore();
    b.save();
    b.strokeStyle = 'rgba(20,64,36,.3)'; b.lineWidth = 2.4; b.stroke(rt.green);
    b.restore();

    /* 5 — bunkers */
    rt.sand.forEach(function (s) {
      const e = s.def;
      b.save(); b.fillStyle = 'rgba(7,30,18,.3)'; b.translate(4, 5); b.fill(s.path); b.restore();
      b.save();
      b.lineJoin = 'round';
      b.strokeStyle = '#5e9348'; b.lineWidth = 8; b.stroke(s.path);
      const g = b.createLinearGradient(e.x - e.rx, e.y - e.ry, e.x + e.rx, e.y + e.ry);
      g.addColorStop(0, '#f9ecc6'); g.addColorStop(0.55, '#efdaa8'); g.addColorStop(1, '#d5b67c');
      b.fillStyle = g; b.fill(s.path);
      b.save(); b.clip(s.path);
      b.save(); b.translate(e.x, e.y); b.rotate((e.rot || 0) + 0.62);
      for (let yy = -e.rx * 1.3; yy <= e.rx * 1.3; yy += 10) {
        b.strokeStyle = 'rgba(120,88,40,.12)'; b.lineWidth = 2.2;
        b.beginPath(); b.moveTo(-e.rx * 1.5, yy); b.quadraticCurveTo(0, yy + 5, e.rx * 1.5, yy); b.stroke();
      }
      b.restore();
      b.strokeStyle = 'rgba(95,68,30,.4)'; b.lineWidth = 2.4; b.stroke(s.path);
      b.strokeStyle = 'rgba(255,255,255,.36)'; b.lineWidth = 3; b.stroke(s.path);
      b.restore();
      b.restore();
    });

    /* 6 — rough details: flowers and bushes */
    rt.decor.forEach(function (d) {
      if (d.type === 'flowers') {
        for (const p of d.pts) {
          b.fillStyle = 'rgba(8,35,20,.25)';
          b.beginPath(); b.arc(p.x + 1, p.y + 1.4, p.r + 0.8, 0, TAU); b.fill();
          b.fillStyle = d.col;
          b.beginPath(); b.arc(p.x, p.y, p.r, 0, TAU); b.fill();
          b.fillStyle = 'rgba(110,75,20,.55)';
          b.beginPath(); b.arc(p.x, p.y, p.r * 0.32, 0, TAU); b.fill();
        }
      } else {
        const rr = mulberry32(d.seed + 3);
        const r = d.r;
        b.fillStyle = 'rgba(7,28,17,.28)';
        b.beginPath(); b.ellipse(d.x + 3, d.y + 4, r * 1.5, r * 1.05, 0, 0, TAU); b.fill();
        const parts = [{ x: d.x, y: d.y, r: r * 1.05, c: '#1c5336' }, { x: d.x - r * 0.65, y: d.y + r * 0.15, r: r * 0.72, c: '#286542' }, { x: d.x + r * 0.62, y: d.y + r * 0.22, r: r * 0.76, c: '#245e3d' }, { x: d.x - r * 0.15, y: d.y - r * 0.42, r: r * 0.78, c: '#367b49' }];
        for (const p of parts) { b.fillStyle = p.c; b.beginPath(); b.arc(p.x, p.y, p.r, 0, TAU); b.fill(); }
        for (let i = 0; i < 4; i++) {
          b.fillStyle = 'rgba(120,176,90,.5)';
          b.beginPath(); b.arc(d.x - r * (0.1 + rr() * 0.6), d.y - r * (0.2 + rr() * 0.5), r * 0.16, 0, TAU); b.fill();
        }
      }
    });

    /* 7 — trees */
    rt.trees.forEach(function (t) { drawTree(b, t); });

    /* 8 — tee box */
    b.save();
    b.translate(def.tee.x, def.tee.y);
    b.rotate(rt.teeRot);
    b.fillStyle = 'rgba(6,26,16,.3)';
    traceRoundRect(b, -28, -15, 64, 40, 10); b.fill();
    b.fillStyle = '#2f7657';
    traceRoundRect(b, -32, -20, 64, 40, 10); b.fill();
    b.save();
    traceRoundRect(b, -32, -20, 64, 40, 10); b.clip();
    for (let i = -5; i <= 5; i++) {
      b.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.055)';
      b.fillRect(i * 8, -24, 8, 48);
    }
    b.restore();
    b.strokeStyle = 'rgba(255,255,255,.5)'; b.lineWidth = 2;
    traceRoundRect(b, -32, -20, 64, 40, 10); b.stroke();
    b.strokeStyle = 'rgba(5,30,20,.2)'; b.lineWidth = 1.4;
    traceRoundRect(b, -28, -16, 56, 32, 7); b.stroke();
    /* hole number on the tee turf */
    b.save();
    b.rotate(-rt.teeRot);
    b.fillStyle = 'rgba(247,243,230,.72)';
    b.font = '700 13px Outfit, sans-serif';
    b.textAlign = 'center'; b.textBaseline = 'middle';
    b.fillText(String(def.number), 0, -1);
    b.restore();
    /* two little chrome tee markers */
    [-24, 24].forEach(function (my) {
      b.fillStyle = 'rgba(5,25,16,.32)';
      b.beginPath(); b.ellipse(-9, my + 2, 5, 2.8, 0, 0, TAU); b.fill();
      b.fillStyle = '#f6efdc';
      b.beginPath(); b.arc(-12, my, 3.6, 0, TAU); b.fill();
      b.fillStyle = 'rgba(244,201,93,.9)';
      b.beginPath(); b.arc(-13, my - 1, 1.2, 0, TAU); b.fill();
    });
    b.restore();

    return c;
  }

  const runtimeCache = new Map();

  function getRuntime(index) {
    if (runtimeCache.has(index)) {
      const hit = runtimeCache.get(index);
      runtimeCache.delete(index); runtimeCache.set(index, hit);
      return hit;
    }
    const rt = buildRuntime(index);
    runtimeCache.set(index, rt);
    while (runtimeCache.size > 3) {
      const oldest = runtimeCache.keys().next().value;
      runtimeCache.delete(oldest);
    }
    return rt;
  }

  window.GOLF_RENDER = {
    T: T, TAU: TAU, WORLD_W: WORLD_W, WORLD_H: WORLD_H, WIND_PX: WIND_PX,
    TREE_PALETTES: TREE_PALETTES,
    clamp: clamp, lerp: lerp, mulberry32: mulberry32,
    terrainAtRt: terrainAtRt, getRuntime: getRuntime, getGrassPattern: getGrassPattern
  };
})();
