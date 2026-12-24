/* 圆明园 · 九州漫游 — 玩法、镜头、界面与声音 */
(function () {
  'use strict';
  const T = THREE, YMY = window.YMY, L = YMY.LAYOUT, POIS = L.POIS, PHASES = L.PHASES;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

  let renderer, scene, camera, world, character, gl;
  let started = false, enteredAt = 0, nowSec = 0, lastFrame = 0;
  let modal = null, photoMode = false, activePoi = null, nearPoi = null, currentLocId = null;
  let debugCam = null, debugNoMap = false;
  const discovered = new Set();
  const keys = new Set();
  const joy = { active: false, id: null, cx: 0, cy: 0, x: 0, y: 0 };
  let drag = null;
  let toastTimer = 0, lastMapDraw = 0, ready = false;

  const player = {
    x: L.START.x, z: L.START.z, rot: L.START.rot, speed: 0, moveAmt: 0,
    groundY: 0, renderY: 0, jumpY: 0, vy: 0, grounded: true
  };
  const cam = { yaw: 0, pitch: .2, dist: 12.5, look: new T.Vector3(0, 1.35, 60) };
  const heroTarget = new T.Vector3(-20, 2.4, -3);

  const phaseState = { index: 0, from: PHASES[0], to: PHASES[0], cur: PHASES[0], t: 1, dur: 1.6 };
  const locDefault = {
    id: 'roam', name: '园中漫游', en: 'A WALK IN THE GARDEN', cat: '镜湖烟柳', no: '— / 柒',
    poem: '水光潋滟，花影扶疏；移步换景，处处成诗。', hint: '打开舆图，选一处胜景前往', tip: ''
  };

  const MAP_BUILDINGS = [
    { x: 0, z: 89.2, w: 32, d: 9.0, rot: 0, c: '#b35743' },
    { x: -22.2, z: 82.2, w: 10, d: 6.2, rot: 0 }, { x: 22.2, z: 82.2, w: 10, d: 6.2, rot: 0 },
    { x: 0, z: 5.5, w: 24.5, d: 10.5, rot: 0, c: '#b35743' }, { x: 0, z: -4.3, w: 17, d: 7.5, rot: 0 },
    { x: 0, z: -57.3, w: 21, d: 10.0, rot: 0, c: '#4e7a70' },
    { x: -16.7, z: -51.8, w: 6.5, d: 6.5, rot: Math.PI / 4 }, { x: 16.7, z: -51.8, w: 6.5, d: 6.5, rot: Math.PI / 4 },
    { x: -65, z: 2.0, w: 7.2, d: 7.2, rot: 0, c: '#557c74' },
    { x: -60.9, z: 2.0, w: 5.8, d: 4.2, rot: 0 }, { x: -60.0, z: 4.8, w: 5.6, d: 4.0, rot: Math.PI / 2 },
    { x: -65.0, z: 5.85, w: 5.6, d: 4.0, rot: Math.PI / 2 }, { x: -67.2, z: 7.35, w: 5.6, d: 4.0, rot: 0 },
    { x: -69.1, z: 2.0, w: 5.8, d: 4.2, rot: 0 }, { x: -70.0, z: -.85, w: 5.6, d: 4.0, rot: Math.PI / 2 },
    { x: -65.0, z: -1.85, w: 5.6, d: 4.0, rot: Math.PI / 2 }, { x: -62.9, z: -3.35, w: 5.6, d: 4.0, rot: 0 },
    { x: 65.8, z: -17, w: 32.0, d: 18.2, rot: -Math.PI / 2, c: '#c0a06b' },
    { x: 58, z: 57.6, w: 13.0, d: 7.4, rot: 0, c: '#8a7e62' }, { x: 68.5, z: 68.3, w: 5.2, d: 5.2, rot: Math.PI / 4, c: '#9f885d' }
  ];
  const MAP_CIRCLES = [
    { x: -41.5, z: -31.5, r: 4.2, c: '#4f7d72' }, { x: -57, z: -17, r: 6.4, c: '#76a7a0' }, { x: 56.2, z: -17, r: 7.6, c: '#76a7a0' }
  ];
  const MAP_DOCK = [{ x: -60, z: 12, r: 2.9 }, { x: -63, z: -42, r: 2.9 }];

  /* ============================================================
     音声：风、水、鸟与五声音阶的古琴泛音，全部程序化合成
     ============================================================ */
  const audio = {
    ctx: null, master: null, enabled: false, timer: null, nodes: null,
    init() {
      if (this.ctx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        const ctx = this.ctx = new AC();
        const master = this.master = ctx.createGain(); master.gain.value = 0.0001; master.connect(ctx.destination);
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
        const data = buffer.getChannelData(0); let last = 0;
        for (let i = 0; i < data.length; i++) { const white = Math.random() * 2 - 1; last = last * .97 + white * .03; data[i] = last * 2.6 + white * .08; }
        function noiseLayer(freq, q, gain, type) {
          const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
          const f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
          const g = ctx.createGain(); g.gain.value = gain;
          src.connect(f); f.connect(g); g.connect(master); src.start(); return { src, g, f };
        }
        const wind = noiseLayer(360, .55, .12, 'lowpass'); const water = noiseLayer(1600, .62, .035, 'bandpass');
        // 风息起伏
        const lfo = ctx.createOscillator(); lfo.frequency.value = .075; const lg = ctx.createGain(); lg.gain.value = .05; lfo.connect(lg); lg.connect(wind.g.gain); lfo.start();
        const lfo2 = ctx.createOscillator(); lfo2.frequency.value = .046; const lg2 = ctx.createGain(); lg2.gain.value = 160; lfo2.connect(lg2); lg2.connect(wind.f.frequency); lfo2.start();
        this.nodes = { buffer, wind, water };
        return true;
      } catch (e) { console.warn('audio init failed', e); return false; }
    },
    async enable() {
      if (!this.init()) return;
      try { await this.ctx.resume(); } catch (e) { return; }
      this.enabled = true;
      const t = this.ctx.currentTime; this.master.gain.cancelScheduledValues(t); this.master.gain.setTargetAtTime(.36, t, 1.2);
      document.body.classList.add('sound-on'); this.ui(); this.schedule();
    },
    disable() {
      this.enabled = false; if (this.master && this.ctx) this.master.gain.setTargetAtTime(.0001, this.ctx.currentTime, .25);
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      document.body.classList.remove('sound-on'); this.ui();
    },
    toggle() { if (this.enabled) this.disable(); else this.enable(); },
    ui() {
      const b = $('#audioBtn'); if (!b) return;
      b.classList.toggle('active', this.enabled); b.setAttribute('aria-pressed', this.enabled ? 'true' : 'false');
    },
    schedule() {
      if (this.timer) clearInterval(this.timer);
      this.timer = setInterval(() => {
        if (!this.enabled || !this.ctx || this.ctx.state !== 'running' || document.hidden) return;
        if (Math.random() < .86) this.pluck();
        if (Math.random() < .28) this.chirp();
      }, 2300);
      setTimeout(() => { if (this.enabled) this.pluck(523.25, .05); }, 1200);
    },
    pan(x) { if (this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = clamp(x, -1, 1); return p; } return this.ctx.createGain(); },
    pluck(freq, vol) {
      if (!this.enabled || !this.ctx) return;
      const ctx = this.ctx, t = ctx.currentTime + .02;
      freq = freq || [196, 220, 246.94, 293.66, 329.63, 392, 440, 587.33, 659.25, 783.99][Math.floor(Math.random() * 10)];
      vol = vol || (.045 + Math.random() * .035);
      const out = ctx.createGain(); out.gain.value = 0; const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 1700; filter.Q.value = .4;
      const pan = this.pan((Math.random() * 2 - 1) * .65); out.connect(filter); filter.connect(pan); pan.connect(this.master);
      const a = ctx.createOscillator(), b = ctx.createOscillator(); a.type = 'triangle'; b.type = 'sine';
      a.frequency.value = freq; b.frequency.value = freq * 2.003;
      const ga = ctx.createGain(), gb = ctx.createGain(); ga.gain.value = 1; gb.gain.value = .23;
      a.connect(ga); b.connect(gb); ga.connect(out); gb.connect(out);
      a.frequency.setValueAtTime(freq * 1.006, t); a.frequency.exponentialRampToValueAtTime(freq, t + .09);
      out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(vol, t + .015); out.gain.exponentialRampToValueAtTime(.0001, t + 2.9);
      a.start(t); b.start(t); a.stop(t + 3.05); b.stop(t + 3.05);
      if (Math.random() < .45) setTimeout(() => { if (this.enabled) this.pluck(freq * 1.5, vol * .55); }, 520 + Math.random() * 440);
    },
    chime() {
      if (!this.enabled || !this.ctx) return;
      const fs = [523.25, 659.25, 783.99];
      fs.forEach((f, i) => setTimeout(() => { if (this.enabled) this.pluck(f, .06); }, i * 130));
    },
    chirp() {
      if (!this.enabled || !this.ctx) return;
      const ctx = this.ctx, base = 1900 + Math.random() * 1600, t0 = ctx.currentTime + Math.random() * .6, n = 2 + Math.floor(Math.random() * 3);
      const pan = this.pan((Math.random() * 2 - 1) * .8); pan.connect(this.master);
      for (let i = 0; i < n; i++) {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; const t = t0 + i * .115;
        o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * 1.45, t + .055); o.frequency.exponentialRampToValueAtTime(base * .95, t + .11);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.018, t + .018); g.gain.exponentialRampToValueAtTime(.0001, t + .13);
        o.connect(g); g.connect(pan); o.start(t); o.stop(t + .15);
      }
    }
  };

  /* ============================================================
     地形碰撞、可行走桥面与地面高度
     ============================================================ */
  function distSegSq(x, z, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    let t = ((x - ax) * dx + (z - az) * dz) / l2; t = clamp(t, 0, 1);
    const px = ax + dx * t, pz = az + dz * t; return { d2: (x - px) * (x - px) + (z - pz) * (z - pz), t };
  }
  function walkInfo(x, z) {
    let allowed = false, y = 0, kind = '';
    for (const w of L.WALKS) {
      if (w.pts) {
        for (let i = 0; i < w.pts.length - 1; i++) {
          const a = w.pts[i], b = w.pts[i + 1], r = distSegSq(x, z, a[0], a[1], b[0], b[1]);
          if (r.d2 < Math.pow(w.half - .34, 2)) {
            allowed = true;
            if (w.kind === 'stone') {
              const edge = smoothstep(r.t / .07) * smoothstep((1 - r.t) / .07);
              y = Math.max(y, edge * (.285 + w.arch * Math.sin(Math.PI * r.t)));
              kind = 'stone';
            } else { y = Math.max(y, .335); kind = 'wood'; }
          }
        }
      }
      if (w.circle && Math.hypot(x - w.circle.cx, z - w.circle.cz) < w.circle.r - .32) {
        allowed = true; y = Math.max(y, .36); kind = 'wood';
      }
    }
    return { allowed, y, kind };
  }
  function islandAt(x, z) {
    for (const is of L.ISLANDS) {
      const dx = (x - is.cx) / is.walkRx, dz = (z - is.cz) / is.walkRz;
      if (dx * dx + dz * dz < 1) return true;
    }
    return false;
  }
  function groundHeightAt(x, z) {
    const wi = walkInfo(x, z);
    if (wi.allowed) return wi.y;
    if (islandAt(x, z)) return .046;
    return 0;
  }
  function pointInColliderBox(b, x, z, r) {
    const dx = x - b.x, dz = z - b.z, c = Math.cos(b.rot), s = Math.sin(b.rot);
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    return Math.abs(lx) < b.hw + r && Math.abs(lz) < b.hd + r;
  }
  function isBlocked(x, z, r) {
    r = r === undefined ? .46 : r;
    if (Math.abs(x) > 92.2 || Math.abs(z) > 92.0) return true;
    const wi = walkInfo(x, z);
    if (!wi.allowed && !islandAt(x, z)) {
      for (const lake of L.LAKES) if (L.waterContains(lake, x, z, .32)) return true;
    }
    for (const c of world.colliders.circles) {
      const rr = c.r + r * .68; if ((x - c.x) * (x - c.x) + (z - c.z) * (z - c.z) < rr * rr) return true;
    }
    for (const b of world.colliders.boxes) if (pointInColliderBox(b, x, z, r * .72)) return true;
    return false;
  }
  function cameraBlocked(x, z) {
    for (const b of world.colliders.boxes) if (pointInColliderBox(b, x, z, .25)) return true;
    for (const c of world.colliders.circles) {
      if (c.r > 1.45) { const rr = c.r + .25; if ((x - c.x) * (x - c.x) + (z - c.z) * (z - c.z) < rr * rr) return true; }
    }
    return false;
  }
  function cameraPosFor(target, dist, yaw, pitch) {
    const cp = Math.cos(pitch), cy = Math.sin(pitch);
    let d = dist, x = 0, y = 0, z = 0;
    for (let i = 0; i < 7; i++) {
      x = target.x + Math.sin(yaw) * cp * d;
      z = target.z + Math.cos(yaw) * cp * d;
      y = target.y + cy * d;
      if (!cameraBlocked(x, z)) break;
      d *= .84;
    }
    const floor = groundHeightAt(x, z) + .62;
    if (y < floor) y = floor;
    return new T.Vector3(x, y, z);
  }
  function snapCamera() {
    const target = new T.Vector3(player.x, player.renderY + player.jumpY * .55 + 1.36, player.z);
    cam.look.copy(target);
    camera.position.copy(cameraPosFor(target, cam.dist, cam.yaw, cam.pitch));
    if (!debugCam) camera.lookAt(cam.look);
  }

  /* ============================================================
     入园、景点、印记与界面
     ============================================================ */
  function buildStampList() {
    $('#stampList').innerHTML = POIS.map(p => `<li class="stamp-item" data-id="${p.id}"><span class="stamp-no">${p.no}</span><span class="stamp-name">${p.name}</span><span class="stamp-dot"></span></li>`).join('');
    updateStampUI();
  }
  function buildTravelList() {
    $('#travelList').innerHTML = POIS.map(p => `<button class="travel-item" type="button" data-id="${p.id}"><span class="travel-no">${p.no}</span><span class="travel-info"><b>${p.name}</b><small>${p.cat} · ${p.en}</small></span><span class="travel-state">前往</span></button>`).join('');
    $('#travelList').addEventListener('click', e => {
      const b = e.target.closest('.travel-item'); if (!b) return; travelTo(b.dataset.id);
    });
    updateTravelUI();
  }
  function updateStampUI() {
    $('#stampCount').textContent = discovered.size;
    $('#stampProgress').style.width = (discovered.size / POIS.length * 100) + '%';
    $$('#stampList .stamp-item').forEach(li => {
      li.classList.toggle('stamped', discovered.has(li.dataset.id));
      li.classList.toggle('near', !!(nearPoi && nearPoi.id === li.dataset.id));
    });
    const mp = $('#mapProgress'); if (mp) mp.textContent = `已寻访 ${discovered.size} / ${POIS.length}`;
    updateTravelUI();
  }
  function updateTravelUI() {
    $$('#travelList .travel-item').forEach(btn => {
      const id = btn.dataset.id, has = discovered.has(id);
      btn.classList.toggle('stamped', has); btn.classList.toggle('current', !!(activePoi && activePoi.id === id));
      const st = btn.querySelector('.travel-state'); if (st) st.textContent = has ? '已得印记' : '前往';
    });
  }
  function showToast(title, text, seal) {
    const el = $('#toast'); clearTimeout(toastTimer);
    el.innerHTML = `<span class="toast-seal">${seal || '印'}</span><span class="toast-copy"><b>${title}</b><small>${text}</small></span>`;
    el.classList.add('show'); toastTimer = setTimeout(() => el.classList.remove('show'), 3600);
  }
  function discover(poi, silent) {
    if (discovered.has(poi.id)) return false;
    discovered.add(poi.id); updateStampUI();
    if (!silent) { showToast('新得印记 · ' + poi.name, `第 ${discovered.size} / ${POIS.length} 枚园林印记已收入行囊`, poi.no); audio.chime(); }
    if (discovered.size === POIS.length) {
      setTimeout(() => { showToast('七景同游 · 满载而归', '七枚印记已集齐。愿你常忆此园清风与花影。', '圆'); audio.chime(); }, silent ? 600 : 3900);
    }
    if (modal === 'map') drawBigMap();
    return true;
  }
  function poiDist(poi) { return Math.hypot(player.x - poi.stamp.x, player.z - poi.stamp.z); }
  function currentLocationInfo() {
    let best = null, bd = 1e9;
    for (const p of POIS) { const d = poiDist(p); if (d < bd) { bd = d; best = p; } }
    if (best && bd < 28) return { poi: best, dist: Math.max(0, bd - best.stamp.r * .65) };
    return { poi: null, dist: 0 };
  }
  function setLocationVisual(loc, force) {
    const id = loc ? loc.id : 'roam'; if (id === currentLocId && !force) return;
    currentLocId = id;
    const d = loc || locDefault;
    const card = $('#locCard');
    $('#locCat').textContent = d.cat; $('#locNo').textContent = d.no; $('#locName').textContent = d.name;
    $('#locEn').textContent = d.en; $('#locPoem').textContent = d.poem; $('#locHint').textContent = d.hint;
    const info = currentLocationInfo();
    $('#locDist').textContent = loc ? (poiDist(loc) <= loc.stamp.r ? '已入景中' : `距此约 ${Math.round(info.dist)} 步`) : '漫步';
    $('#photoLoc').textContent = d.name;
    card.classList.remove('switching'); void card.offsetWidth; card.classList.add('switching');
  }
  function updateNearAndLocation(force) {
    let best = null, bestGap = 1e9;
    for (const p of POIS) { const gap = poiDist(p) - p.stamp.r; if (gap < 2.6 && gap < bestGap) { best = p; bestGap = gap; } }
    if (best !== nearPoi || force) {
      nearPoi = best;
      $$('#stampList .stamp-item').forEach(li => li.classList.toggle('near', !!(nearPoi && li.dataset.id === nearPoi.id)));
      const hint = $('#interactHint');
      if (nearPoi && started && !modal && !photoMode) { hint.hidden = false; $('#interactName').textContent = nearPoi.name; }
      else hint.hidden = true;
    }
    const info = currentLocationInfo();
    const newLoc = info.poi || null;
    if ((newLoc && newLoc.id) !== currentLocId) setLocationVisual(newLoc, false);
    else if (force) setLocationVisual(newLoc || null, true);
  }
  function updateInfoButton() {
    const hint = $('#interactHint');
    hint.hidden = !(started && nearPoi && !modal && !photoMode);
    if (nearPoi) $('#interactName').textContent = nearPoi.name;
  }
  function openInfo(poi) {
    if (!poi) return;
    activePoi = poi;
    $('#infoNo').textContent = `${poi.no} / 柒`; $('#infoCat').textContent = poi.cat;
    $('#infoName').textContent = poi.name; $('#infoEn').textContent = poi.en;
    $('#infoPoem').textContent = poi.poem; $('#infoBody').textContent = poi.body; $('#infoTip').textContent = poi.tip;
    const overlay = $('#infoOverlay'); overlay.setAttribute('aria-hidden', 'false'); modal = 'info';
    keys.clear(); updateInfoButton(); updateTravelUI(); audio.pluck(392, .025);
  }
  function closeOverlay(name) {
    const map = { info: '#infoOverlay', map: '#mapOverlay', help: '#helpOverlay' };
    if (name === 'all') { for (const k in map) $(map[k]).setAttribute('aria-hidden', 'true'); modal = null; }
    else if (map[name]) { $(map[name]).setAttribute('aria-hidden', 'true'); if (modal === name) modal = null; }
    if (name === 'info' || name === 'all') { activePoi = null; updateTravelUI(); }
    updateInfoButton();
  }
  function openMap() {
    if (modal) return; modal = 'map'; keys.clear(); updateInfoButton(); drawBigMap();
    $('#mapOverlay').setAttribute('aria-hidden', 'false'); updateTravelUI(); audio.pluck(329.63, .025);
  }
  function drawBigMap() { const c = $('#bigMap'); if (c) drawMap(c, true); }
  function openHelp() {
    if (modal) return; keys.clear(); modal = 'help'; updateInfoButton();
    $('#helpOverlay').setAttribute('aria-hidden', 'false');
  }
  function travelTo(id) {
    const poi = POIS.find(p => p.id === id); if (!poi) return;
    closeOverlay('all');
    player.x = poi.view.x; player.z = poi.view.z; player.rot = poi.view.rot || Math.PI;
    player.vy = 0; player.jumpY = 0; player.grounded = true; player.speed = 0;
    player.groundY = groundHeightAt(player.x, player.z); player.renderY = player.groundY;
    cam.yaw = poi.view.yaw; cam.pitch = poi.view.pitch; cam.dist = poi.view.dist;
    character.root.position.set(player.x, player.renderY, player.z); character.root.rotation.y = player.rot;
    snapCamera(); updateNearAndLocation(true);
    const isNew = discover(poi, false);
    drawMap($('#minimap'), false); drawBigMap();
    if (!isNew) showToast(poi.name, poi.poem, poi.no);
  }
  function enterWorld() {
    if (!ready || started) return;
    started = true; enteredAt = nowSec;
    document.body.classList.add('entered');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    $('#hud').setAttribute('aria-hidden', 'false');
    $('#startScreen').setAttribute('aria-hidden', 'true');
    if (!audio.enabled) audio.enable();
    updateNearAndLocation(true);
    const firstPoi = nearPoi;
    if (firstPoi && poiDist(firstPoi) <= firstPoi.stamp.r) setTimeout(() => { if (started) discover(firstPoi, false); }, 1000);
    if (nearPoi) updateInfoButton();
    // 轻移镜头落位
    cam.look.copy(heroTarget);
    drawMap($('#minimap'), false);
  }
  function updatePhotoUI() {
    document.body.classList.toggle('photo-mode', photoMode);
    $('#photoHud').setAttribute('aria-hidden', photoMode ? 'false' : 'true');
    updateInfoButton(); updateNearAndLocation(false);
    if (photoMode) { const info = currentLocationInfo(); $('#photoLoc').textContent = (info.poi || locDefault).name; }
  }
  function setPhoto(on) {
    if (!started) return;
    if (!!on === photoMode) return;
    photoMode = !!on; if (photoMode) closeOverlay('all');
    updatePhotoUI();
  }
  function togglePhoto() { setPhoto(!photoMode); }
  function setPhase(i, instant) {
    i = clamp(i | 0, 0, PHASES.length - 1); phaseState.index = i;
    $$('.time-switch button').forEach(b => b.classList.toggle('active', +b.dataset.phase === i));
    phaseState.from = phaseState.cur; phaseState.to = PHASES[i]; phaseState.t = instant ? 1 : 0; phaseState.dur = 1.8;
    if (instant) { phaseState.cur = PHASES[i]; world.applyPhase(PHASES[i]); }
    audio.pluck(293.66 + i * 36, .022);
  }
  function interpolatePhase(a, b, t) {
    const out = {};
    const isHex = v => typeof v === 'string' && v[0] === '#';
    for (const k of Object.keys(b)) {
      const va = a[k], vb = b[k];
      if (isHex(vb)) out[k] = '#' + new T.Color(va).lerp(new T.Color(vb), t).getHexString();
      else if (Array.isArray(vb)) out[k] = vb.map((v, j) => lerp(va[j], v, t));
      else if (typeof vb === 'number') out[k] = lerp(va, vb, t);
      else out[k] = t < .5 ? va : vb;
    }
    return out;
  }

  /* ============================================================
     舆图——手绘气质的园林总图
     ============================================================ */
  let mapMarkers = [];
  function drawSmooth(ctx, pts, close) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); }
    ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); if (close) ctx.closePath();
  }
  function drawMap(canvas, detailed) {
    if (!canvas) return;
    const W = canvas.width, H = canvas.height, c = canvas.getContext('2d');
    const S = W / 207, H2 = H / 2, ox = W / 2, X = x => ox + x * S, Z = z => H2 + z * S;
    const rnd = YMY.rng(86123);
    c.clearRect(0, 0, W, H);
    // 宣纸底
    const bg = c.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#d9d3b9'); bg.addColorStop(.5, '#d0ccb0'); bg.addColorStop(1, '#c6c5a7');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    // 草地肌理色斑
    for (let i = 0; i < (detailed ? 70 : 30); i++) {
      const x = rnd() * W, y = rnd() * H, rr = (30 + rnd() * 70) * (S / 5);
      const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, rnd() > .5 ? 'rgba(156,166,123,.25)' : 'rgba(109,133,100,.22)'); g.addColorStop(1, 'rgba(100,120,90,0)');
      c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    // 杏林晕染
    let g = c.createRadialGradient(X(58), Z(64), 0, X(58), Z(64), 27 * S); g.addColorStop(0, 'rgba(220,156,166,.45)'); g.addColorStop(.7, 'rgba(215,160,170,.2)'); g.addColorStop(1, 'rgba(215,160,170,0)');
    c.fillStyle = g; c.fillRect(X(26), Z(33), 64 * S, 64 * S);
    // 林木团簇：避开水面
    function waterNear(x, z) { for (const l of L.LAKES) { if (L.waterContains(l, x, z, 1.8)) return l; } return null; }
    const treeColors = ['rgba(80,108,76,.52)', 'rgba(108,131,86,.48)', 'rgba(60,91,72,.44)', 'rgba(136,142,98,.4)'];
    for (let i = 0; i < (detailed ? 240 : 100); i++) {
      const x = (rnd() * 2 - 1) * 88, z = (rnd() * 2 - 1) * 86;
      if (waterNear(x, z)) continue;
      const rr = (1.2 + rnd() * 1.8) * S;
      c.fillStyle = treeColors[Math.floor(rnd() * treeColors.length)];
      c.beginPath(); c.arc(X(x), Z(z), rr, 0, 7); c.fill();
      if (detailed && i % 2 === 0) { c.beginPath(); c.arc(X(x) + rr * .6, Z(z) + rr * .3, rr * .72, 0, 7); c.fill(); }
    }
    // 广场
    for (const pl of L.PLAZAS) {
      c.fillStyle = pl.id === 'blossom-court' ? '#c9c29b' : '#dbd2b9';
      if (pl.type === 'rect') {
        c.fillRect(X(pl.x - pl.w / 2), Z(pl.z - pl.d / 2), pl.w * S, pl.d * S);
        c.strokeStyle = 'rgba(119,103,75,.45)'; c.lineWidth = Math.max(1.2, S * .22); c.strokeRect(X(pl.x - pl.w / 2), Z(pl.z - pl.d / 2), pl.w * S, pl.d * S);
      } else { c.beginPath(); c.ellipse(X(pl.x), Z(pl.z), pl.rx * S, pl.rz * S, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(119,103,75,.4)'; c.lineWidth = Math.max(1.2, S * .2); c.stroke(); }
    }
    // 道路
    for (const pass of [0, 1]) for (const p of L.PATHS) {
      drawSmooth(c, p.pts.map(q => [X(q[0]), Z(q[1])]), false); c.lineCap = 'round'; c.lineJoin = 'round';
      c.strokeStyle = pass === 0 ? 'rgba(125,109,82,.55)' : (p.kind === 'axis' ? '#e3d7bc' : '#dbcfb3');
      c.lineWidth = (p.w + (pass === 0 ? 1.4 : 0)) * S; c.stroke();
    }
    // 木栈道
    for (const w of L.WALKS) if (w.kind === 'wood') {
      if (w.pts) { drawSmooth(c, w.pts.map(q => [X(q[0]), Z(q[1])]), false); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#b7a083'; c.lineWidth = w.half * 2 * S; c.stroke(); c.strokeStyle = 'rgba(248,236,211,.6)'; c.lineWidth = Math.max(1, S * .26); c.stroke(); }
      if (w.circle) { c.fillStyle = '#b7a083'; c.beginPath(); c.arc(X(w.circle.cx), Z(w.circle.cz), w.circle.r * S, 0, 7); c.fill(); }
    }
    // 桥
    for (const w of L.WALKS) if (w.kind === 'stone') {
      const a = w.pts[0], b = w.pts[1];
      c.strokeStyle = '#f3e9d2'; c.lineCap = 'round'; c.lineWidth = w.half * 2 * S; c.beginPath(); c.moveTo(X(a[0]), Z(a[1])); c.lineTo(X(b[0]), Z(b[1])); c.stroke();
      c.strokeStyle = 'rgba(128,107,76,.58)'; c.lineWidth = Math.max(1, S * .28); c.beginPath(); c.moveTo(X(a[0]), Z(a[1])); c.lineTo(X(b[0]), Z(b[1])); c.stroke();
    }
    // 湖泊
    for (const lake of L.LAKES) {
      c.save(); c.beginPath(); c.ellipse(X(lake.cx), Z(lake.cz), (lake.rx + .7) * S, (lake.rz + .7) * S, 0, 0, 7);
      c.fillStyle = '#e5dcc5'; c.fill();
      c.beginPath(); c.ellipse(X(lake.cx), Z(lake.cz), lake.rx * S, lake.rz * S, 0, 0, 7);
      const wg = c.createRadialGradient(X(lake.cx - lake.rx * .25), Z(lake.cz - lake.rz * .3), 2, X(lake.cx), Z(lake.cz), Math.max(lake.rx, lake.rz) * S);
      wg.addColorStop(0, '#9cc3b6'); wg.addColorStop(.6, '#7ba8a2'); wg.addColorStop(1, '#63938f'); c.fillStyle = wg; c.fill();
      c.strokeStyle = 'rgba(241,231,207,.75)'; c.lineWidth = Math.max(1.5, S * .36); c.stroke();
      // 波纹
      c.strokeStyle = 'rgba(238,247,232,.3)'; c.lineWidth = Math.max(1, S * .16);
      for (let k = 0; k < (detailed ? 7 : 3); k++) { const px = lake.cx + (rnd() - .5) * lake.rx * 1.1, pz = lake.cz + (rnd() - .5) * lake.rz * 1.1, ww = (2 + rnd() * 3) * S; c.beginPath(); c.moveTo(X(px - ww), Z(pz)); c.quadraticCurveTo(X(px), Z(pz + S * .6), X(px + ww), Z(pz)); c.stroke(); }
      c.restore();
    }
    // 湖心岛
    for (const is of L.ISLANDS) {
      c.save(); c.beginPath(); c.ellipse(X(is.cx), Z(is.cz), (is.rx + .8) * S, (is.rz + .8) * S, 0, 0, 7); c.fillStyle = '#e6dcc3'; c.fill();
      c.beginPath(); c.ellipse(X(is.cx), Z(is.cz), is.rx * S, is.rz * S, 0, 0, 7); c.fillStyle = '#c9c8a8'; c.fill(); c.strokeStyle = '#f0e8d3'; c.lineWidth = Math.max(1.5, S * .32); c.stroke();
      c.restore();
    }
    // 建筑：朱瓦小印
    for (const b of MAP_BUILDINGS) {
      c.save(); c.translate(X(b.x), Z(b.z)); c.rotate(-(b.rot || 0));
      c.fillStyle = 'rgba(38,50,38,.18)'; c.fillRect(-b.w / 2 * S + S * .4, -b.d / 2 * S + S * .55, b.w * S, b.d * S);
      c.fillStyle = b.c || '#b2614b'; c.fillRect(-b.w / 2 * S, -b.d / 2 * S, b.w * S, b.d * S);
      c.strokeStyle = 'rgba(67,41,31,.58)'; c.lineWidth = Math.max(1, S * .24); c.strokeRect(-b.w / 2 * S, -b.d / 2 * S, b.w * S, b.d * S);
      c.strokeStyle = 'rgba(255,236,196,.45)'; c.lineWidth = Math.max(.8, S * .14); c.beginPath(); c.moveTo(-b.w * .36 * S, 0); c.lineTo(b.w * .36 * S, 0); c.stroke();
      c.restore();
    }
    for (const cdat of MAP_CIRCLES) {
      c.fillStyle = cdat.c; c.beginPath(); c.arc(X(cdat.x), Z(cdat.z), cdat.r * S, 0, 7); c.fill();
      c.strokeStyle = 'rgba(247,236,212,.85)'; c.lineWidth = Math.max(1.2, S * .3); c.stroke();
      c.fillStyle = '#76a7a0'; c.beginPath(); c.arc(X(cdat.x), Z(cdat.z), Math.max(1, (cdat.r - 1.25)) * S, 0, 7); c.fill();
    }
    // 湖上舟影
    for (const b of [[21, -12, .55], [-27, 17, 2.2]]) {
      c.save(); c.translate(X(b[0]), Z(b[1])); c.rotate(b[2]); c.fillStyle = '#6b543d'; c.beginPath(); c.ellipse(0, 0, 2.1 * S, .6 * S, 0, 0, 7); c.fill(); c.restore();
    }
    // 景点印记与题名
    const markers = [];
    const mScale = detailed ? 1.04 : .83, mr = Math.max(8, 9.2 * (W / 512) * mScale);
    POIS.forEach((p, i) => {
      const px = X(p.stamp.x), pz = Z(p.stamp.z), has = discovered.has(p.id), cur = nearPoi && nearPoi.id === p.id;
      if (cur) { c.fillStyle = 'rgba(172,74,54,.18)'; c.beginPath(); c.arc(px, pz, mr * 1.75, 0, 7); c.fill(); c.strokeStyle = 'rgba(172,74,54,.6)'; c.lineWidth = Math.max(1, mr * .13); c.stroke(); }
      c.fillStyle = 'rgba(29,43,33,.18)'; c.beginPath(); c.arc(px + mr * .12, pz + mr * .22, mr, 0, 7); c.fill();
      c.fillStyle = has ? '#aa4935' : '#f6eedb'; c.beginPath(); c.arc(px, pz, mr, 0, 7); c.fill();
      c.strokeStyle = has ? '#ffefd5' : '#9e513c'; c.lineWidth = Math.max(1.4, mr * .17); c.stroke();
      c.fillStyle = has ? '#ffeacb' : '#7a3b30'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `700 ${Math.round(mr * 1.05)}px "STKaiti","KaiTi","SimSun",serif`;
      c.fillText(String(i + 1), px, pz + mr * .06);
      if (detailed) {
        const label = p.name; c.font = '600 ' + Math.round(W * .028) + 'px "Songti SC","STSong","SimSun",serif';
        const tw = c.measureText(label).width, lh = W * .045, padX = W * .012;
        const left = px < W * .66;
        const lx = left ? px + mr + W * .012 : px - mr - W * .012 - tw - padX * 2;
        const ly = pz - lh / 2;
        c.fillStyle = 'rgba(249,242,225,.9)'; c.strokeStyle = 'rgba(104,86,61,.25)'; c.lineWidth = Math.max(1, W * .0015);
        c.beginPath(); c.roundRect(lx, ly, tw + padX * 2, lh, W * .007); c.fill(); c.stroke();
        c.fillStyle = has ? '#8f3f30' : '#5f5a4d'; c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText(label, lx + padX, ly + lh * .52);
      }
      markers.push({ id: p.id, x: px, y: pz, r: mr * 1.65 });
    });
    if (detailed) mapMarkers = markers;
    // 你在这里
    const ppx = X(player.x), ppz = Z(player.z), pr = W * .019;
    const pg = c.createRadialGradient(ppx, ppz, 0, ppx, ppz, pr * 2.4); pg.addColorStop(0, 'rgba(177,71,52,.35)'); pg.addColorStop(1, 'rgba(177,71,52,0)');
    c.fillStyle = pg; c.beginPath(); c.arc(ppx, ppz, pr * 2.4, 0, 7); c.fill();
    c.fillStyle = '#fff8e8'; c.beginPath(); c.arc(ppx, ppz, pr, 0, 7); c.fill(); c.strokeStyle = '#9f3b2c'; c.lineWidth = Math.max(2, W * .004); c.stroke();
    const hx = Math.sin(player.rot), hz = Math.cos(player.rot), tx = -hz, tz = hx;
    c.fillStyle = '#a94332'; c.beginPath();
    c.moveTo(ppx + hx * pr * 1.22, ppz + hz * pr * 1.22);
    c.lineTo(ppx - hx * pr * .5 + tx * pr * .65, ppz - hz * pr * .5 + tz * pr * .65);
    c.lineTo(ppx - hx * pr * .24, ppz - hz * pr * .24);
    c.lineTo(ppx - hx * pr * .5 - tx * pr * .65, ppz - hz * pr * .5 - tz * pr * .65);
    c.closePath(); c.fill();
    // 图框
    c.strokeStyle = 'rgba(75,61,40,.45)'; c.lineWidth = Math.max(2, W * .005); c.strokeRect(W * .022, H * .022, W * .956, H * .956);
    c.strokeStyle = 'rgba(245,236,214,.5)'; c.lineWidth = Math.max(1, W * .0018); c.strokeRect(W * .031, H * .031, W * .938, H * .938);
  }

  /* ============================================================
     摄影：把当前帧与题签合成为可保存的 PNG
     ============================================================ */
  function composePhotoCanvas() {
    renderer.render(scene, camera);
    const src = renderer.domElement, out = document.createElement('canvas');
    out.width = src.width; out.height = src.height; const c = out.getContext('2d');
    c.drawImage(src, 0, 0);
    const W = out.width, H = out.height;
    const g = c.createLinearGradient(0, H * .67, 0, H); g.addColorStop(0, 'rgba(4,18,14,0)'); g.addColorStop(1, 'rgba(4,18,14,.68)');
    c.fillStyle = g; c.fillRect(0, H * .62, W, H * .38);
    const loc = (currentLocationInfo().poi || locDefault);
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.save(); c.shadowColor = 'rgba(2,12,9,.72)'; c.shadowBlur = W * .009; c.shadowOffsetY = W * .0015;
    c.fillStyle = 'rgba(243,224,185,.92)'; c.font = `500 ${Math.round(W * .012)}px "Microsoft YaHei","PingFang SC",sans-serif`;
    c.fillText('圆明园 · 九州漫游', W * .044, H * .045);
    c.fillStyle = 'rgba(243,224,185,.58)'; c.font = `${Math.round(W * .0078)}px "Microsoft YaHei","PingFang SC",sans-serif`;
    c.fillText('YANGMINGYUAN  /  A JOURNEY THROUGH THE GARDEN', W * .044, H * .069);
    c.restore();
    c.fillStyle = 'rgba(255,246,228,.98)'; c.font = `600 ${Math.round(W * .041)}px "Songti SC","STSong","SimSun",serif`;
    c.fillText(loc.name, W * .044, H - H * .082);
    const nmW = c.measureText(loc.name).width;
    c.fillStyle = '#b24b37'; const sealS = W * .031, sx = W * .044 + nmW + W * .016, sy = H - H * .082 - sealS * .83;
    c.beginPath(); c.roundRect(sx, sy, sealS, sealS, sealS * .12); c.fill();
    c.fillStyle = '#ffe8cb'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.round(sealS * .6)}px "STKaiti","KaiTi","SimSun",serif`;
    c.fillText('游', sx + sealS / 2, sy + sealS * .53);
    c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillStyle = 'rgba(255,246,228,.86)'; c.font = `500 ${Math.round(W * .0125)}px "Microsoft YaHei","PingFang SC",sans-serif`;
    c.fillText(loc.en, W * .956, H - H * .089);
    c.fillStyle = 'rgba(255,246,228,.56)'; c.font = `${Math.round(W * .009)}px "Microsoft YaHei","PingFang SC",sans-serif`;
    c.fillText('艺术化数字复原 · ' + loc.cat, W * .956, H - H * .063);
    // 细金线
    c.strokeStyle = 'rgba(233,208,158,.4)'; c.lineWidth = Math.max(1, W * .0007); c.beginPath(); c.moveTo(W * .044, H - H * .115); c.lineTo(W * .115, H - H * .115); c.stroke();
    return out;
  }
  function capturePhoto() {
    const out = composePhotoCanvas();
    const flashEl = $('#flash'); flashEl.classList.add('on'); setTimeout(() => flashEl.classList.remove('on'), 45);
    out.toBlob(blob => {
      if (!blob) { showToast('未能保存相片', '请换用支持相册下载的浏览器', '惜'); return; }
      const a = document.createElement('a'), url = URL.createObjectURL(blob);
      a.href = url; a.download = `圆明园·${(currentLocationInfo().poi || locDefault).name}.png`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 6000);
    }, 'image/png');
    showToast('取景已成', '相片已收入你的下载文件夹', '影');
  }

  /* ============================================================
     每帧更新：角色、行走、镜头与光影
     ============================================================ */
  function updatePhase(dt) {
    if (phaseState.t < 1) {
      phaseState.t = Math.min(1, phaseState.t + dt / phaseState.dur);
      if (phaseState.t >= 1) { phaseState.cur = phaseState.to; world.applyPhase(phaseState.cur); }
      else { phaseState.cur = interpolatePhase(phaseState.from, phaseState.to, smoothstep(phaseState.t)); world.applyPhase(phaseState.cur); }
    }
  }
  function updatePlayer(dt) {
    const canControl = started && !modal;
    let ix = 0, iz = 0;
    if (canControl) {
      if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) iz += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) iz -= 1;
      ix += joy.x; iz -= joy.y;
    }
    let mag = Math.hypot(ix, iz); if (mag > 1) { ix /= mag; iz /= mag; mag = 1; }
    let moved = false, actualSpeed = 0;
    if (mag > .08) {
      const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
      let dx = fx * iz + rx * ix, dz = fz * iz + rz * ix; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
      const targetSpeed = sprinting ? 8.4 : 5.25, step = targetSpeed * dt * clamp(mag, .28, 1);
      const nx = player.x + dx * step, nz = player.z + dz * step;
      if (!isBlocked(nx, nz)) { player.x = nx; player.z = nz; moved = true; }
      else if (!isBlocked(nx, player.z)) { player.x = nx; moved = true; }
      else if (!isBlocked(player.x, nz)) { player.z = nz; moved = true; }
      if (moved) {
        actualSpeed = targetSpeed * clamp(mag, .28, 1);
        const targetRot = Math.atan2(dx, dz);
        let da = targetRot - player.rot; da = Math.atan2(Math.sin(da), Math.cos(da));
        player.rot += da * Math.min(1, dt * 11);
      }
    }
    player.speed += ((moved ? actualSpeed : 0) - player.speed) * Math.min(1, dt * 9);
    player.moveAmt = clamp(player.speed / 5.25, 0, 1.35);
    if (!player.grounded) {
      player.vy -= 15.5 * dt; player.jumpY += player.vy * dt;
      if (player.jumpY <= 0) { player.jumpY = 0; player.vy = 0; player.grounded = true; }
    }
    const gy = groundHeightAt(player.x, player.z);
    player.groundY = gy;
    if (Math.abs(player.renderY - gy) > 1.2) player.renderY = gy;
    else player.renderY += (gy - player.renderY) * Math.min(1, dt * 13);
    character.root.position.set(player.x, player.renderY + player.jumpY, player.z);
    character.root.rotation.y = player.rot;
    character.update(dt, nowSec, player.moveAmt, player.grounded, player.jumpY > 0.01);
    // 打卡与位置卡片
    if (started && nowSec - enteredAt > .8) {
      for (const p of POIS) if (!discovered.has(p.id) && poiDist(p) <= p.stamp.r) discover(p, false);
    }
    updateNearAndLocation(false);
    updateInfoButton();
  }
  function updateCamera(dt) {
    if (!started) {
      const ang = .32 + Math.sin(nowSec * .045) * .1 + Math.sin(nowSec * .019) * .03;
      const dx = Math.sin(ang) * 52 + 6, dz = Math.cos(ang) * 62 + 6;
      const cy = 20.8 + Math.sin(nowSec * .08) * .65;
      if (!debugCam) {
        camera.position.set(dx, cy, dz); camera.lookAt(heroTarget);
        if (cam.look) cam.look.copy(heroTarget);
      }
      return;
    }
    const target = new T.Vector3(player.x, player.renderY + player.jumpY * .55 + 1.36, player.z);
    cam.look.lerp(target, 1 - Math.exp(-dt * 7));
    const desired = cameraPosFor(target, cam.dist, cam.yaw, cam.pitch);
    const alpha = 1 - Math.exp(-dt * (drag ? 11 : 5.6));
    camera.position.lerp(desired, alpha);
    camera.lookAt(cam.look);
  }
  function frame(ts) {
    requestAnimationFrame(frame);
    const t = ts / 1000; let dt = Math.min(.2, t - (lastFrame || t)); lastFrame = t; nowSec += dt;
    updatePhase(dt);
    updatePlayer(dt);
    updateCamera(dt);
    if (debugCam) {
      camera.position.set(debugCam.px, debugCam.py, debugCam.pz); camera.lookAt(debugCam.tx, debugCam.ty, debugCam.tz);
    }
    renderer.__camPos = camera.position;
    world.update(dt, nowSec, player, camera.position);
    renderer.render(scene, camera);
    if (started && !debugNoMap && nowSec - lastMapDraw > .11) { lastMapDraw = nowSec; drawMap($('#minimap'), false); }
    if (window.__YMY && window.__YMY._tickDebug) window.__YMY._tickDebug();
  }

  /* ============================================================
     输入绑定
     ============================================================ */
  function tryJump() {
    if (!started || modal) return;
    if (player.grounded) { player.vy = 5.7; player.grounded = false; }
  }
  function bindInput() {
    window.addEventListener('keydown', e => {
      if (e.code === 'Enter' && !started && ready) { e.preventDefault(); enterWorld(); return; }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && started) e.preventDefault();
      if (!ready) return;
      if (e.code === 'Escape') { if (modal) closeOverlay(modal); else if (photoMode) setPhoto(false); return; }
      if (e.code === 'KeyM' && !e.repeat) { if (modal === 'map') closeOverlay('map'); else if (!modal) openMap(); return; }
      if (e.code === 'KeyP' && !e.repeat) { if (!modal || modal === 'info') { if (modal === 'info') closeOverlay('info'); togglePhoto(); } return; }
      if (e.code === 'KeyH' && !e.repeat) { if (modal === 'help') closeOverlay('help'); else if (!modal) openHelp(); return; }
      if (e.code === 'KeyE' && !e.repeat) { if (modal === 'info') closeOverlay('info'); else if (!modal && started && nearPoi) openInfo(nearPoi); return; }
      if (e.code === 'KeyR' && !e.repeat && started && !modal) { travelTo('zhengda'); return; }
      if (e.code === 'Space' && !e.repeat) { tryJump(); }
      if (started && !modal) keys.add(e.code);
    });
    window.addEventListener('keyup', e => keys.delete(e.code));
    window.addEventListener('blur', () => { keys.clear(); drag = null; resetJoy(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); drag = null; resetJoy(); } });

    gl.addEventListener('pointerdown', e => {
      if (!started || modal) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.pointerType === 'touch' && (joy.active || e.target.closest('#touchControls'))) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { gl.setPointerCapture(e.pointerId); } catch (_) { }
    });
    gl.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      cam.yaw -= dx * .0043; cam.pitch = clamp(cam.pitch + dy * .0032, .035, .98);
    });
    const endDrag = e => { if (drag && drag.id === e.pointerId) { drag = null; try { gl.releasePointerCapture(e.pointerId); } catch (_) { } } };
    gl.addEventListener('pointerup', endDrag); gl.addEventListener('pointercancel', endDrag);
    gl.addEventListener('wheel', e => { if (!started) return; e.preventDefault(); cam.dist = clamp(cam.dist + e.deltaY * .011, 5.8, 23); }, { passive: false });
    gl.addEventListener('contextmenu', e => e.preventDefault());

    $('#enterBtn').addEventListener('click', enterWorld);
    $('#soundStart').addEventListener('click', () => { audio.enable(); });
    $('#audioBtn').addEventListener('click', () => audio.toggle());
    $$('.time-switch button').forEach(b => b.addEventListener('click', () => setPhase(+b.dataset.phase, false)));
    $('#mapBtn').addEventListener('click', openMap); $('#mapMiniBtn').addEventListener('click', openMap);
    $('#minimap').addEventListener('click', openMap);
    $('#photoBtn').addEventListener('click', () => setPhoto(true)); $('#touchPhoto').addEventListener('click', () => setPhoto(true));
    $('#helpBtn').addEventListener('click', openHelp);
    $('#photoExit').addEventListener('click', () => setPhoto(false));
    $('#shootBtn').addEventListener('click', capturePhoto);
    $('#interactHint').addEventListener('click', () => { if (nearPoi && !modal) openInfo(nearPoi); });
    $('#touchInteract').addEventListener('click', () => { if (nearPoi && !modal) openInfo(nearPoi); });
    $('#touchJump').addEventListener('click', tryJump);
    $$('[data-close]').forEach(el => el.addEventListener('click', () => closeOverlay(el.dataset.close)));
    $('#bigMap').addEventListener('click', e => {
      const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * e.currentTarget.width, y = (e.clientY - r.top) / r.height * e.currentTarget.height;
      let hit = null, best = 1e9;
      for (const m of mapMarkers) { const d = Math.hypot(m.x - x, m.y - y); if (d < m.r * 1.55 && d < best) { best = d; hit = m; } }
      if (hit) travelTo(hit.id);
    });
    // 触屏摇杆
    const jEl = $('#joystick'), knob = $('#joyKnob');
    function moveJoy(e) {
      if (!joy.active || e.pointerId !== joy.id) return;
      let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const len = Math.hypot(dx, dy), max = 36;
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`; joy.x = dx / max; joy.y = dy / max;
    }
    jEl.addEventListener('pointerdown', e => {
      joy.active = true; joy.id = e.pointerId; const r = jEl.getBoundingClientRect(); joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2;
      try { jEl.setPointerCapture(e.pointerId); } catch (_) { } moveJoy(e); e.preventDefault();
    });
    jEl.addEventListener('pointermove', moveJoy);
    const endJoy = e => { if (joy.active && e.pointerId === joy.id) resetJoy(); };
    jEl.addEventListener('pointerup', endJoy); jEl.addEventListener('pointercancel', endJoy);
    window.addEventListener('resize', onResize);
  }
  function resetJoy() { joy.active = false; joy.id = null; joy.x = 0; joy.y = 0; const k = $('#joyKnob'); if (k) k.style.transform = 'translate(0px, 0px)'; }
  function onResize() {
    const w = innerWidth, h = innerHeight;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 900 ? 1.25 : 1.6));
    renderer.setSize(w, h, false);
  }

  /* ============================================================
     启动
     ============================================================ */
  function showFatal(err) {
    const el = $('#fatal'); el.hidden = false;
    el.textContent = '园景未能展开：' + (err && (err.stack || err.message) || err) + '\n请刷新页面，或换用支持 WebGL 的现代浏览器（推荐 Chrome / Edge）。';
    document.body.classList.add('ready'); console.error(err);
  }
  function boot() {
    try {
      gl = $('#gl');
      renderer = new T.WebGLRenderer({ canvas: gl, antialias: true, alpha: false, powerPreference: 'high-performance' });
      renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.03;
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
      scene = new T.Scene(); camera = new T.PerspectiveCamera(47, innerWidth / innerHeight, .12, 720);
      onResize();
      camera.position.set(22, 20.8, 62); camera.lookAt(heroTarget);
      world = YMY.createWorld(scene, renderer);
      character = YMY.createCharacter(scene);
      world.applyPhase(PHASES[0]); phaseState.cur = PHASES[0];
      player.groundY = groundHeightAt(player.x, player.z); player.renderY = player.groundY;
      character.root.position.set(player.x, player.renderY, player.z); character.root.rotation.y = player.rot;
      // 让远处的天空与水面先编译，避免首次转身卡顿
      renderer.compile(scene, camera);
      buildStampList(); buildTravelList(); bindInput(); onResize();
      setLocationVisual(null, true);
      updateNearAndLocation(true);
      drawMap($('#minimap'), false);
      lastFrame = performance.now() / 1000; nowSec = lastFrame;
      requestAnimationFrame(frame);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        ready = true; document.body.classList.add('ready'); window.__YMY_READY = true;
        const loading = $('#loadingStep'); if (loading) loading.textContent = '园景已成，请入园漫游';
      }));
      window.__YMY = {
        enter: enterWorld, teleport: id => { if (!started) enterWorld(); travelTo(id); return true; },
        setPhase: (i, instant) => setPhase(i, instant !== false), discoverAll: () => { POIS.forEach(p => discovered.add(p.id)); updateStampUI(); drawBigMap(); drawMap($('#minimap'), false); },
        openMap, closeOverlay, openInfo: id => openInfo(POIS.find(p => p.id === id) || nearPoi),
        photo: on => setPhoto(on), shoot: capturePhoto, photoDataURL: () => composePhotoCanvas().toDataURL('image/png'),
        setFreeCam: (px, py, pz, tx, ty, tz) => { debugCam = { px, py, pz, tx, ty, tz }; },
        clearFreeCam: () => { debugCam = null; }, setDebugMap: off => { debugNoMap = off; },
        setView: (x, z, rot, yaw, pitch, dist) => { player.x = x; player.z = z; player.rot = rot; cam.yaw = yaw; cam.pitch = pitch; cam.dist = dist; player.groundY = groundHeightAt(x, z); player.renderY = player.groundY; snapCamera(); },
        state: () => ({ started, modal, photoMode, phase: phaseState.index, discovered: Array.from(discovered), player: { x: player.x, z: player.z, rot: player.rot, groundY: player.groundY, renderY: player.renderY, grounded: player.grounded }, camera: { x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist }, near: nearPoi ? nearPoi.id : null, currentLoc: currentLocId, colliders: { circles: world.colliders.circles.length, boxes: world.colliders.boxes.length } }),
        canStand: (x, z) => !isBlocked(x, z),
        tele: { world, player, cam, camera, get character() { return character; }, get renderer() { return renderer; }, get scene() { return scene; } }
      };
    } catch (err) { showFatal(err); }
  }

  window.addEventListener('error', e => { if (!window.__YMY_READY) showFatal(e.error || e.message); });
  window.addEventListener('unhandledrejection', e => { if (!window.__YMY_READY) showFatal(e.reason); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(() => setTimeout(boot, 20)));
  else requestAnimationFrame(() => setTimeout(boot, 20));
})();
