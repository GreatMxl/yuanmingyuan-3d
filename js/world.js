/* 圆明园 · 九州漫游 — 地形、天空、水色、材质与场景装配 */
(function () {
  'use strict';
  const T = THREE;
  const YMY = (window.YMY = window.YMY || {});
  const L = YMY.LAYOUT;

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function canvasTexture(w, h, draw, opts) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); draw(x, w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = (opts && opts.aniso) || 8;
    if (opts && opts.repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
    return t;
  }

  function makeRoofTexture() {
    const c = document.createElement('canvas'); c.width = 96; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#b9b9b9'; x.fillRect(0, 0, 96, 128);
    // 筒瓦的明暗起伏
    for (let i = 0; i < 12; i++) {
      const bx = i * 8;
      const g = x.createLinearGradient(bx, 0, bx + 8, 0);
      g.addColorStop(0, '#7f7f7f'); g.addColorStop(.28, '#d8d8d8');
      g.addColorStop(.55, '#f5f5f5'); g.addColorStop(.8, '#b4b4b4'); g.addColorStop(1, '#747474');
      x.fillStyle = g; x.fillRect(bx, 0, 8, 128);
    }
    x.strokeStyle = 'rgba(35,35,35,.38)'; x.lineWidth = 2;
    for (let j = 0; j < 8; j++) {
      const y = j * 16 + 3;
      x.beginPath(); x.moveTo(0, y); x.quadraticCurveTo(48, y + 5, 96, y); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1;
      x.beginPath(); x.moveTo(0, y + 2.5); x.quadraticCurveTo(48, y + 7.5, 96, y + 2.5); x.stroke();
      x.strokeStyle = 'rgba(35,35,35,.38)'; x.lineWidth = 2;
    }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }

  function makeLatticeTexture() {
    return canvasTexture(256, 256, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#183c3a'); g.addColorStop(1, '#0d2b2d');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#cba45f'; x.lineWidth = 9;
      x.strokeRect(6, 6, w - 12, h - 12);
      x.lineWidth = 5;
      // 步步锦 / 回纹格心
      for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo((i * w) / 5, 8); x.lineTo((i * w) / 5, h - 8); x.stroke(); }
      for (let j = 1; j < 5; j++) { x.beginPath(); x.moveTo(8, (j * h) / 5); x.lineTo(w - 8, (j * h) / 5); x.stroke(); }
      x.lineWidth = 3.2;
      x.strokeStyle = '#9e7c45';
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const cx = (i + .5) * w / 4, cy = (j + .5) * h / 4;
        x.strokeRect(cx - 12, cy - 12, 24, 24);
      }
      x.strokeStyle = 'rgba(255,224,165,.3)'; x.lineWidth = 1.5;
      for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo((i * w) / 5 - 2, 8); x.lineTo((i * w) / 5 - 2, h - 8); x.stroke(); }
    });
  }

  function makePlaqueTexture(text) {
    return canvasTexture(512, 144, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#142f2e'); g.addColorStop(1, '#071b20');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#d8b66d'; x.lineWidth = 9; x.strokeRect(7, 7, w - 14, h - 14);
      x.strokeStyle = 'rgba(232,202,139,.55)'; x.lineWidth = 2; x.strokeRect(17, 17, w - 34, h - 34);
      x.fillStyle = '#f3d999';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '700 78px "STKaiti","KaiTi","FangSong","SimSun",serif';
      x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = 5; x.shadowOffsetY = 3;
      x.fillText(text, w / 2, h / 2 + 2);
      x.shadowColor = 'transparent';
    }, { aniso: 8 });
  }

  function makeWoodTexture() {
    return canvasTexture(256, 128, (x, w, h) => {
      x.fillStyle = '#8b5a39'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 28; i++) {
        const y = i * 5 + Math.sin(i * 1.7) * 2;
        x.strokeStyle = i % 3 === 0 ? 'rgba(52,29,15,.35)' : 'rgba(224,168,112,.15)';
        x.lineWidth = i % 4 === 0 ? 2 : 1;
        x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(80, y + 5, 170, y - 4, w, y + 2); x.stroke();
      }
      x.fillStyle = 'rgba(30,18,10,.5)';
      for (let i = 0; i < 8; i++) x.fillRect(0, i * 16, w, 2);
    }, { repeat: [1, 1] });
  }

  function drawSmooth(ctx, pts, close) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1]);
    if (close) ctx.closePath();
  }

  function makeGroundTexture() {
    const SIZE = 2048;
    const S = SIZE / (L.HALF * 2);
    const px = v => (v + L.HALF) * S;
    const rnd = rng(861030);
    return canvasTexture(SIZE, SIZE, (c) => {
      // 草地底色与斑驳
      const bg = c.createLinearGradient(0, 0, SIZE, SIZE);
      bg.addColorStop(0, '#708957'); bg.addColorStop(.5, '#647e51'); bg.addColorStop(1, '#778b5b');
      c.fillStyle = bg; c.fillRect(0, 0, SIZE, SIZE);
      for (let i = 0; i < 270; i++) {
        const x = rnd() * SIZE, y = rnd() * SIZE, r = 45 + rnd() * 170;
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        const col = ['#516d49', '#7e9660', '#909b68', '#496444', '#607b50'][Math.floor(rnd() * 5)];
        g.addColorStop(0, col + '55'); g.addColorStop(1, col + '00');
        c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      // 细碎草点
      for (let i = 0; i < 9000; i++) {
        const x = rnd() * SIZE, y = rnd() * SIZE, l = 2 + rnd() * 5;
        c.strokeStyle = rnd() > .5 ? 'rgba(38,66,40,.16)' : 'rgba(209,214,151,.16)';
        c.lineWidth = 1;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd() - .5) * 4, y - l); c.stroke();
      }
      // 花圃与草甸的色斑
      for (let i = 0; i < 18; i++) {
        const cx = rnd() * SIZE, cy = rnd() * SIZE, r = 40 + rnd() * 90;
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, r);
        const pal = ['#9fbe84', '#d5bb76', '#cf9ca8', '#7daf9a', '#e1d3a6'][i % 5];
        g.addColorStop(0, pal + '55'); g.addColorStop(1, pal + '00');
        c.fillStyle = g; c.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      // 杏花春馆周围的粉色落英
      let g = c.createRadialGradient(px(58), px(63), 0, px(58), px(63), S * 24);
      g.addColorStop(0, 'rgba(221,157,168,.34)'); g.addColorStop(.65, 'rgba(221,163,172,.16)'); g.addColorStop(1, 'rgba(221,163,172,0)');
      c.fillStyle = g; c.fillRect(px(28), px(34), S * 60, S * 60);
      for (let i = 0; i < 380; i++) {
        const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd());
        const x = px(58 + Math.cos(a) * 24 * rr), y = px(64 + Math.sin(a) * 18 * rr);
        c.fillStyle = ['#f6c9d1aa', '#fbe1d8aa', '#e9a4af99'][Math.floor(rnd() * 3)];
        c.beginPath(); c.arc(x, y, 1 + rnd() * 2.2, 0, 7); c.fill();
      }
      // 湖边浅色沙岸
      for (const lake of L.LAKES) {
        c.save(); c.translate(px(lake.cx), px(lake.cz));
        c.fillStyle = '#c9bea0';
        c.beginPath(); c.ellipse(0, 0, (lake.rx + 2.2) * S, (lake.rz + 2.2) * S, 0, 0, 7); c.fill();
        c.fillStyle = '#b5ad90';
        c.beginPath(); c.ellipse(0, 0, (lake.rx + 1.35) * S, (lake.rz + 1.35) * S, 0, 0, 7); c.fill();
        c.restore();
      }

      // 广场铺装
      function tileRect(pl) {
        const x0 = px(pl.x - pl.w / 2), y0 = px(pl.z - pl.d / 2), ww = pl.w * S, dd = pl.d * S;
        c.fillStyle = pl.id === 'western-terrace' ? '#d5c5a4' : '#d0c3a7';
        c.fillRect(x0, y0, ww, dd);
        // 外圈石边
        c.strokeStyle = '#aa9a7d'; c.lineWidth = 8; c.strokeRect(x0 + 4, y0 + 4, ww - 8, dd - 8);
        c.strokeStyle = 'rgba(255,245,215,.33)'; c.lineWidth = 2; c.strokeRect(x0 + 11, y0 + 11, ww - 22, dd - 22);
        // 石缝
        const step = 2.05 * S;
        c.strokeStyle = 'rgba(83,72,54,.19)'; c.lineWidth = 1.2;
        for (let x = x0 + step; x < x0 + ww; x += step) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + dd); c.stroke(); }
        for (let y = y0 + step; y < y0 + dd; y += step) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + ww, y); c.stroke(); }
        // 横向错缝
        c.strokeStyle = 'rgba(255,250,230,.14)'; c.lineWidth = 1;
        for (let y = y0 + step; y < y0 + dd; y += step) { c.beginPath(); c.moveTo(x0, y + 1.5); c.lineTo(x0 + ww, y + 1.5); c.stroke(); }
        if (pl.id === 'south-court') {
          // 御道与回纹方砖
          c.fillStyle = 'rgba(223,209,176,.8)'; c.fillRect(px(-5.2), y0 + 10, 10.4 * S, dd - 20);
          c.strokeStyle = 'rgba(125,101,65,.45)'; c.lineWidth = 2;
          c.strokeRect(px(-5.2), y0 + 10, 10.4 * S, dd - 20);
          c.fillStyle = 'rgba(155,119,72,.22)';
          for (let z = 68; z <= 86; z += 3.2) {
            c.save(); c.translate(px(0), px(z)); c.rotate(Math.PI / 4); c.fillRect(-S * 1.35, -S * 1.35, S * 2.7, S * 2.7); c.restore();
          }
          // 两侧古铜色铺装带
          c.fillStyle = 'rgba(141,120,86,.16)';
          c.fillRect(x0 + 16, px(70), 12 * S, 14 * S); c.fillRect(x0 + ww - 16 - 12 * S, px(70), 12 * S, 14 * S);
        }
        if (pl.id === 'north-terrace') {
          c.fillStyle = 'rgba(224,211,181,.72)'; c.fillRect(px(-5.5), y0 + 10, 11 * S, dd - 20);
          c.strokeStyle = 'rgba(125,101,65,.38)'; c.lineWidth = 2; c.strokeRect(px(-5.5), y0 + 10, 11 * S, dd - 20);
          for (let x = -22; x <= 22; x += 4.4) {
            c.beginPath(); c.arc(px(x), px(-46), S * .5, 0, 7); c.fillStyle = 'rgba(116,92,58,.23)'; c.fill();
          }
        }
        if (pl.id === 'western-terrace') {
          // 海晏堂水池前的圆形铺地纹
          c.strokeStyle = 'rgba(128,98,61,.35)'; c.lineWidth = 6;
          c.beginPath(); c.arc(px(56.2), px(-17), S * 11.8, 0, 7); c.stroke();
          c.strokeStyle = 'rgba(248,237,210,.55)'; c.lineWidth = 2;
          c.beginPath(); c.arc(px(56.2), px(-17), S * 11.0, 0, 7); c.stroke();
          for (let i = 0; i < 24; i++) {
            const a = i * Math.PI / 12;
            c.strokeStyle = 'rgba(112,89,61,.25)'; c.lineWidth = 2;
            c.beginPath(); c.moveTo(px(56.2 + Math.cos(a) * 8.2), px(-17 + Math.sin(a) * 9.5)); c.lineTo(px(56.2 + Math.cos(a) * 11.0), px(-17 + Math.sin(a) * 12.6)); c.stroke();
          }
          // 两侧花坛
          for (const sx of [-1, 1]) {
            c.fillStyle = '#889c66';
            c.beginPath(); c.ellipse(px(60.2), px(-17 + sx * 13.8), S * 8.5, S * 2.4, 0, 0, 7); c.fill();
            c.strokeStyle = '#bcae8c'; c.lineWidth = 5; c.stroke();
          }
        }
      }
      for (const pl of L.PLAZAS) {
        if (pl.type === 'rect') tileRect(pl);
        else if (pl.type === 'ellipse') {
          c.save(); c.translate(px(pl.x), px(pl.z));
          c.fillStyle = '#c9c39a'; c.beginPath(); c.ellipse(0, 0, pl.rx * S, pl.rz * S, 0, 0, 7); c.fill();
          c.strokeStyle = 'rgba(118,105,78,.35)'; c.lineWidth = 4; c.stroke();
          c.fillStyle = '#d4c7a5'; c.beginPath(); c.ellipse(0, 0, 8.6 * S, 5.2 * S, 0, 0, 7); c.fill();
          c.strokeStyle = 'rgba(255,246,220,.45)'; c.lineWidth = 2; c.stroke();
          // 畦田
          for (let row = 0; row < 4; row++) for (let col = 0; col < 6; col++) {
            c.fillStyle = (row + col) % 2 ? '#718755' : '#9d9c62';
            c.fillRect(px(pl.x - 14.8 + col * 1.15), px(pl.z - 8.3 + row * 1.0), S * .75, S * .62);
            c.fillStyle = 'rgba(244,217,131,.8)';
            c.beginPath(); c.arc(px(pl.x - 14.42 + col * 1.15), px(pl.z - 7.98 + row * 1.0), S * .12, 0, 7); c.fill();
          }
          c.restore();
        }
      }

      // 园路
      function strokePath(pts, width, color) {
        c.lineCap = 'round'; c.lineJoin = 'round';
        drawSmooth(c, pts.map(p => [px(p[0]), px(p[1])]), false);
        c.strokeStyle = color; c.lineWidth = width * S; c.stroke();
      }
      for (const p of L.PATHS) {
        strokePath(p.pts, p.w + 1.5, '#ada180');
        strokePath(p.pts, p.w, p.kind === 'axis' ? '#d9cdb2' : '#cec3a5');
      }
      // 鹅卵石镶边和细缝
      for (const p of L.PATHS) {
        c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
        drawSmooth(c, p.pts.map(q => [px(q[0]), px(q[1])]), false);
        c.strokeStyle = 'rgba(255,249,229,.5)'; c.lineWidth = 2; c.stroke();
        c.setLineDash([S * .7, S * .25]); c.lineWidth = 1.2; c.strokeStyle = 'rgba(95,82,62,.23)';
        drawSmooth(c, p.pts.map(q => [px(q[0]), px(q[1])]), false); c.stroke();
        c.restore();
      }
      // 主路上细碎的石板纹
      c.save(); c.lineCap = 'round';
      drawSmooth(c, L.PATHS[0].pts.map(p => [px(p[0]), px(p[1])]), false);
      c.strokeStyle = 'rgba(116,95,65,.28)'; c.lineWidth = 2; c.setLineDash([S * 1.4, S * 1.3]); c.stroke(); c.restore();

      // 细草、落花和野花点缀在广场外
      for (let i = 0; i < 520; i++) {
        const x = rnd() * SIZE, y = rnd() * SIZE;
        const col = ['#f3d98a', '#fff4d9', '#e8aab7', '#f0c07e'][Math.floor(rnd() * 4)];
        c.fillStyle = col + 'cc'; c.beginPath(); c.arc(x, y, 1.2 + rnd() * 1.5, 0, 7); c.fill();
      }

      // 水面下的浅青底色（供岸边与透水处视觉过渡）
      for (const lake of L.LAKES) {
        c.save(); c.translate(px(lake.cx), px(lake.cz));
        c.fillStyle = '#759992'; c.beginPath(); c.ellipse(0, 0, lake.rx * S, lake.rz * S, 0, 0, 7); c.fill();
        c.restore();
      }
    }, { aniso: 16 });
  }

  function createMaterials() {
    const roofTex = makeRoofTexture();
    const latticeTex = makeLatticeTexture();
    const woodTex = makeWoodTexture();
    const tileMap = roofTex.clone(); tileMap.needsUpdate = true; tileMap.wrapS = tileMap.wrapT = T.RepeatWrapping; tileMap.repeat.set(1.2, 1);
    const tileMapSide = roofTex.clone(); tileMapSide.needsUpdate = true; tileMapSide.wrapS = tileMapSide.wrapT = T.RepeatWrapping; tileMapSide.repeat.set(.85, 1);
    const roofOpts = { map: roofTex, roughness: .38, metalness: .12, side: T.DoubleSide };
    const roofOptsS = { map: tileMapSide, roughness: .38, metalness: .12, side: T.DoubleSide };
    const woodMap = woodTex; woodMap.wrapS = woodMap.wrapT = T.RepeatWrapping; woodMap.repeat.set(1.8, 1.5);
    const m = {
      roofJade: new T.MeshStandardMaterial(Object.assign({ color: 0x367267 }, roofOpts)),
      roofDeep: new T.MeshStandardMaterial(Object.assign({ color: 0x24504d }, roofOpts)),
      roofGold: new T.MeshStandardMaterial(Object.assign({ color: 0xc2974b }, roofOpts)),
      roofGray: new T.MeshStandardMaterial(Object.assign({ color: 0x52696a }, roofOpts)),
      roofCopper: new T.MeshStandardMaterial({ color: 0x557c74, roughness: .32, metalness: .45, side: T.DoubleSide }),
      roofBase: new T.MeshStandardMaterial(Object.assign({ color: 0x3a5a58 }, roofOptsS)),
      redWall: new T.MeshStandardMaterial({ color: 0x8e3f33, roughness: .82 }),
      redDark: new T.MeshStandardMaterial({ color: 0x622d27, roughness: .85 }),
      redBright: new T.MeshStandardMaterial({ color: 0xaa4a36, roughness: .72 }),
      cream: new T.MeshStandardMaterial({ color: 0xe4d9c4, roughness: .83 }),
      creamLight: new T.MeshStandardMaterial({ color: 0xf0e7d5, roughness: .74 }),
      plaster: new T.MeshStandardMaterial({ color: 0xd8ceb9, roughness: .9 }),
      stone: new T.MeshStandardMaterial({ color: 0x98958b, roughness: .92 }),
      stoneDark: new T.MeshStandardMaterial({ color: 0x77766f, roughness: .95 }),
      stoneLight: new T.MeshStandardMaterial({ color: 0xd4cdbb, roughness: .83 }),
      marble: new T.MeshStandardMaterial({ color: 0xe8e2d3, roughness: .64 }),
      beam: new T.MeshStandardMaterial({ color: 0xb59658, roughness: .5, metalness: .18 }),
      gold: new T.MeshStandardMaterial({ color: 0xc8a254, roughness: .34, metalness: .55 }),
      bronze: new T.MeshStandardMaterial({ color: 0x665646, roughness: .45, metalness: .62 }),
      bronzeLight: new T.MeshStandardMaterial({ color: 0xa18b65, roughness: .38, metalness: .55 }),
      wood: new T.MeshStandardMaterial({ color: 0x7d5436, roughness: .85 }),
      woodDark: new T.MeshStandardMaterial({ color: 0x4a3223, roughness: .9 }),
      woodRed: new T.MeshStandardMaterial({ color: 0x8e4232, roughness: .72 }),
      woodDeck: new T.MeshStandardMaterial({ map: woodMap, color: 0xcbb293, roughness: .82 }),
      rock: new T.MeshStandardMaterial({ color: 0x848f91, roughness: .96, flatShading: true }),
      rockDark: new T.MeshStandardMaterial({ color: 0x5e6e74, roughness: .96, flatShading: true }),
      trunk: new T.MeshStandardMaterial({ color: 0x594533, roughness: .95 }),
      leafMat: new T.MeshStandardMaterial({ color: 0xffffff, roughness: .92 }),
      leafMatB: new T.MeshStandardMaterial({ color: 0xffffff, roughness: .85 }),
      lotus: new T.MeshStandardMaterial({ color: 0x4e8e68, roughness: .72, side: T.DoubleSide }),
      lotusPink: new T.MeshStandardMaterial({ color: 0xed9eaf, roughness: .65, side: T.DoubleSide }),
      lotusWhite: new T.MeshStandardMaterial({ color: 0xffe6e9, roughness: .62, side: T.DoubleSide }),
      darkGlass: new T.MeshStandardMaterial({ color: 0x14393c, roughness: .25, metalness: .35 }),
      thatch: new T.MeshStandardMaterial({ color: 0xa38c5e, roughness: .98 }),
      lantern: new T.MeshStandardMaterial({ color: 0xc14b32, emissive: 0xff7b35, emissiveIntensity: 1.1, roughness: .6 }),
      lanternTassel: new T.MeshStandardMaterial({ color: 0xd8aa58, roughness: .7 }),
      lattice: new T.MeshStandardMaterial({ map: latticeTex, roughness: .6, metalness: .15, emissive: 0xffbd72, emissiveMap: latticeTex, emissiveIntensity: .08 }),
      latticeSoft: new T.MeshStandardMaterial({ map: latticeTex, color: 0xe3d2af, roughness: .65, emissive: 0xffbd72, emissiveMap: latticeTex, emissiveIntensity: .06 }),
      waterJet: new T.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: .55, depthWrite: false, toneMapped: false })
    };
    m.roofTex = roofTex; m.latticeTex = latticeTex; m.woodTex = woodTex;
    return m;
  }

  /* ============ 通用几何辅助 ============ */
  let geoCache = {};
  function boxGeo(w, h, d) {
    const k = w.toFixed(3) + 'x' + h.toFixed(3) + 'x' + d.toFixed(3);
    return geoCache[k] || (geoCache[k] = new T.BoxGeometry(w, h, d));
  }
  function box(parent, w, h, d, mat, x, y, z, ry, cast, recv) {
    const m = new T.Mesh(boxGeo(w, h, d), mat);
    m.position.set(x || 0, y || 0, z || 0); if (ry) m.rotation.y = ry;
    m.castShadow = cast !== false; m.receiveShadow = recv !== false;
    parent.add(m); return m;
  }
  function cyl(parent, rt, rb, h, mat, x, y, z, seg, cast, recv) {
    const m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 10), mat);
    m.position.set(x || 0, y || 0, z || 0); m.castShadow = cast !== false; m.receiveShadow = recv !== false;
    parent.add(m); return m;
  }
  function sphere(parent, r, mat, x, y, z, sx, sy, sz, cast) {
    const m = new T.Mesh(new T.SphereGeometry(r, 14, 10), mat);
    m.position.set(x || 0, y || 0, z || 0); m.scale.set(sx || 1, sy || 1, sz || 1);
    m.castShadow = cast !== false; m.receiveShadow = false; parent.add(m); return m;
  }
  function plane(parent, w, h, mat, x, y, z, ry, rx) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(x || 0, y || 0, z || 0); if (ry) m.rotation.y = ry; if (rx) m.rotation.x = rx;
    parent.add(m); return m;
  }
  function rod(parent, a, b, r, mat, seg) {
    const dir = new T.Vector3().subVectors(b, a); const len = dir.length();
    if (len < 0.0001) return null;
    const m = new T.Mesh(new T.CylinderGeometry(r, r, len, seg || 6), mat);
    m.position.copy(a).add(b).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true; parent.add(m); return m;
  }
  function v3(x, y, z) { return new T.Vector3(x, y, z); }

  // 由花瓣组成的屋顶/亭顶
  function polyRoofGeometry(radius, sides, h, lift, topR) {
    const verts = [], uvs = [], idx = [];
    const nv = 5, nu = 3, span = 2 * Math.PI;
    const tr = topR === undefined ? 0.12 : topR;
    const er = radius;
    const corners = [], tops = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * span;
      corners.push([Math.sin(a) * er, Math.cos(a) * er]);
      tops.push([Math.sin(a) * tr, Math.cos(a) * tr]);
    }
    for (let s = 0; s < sides; s++) {
      const n = (s + 1) % sides;
      const base = verts.length / 3;
      for (let j = 0; j <= nv; j++) {
        const t = j / nv;
        for (let i = 0; i <= nu; i++) {
          const u = i / nu;
          const ex = lerp(tops[s][0], tops[n][0], u), ez = lerp(tops[s][1], tops[n][1], u);
          const bx = lerp(corners[s][0], corners[n][0], u), bz = lerp(corners[s][1], corners[n][1], u);
          const x = lerp(ex, bx, t), z = lerp(ez, bz, t);
          const corner = Math.pow(Math.abs(u * 2 - 1), 5);
          const y = h * Math.pow(1 - t, 1.5) + lift * Math.pow(t, 3.2) * corner;
          verts.push(x, y, z); uvs.push((u * 2 * Math.sin(Math.PI / sides)) + s * 1.1, t * 2.6);
        }
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i, b = a + 1, c = a + (nu + 1), d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  function makeRoofGeometry(w, d, h, overhang, lift, ridgeInset) {
    const e = overhang === undefined ? 1.25 : overhang;
    const halfW = w / 2 + e, halfD = d / 2 + e;
    const lf = lift === undefined ? 0.62 : lift;
    const r = Math.max(halfW * 0.045, (w - d * 0.68) / 2 + (ridgeInset || 0));
    const verts = [], uvs = [], idx = [];
    const nv = 5, nu = 6;
    function addGrid(fn, uCount, sideMeters, flip) {
      const base = verts.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu * 2 - 1, v = j / nv;
        const p = fn(u, v);
        verts.push(p[0], p[1], p[2]);
        uvs.push(((u + 1) * .5) * (sideMeters / 2.2) + (sideMeters * 0.013), v * 2.1);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i, b = a + 1, c = a + (nu + 1), d = c + 1;
        if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
    }
    const yAt = (u, v) => h * Math.pow(1 - v, 1.55) + lf * Math.pow(v, 3) * Math.pow(Math.abs(u), 8);
    // 前后坡
    addGrid((u, v) => [u * (r * (1 - v) + halfW * v), yAt(u, v), halfD * v], nu, 2 * halfW, true);
    addGrid((u, v) => [u * (r * (1 - v) + halfW * v), yAt(u, v), -halfD * v], nu, 2 * halfW, false);
    // 左右坡
    addGrid((u, v) => [r * (1 - v) + halfW * v, yAt(u, v), u * halfD * v], nu, 2 * halfD, false);
    addGrid((u, v) => [-(r * (1 - v) + halfW * v), yAt(u, v), u * halfD * v], nu, 2 * halfD, true);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return { geo: g, r, halfW, halfD, lf };
  }

  function buildGroundAndWater(state) {
    const mats = state.mats;
    const texture = makeGroundTexture();
    texture.anisotropy = Math.min(16, state.renderer.capabilities.getMaxAnisotropy());
    // 远处大地色盘
    const farMat = new T.MeshStandardMaterial({ color: 0x687f5e, roughness: 1 });
    const far = new T.Mesh(new T.CircleGeometry(430, 48), farMat);
    far.rotation.x = -Math.PI / 2; far.position.y = -0.24; far.receiveShadow = true; state.scene.add(far);
    // 主地面
    const groundMat = new T.MeshStandardMaterial({ map: texture, roughness: .98 });
    const groundGeo = new T.PlaneGeometry(L.HALF * 2, L.HALF * 2, 1, 1);
    groundGeo.rotateX(-Math.PI / 2);
    const ground = new T.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true; state.scene.add(ground);
    state.ground = ground; state.groundTexture = texture;

    // 湖心岛略高于水面，贴同一张地面图
    for (const isl of L.ISLANDS) {
      const cg = new T.CircleGeometry(1, 72); cg.rotateX(-Math.PI / 2);
      const pos = cg.attributes.position, uv = cg.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const wx = isl.cx + pos.getX(i) * isl.rx, wz = isl.cz + pos.getZ(i) * isl.rz;
        pos.setXYZ(i, wx, .045, wz);
        uv.setXY(i, (wx + L.HALF) / (L.HALF * 2), (-wz + L.HALF) / (L.HALF * 2));
      }
      cg.computeVertexNormals();
      const disc = new T.Mesh(cg, groundMat); disc.receiveShadow = true; state.scene.add(disc);
      // 白石驳岸
      const rim = new T.Mesh(new T.RingGeometry(.982, 1.012, 96), mats.marble);
      rim.rotation.x = -Math.PI / 2; rim.scale.set(isl.rx, isl.rz, 1); rim.position.set(isl.cx, .075, isl.cz); rim.receiveShadow = true; state.scene.add(rim);
    }

    // 水面：所有湖池共享一套动态水纹材质
    state.waterUniforms = {
      uTime: { value: 0 },
      uDeep: { value: new T.Color('#1f5b63') },
      uShallow: { value: new T.Color('#77aaa0') },
      uSky: { value: new T.Color('#f5e4cc') },
      uSunDir: { value: new T.Vector3(.52, .62, .44).normalize() },
      uSunColor: { value: new T.Color('#ffe2b0') }
    };
    const waterMat = new T.ShaderMaterial({
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, state.waterUniforms]),
      fog: true,
      vertexShader: [
        'varying vec2 vUv; varying vec3 vWorld;',
        '#include <fog_pars_vertex>',
        'void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vWorld=w.xyz;',
        'vec4 mvPosition=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mvPosition;',
        '#include <fog_vertex>',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSky; uniform vec3 uSunDir; uniform vec3 uSunColor;',
        'varying vec2 vUv; varying vec3 vWorld;',
        '#include <common>','#include <fog_pars_fragment>',
        'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
        'float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}',
        'void main(){',
        ' vec2 p=vWorld.xz; float edge=length(vUv*2.0-1.0);',
        ' float r1=sin(p.x*0.42+p.y*0.28+uTime*0.9)+sin(p.x*-0.22+p.y*0.61-uTime*0.62);',
        ' float r2=sin(p.x*2.35+p.y*-1.56+uTime*1.2)+sin(p.x*1.6+p.y*2.5-uTime*0.95);',
        ' float n=noise(p*0.16+vec2(uTime*0.025,-uTime*0.018));',
        ' vec3 N=normalize(vec3(r1*0.036+r2*0.014,1.0,r1*0.03-r2*0.017));',
        ' vec3 V=normalize(cameraPosition-vWorld);',
        ' float fres=pow(1.0-clamp(dot(V,N),0.0,1.0),2.3);',
        ' float band=smoothstep(0.0,0.28,1.0-edge);',
        ' float deepMix=clamp((1.0-edge)*0.75+n*0.24+r1*0.035,0.0,1.0);',
        ' vec3 base=mix(uDeep,uShallow,clamp(0.18+deepMix*0.64,0.0,1.0));',
        ' float ripple=smoothstep(0.82,1.72,r2)*0.008;',
        ' base+=vec3(ripple*0.7,ripple,ripple*0.95);',
        ' base+=vec3(0.025,0.05,0.05)*(r1*0.5+0.3);',
        ' vec3 R=reflect(-V,N); float sk=clamp(R.y*0.85+0.16,0.0,1.0);',
        ' vec3 sky=mix(uSky*0.72,uSky*1.08,pow(sk,0.7));',
        ' vec3 col=mix(base,sky,clamp(fres*0.58+0.06,0.0,0.68));',
        ' float sun=pow(max(dot(R,normalize(uSunDir)),0.0),180.0);',
        ' float sun2=pow(max(dot(R,normalize(uSunDir)),0.0),18.0);',
        ' col+=uSunColor*(sun*2.8+sun2*0.28);',
        ' float glint=pow(max(0.0,r2*0.5),6.0)*smoothstep(0.15,0.5,band)*0.08;',
        ' col+=uSunColor*glint;',
        ' float shore=smoothstep(0.925,1.0,edge); col=mix(col,uShallow*1.12,shore*0.35);',
        ' col+=smoothstep(0.955,0.99,edge)*(1.0-smoothstep(0.99,1.0,edge))*vec3(0.12);',
        ' gl_FragColor=vec4(col,1.0);',
        '#include <tonemapping_fragment>','#include <colorspace_fragment>','#include <fog_fragment>',
        '}'
      ].join('\n')
    });
    // 注意：merge 会产生新的 uniform 副本；将水纹 uniforms 指回共享对象
    waterMat.uniforms.uTime = state.waterUniforms.uTime;
    waterMat.uniforms.uDeep = state.waterUniforms.uDeep;
    waterMat.uniforms.uShallow = state.waterUniforms.uShallow;
    waterMat.uniforms.uSky = state.waterUniforms.uSky;
    waterMat.uniforms.uSunDir = state.waterUniforms.uSunDir;
    waterMat.uniforms.uSunColor = state.waterUniforms.uSunColor;
    state.waterMat = waterMat;

    for (const lake of L.LAKES) {
      const geo = new T.CircleGeometry(1, 96);
      const mesh = new T.Mesh(geo, waterMat);
      mesh.rotation.x = -Math.PI / 2; mesh.scale.set(lake.rx, lake.rz, 1);
      mesh.position.set(lake.cx, .035, lake.cz); mesh.renderOrder = 1;
      state.scene.add(mesh);
      // 细窄的石质护岸
      const rim = new T.Mesh(new T.RingGeometry(.994, 1.02, 120), mats.stoneLight);
      rim.rotation.x = -Math.PI / 2; rim.scale.set(lake.rx, lake.rz, 1); rim.position.set(lake.cx, .055, lake.cz);
      rim.receiveShadow = true; state.scene.add(rim);
      state.waterMeshes.push(mesh);
    }
  }

  function buildSkyAndHills(state) {
    const uniforms = {
      uTop: { value: new T.Color('#5d90ab') }, uHorizon: { value: new T.Color('#f2dfc3') },
      uLower: { value: new T.Color('#c5cdbf') }, uCloud: { value: new T.Color('#fff2df') },
      uSunColor: { value: new T.Color('#ffe2b0') }, uSunDir: { value: new T.Vector3(.52, .62, .44).normalize() },
      uTime: { value: 0 }
    };
    state.skyUniforms = uniforms;
    const mat = new T.ShaderMaterial({
      uniforms, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: [
        'uniform vec3 uTop,uHorizon,uLower,uCloud,uSunColor,uSunDir; uniform float uTime; varying vec3 vDir;',
        'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}',
        'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}',
        'float fbm(vec2 p){float v=0.,a=.5; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<5;i++){v+=a*noise(p); p=m*p; a*=.5;} return v;}',
        'void main(){ vec3 d=normalize(vDir); float h=d.y;',
        ' vec3 col=mix(uHorizon,uTop,pow(clamp(h*4.2+0.12,0.0,1.0),0.72));',
        ' if(h<0.0) col=mix(uHorizon,uLower,smoothstep(0.0,-0.18,h));',
        ' float sd=max(dot(d,normalize(uSunDir)),0.0);',
        ' col+=uSunColor*(pow(sd,900.0)*4.0+pow(sd,38.0)*0.28+pow(sd,5.0)*0.055);',
        ' if(h>0.005){ vec2 cp=d.xz/(h+0.22)+vec2(uTime*0.0035,uTime*0.0012);',
        '  float f=fbm(cp*1.3+vec2(3.1,1.7)); f+=0.22*fbm(cp*2.9-vec2(1.2,3.4));',
        '  float cl=smoothstep(0.63,0.89,f)*smoothstep(0.01,0.12,h)*(1.0-smoothstep(0.72,1.0,h)*0.35);',
        '  vec3 cc=mix(uCloud*0.82,uCloud*1.06,smoothstep(0.62,1.15,f))+uSunColor*pow(sd,6.0)*0.24;',
        '  col=mix(col,cc,cl*0.78); }',
        ' gl_FragColor=vec4(col,1.0);',
        '#include <tonemapping_fragment>','#include <colorspace_fragment>',
        '}'
      ].join('\n')
    });
    const sky = new T.Mesh(new T.SphereGeometry(360, 32, 20), mat);
    sky.frustumCulled = false; sky.renderOrder = -10; state.scene.add(sky); state.sky = sky;

    // 远山：一圈低饱和青山，以雾色退远
    const hillMats = [new T.MeshStandardMaterial({ color: 0x789594, roughness: 1 }), new T.MeshStandardMaterial({ color: 0x88a2a0, roughness: 1 }), new T.MeshStandardMaterial({ color: 0x99aeaa, roughness: 1 })];
    const rnd = rng(4812);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 + rnd() * .22;
      const dist = 238 + rnd() * 76;
      const w = 46 + rnd() * 54, h = 8 + rnd() * 12;
      const geo = new T.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI * .5);
      const hill = new T.Mesh(geo, hillMats[i % 3]);
      hill.position.set(Math.cos(a) * dist, -4, Math.sin(a) * dist);
      hill.scale.set(w, h, w * (0.6 + rnd() * .3));
      hill.rotation.y = rnd() * 6.28; state.scene.add(hill);
    }
    // 极远处的玉泉山塔剪影
    const pagodaMat = new T.MeshStandardMaterial({ color: 0x788d8a, roughness: 1 });
    const pg = new T.Group(); pg.position.set(125, 14, -228); pg.scale.setScalar(.5);
    for (let i = 0; i < 6; i++) {
      const w = 12 - i * 1.25;
      const body = new T.Mesh(new T.CylinderGeometry(w * .38, w * .46, 4.4, 8), pagodaMat); body.position.y = i * 5.2 + 2.2; pg.add(body);
      const eave = new T.Mesh(new T.ConeGeometry(w, 1.4, 8), pagodaMat); eave.position.y = i * 5.2 + 4.85; pg.add(eave);
    }
    const spire = new T.Mesh(new T.ConeGeometry(1.0, 6, 8), pagodaMat); spire.position.y = 34; pg.add(spire);
    state.scene.add(pg);
  }

  /* 将静态建筑与小件按材质合批，数百个构件化为一次绘制；可动小物不参与合批 */
  function mergeStaticGeometry(scene) {
    scene.updateMatrixWorld(true);
    const buckets = new Map();
    function isExcluded(o) {
      for (let p = o; p; p = p.parent) if (p.userData && p.userData.noMerge) return true;
      return false;
    }
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh) return;
      const g = o.geometry, mat = o.material;
      if (!g || !g.attributes || !g.attributes.position || !mat || Array.isArray(mat)) return;
      if (mat.isShaderMaterial || mat.transparent || isExcluded(o)) return;
      let b = buckets.get(mat.uuid);
      if (!b) { b = { mat, items: [] }; buckets.set(mat.uuid, b); }
      b.items.push(o);
    });
    const removals = [];
    let mergedBuckets = 0, mergedParts = 0;
    for (const { mat, items } of buckets.values()) {
      if (items.length < 2) continue;
      let total = 0; const prepared = [];
      for (const o of items) {
        const raw = o.geometry;
        const g = raw.index ? raw.toNonIndexed() : raw;
        const pos = g.attributes.position; if (!pos) continue;
        let ok = o.matrixWorld.elements.every(Number.isFinite);
        if (ok) for (let i = 0; i < pos.array.length; i++) if (!Number.isFinite(pos.array[i])) { ok = false; break; }
        if (!ok) {
          const chain = []; for (let p = o; p && chain.length < 4; p = p.parent) chain.push({ t: p.type, p: p.position && p.position.toArray(), r: p.rotation && p.rotation.toArray().slice(0, 3), s: p.scale && p.scale.toArray() });
          console.warn('BADMESH ' + mat.color.getHexString() + ' ' + raw.type + ' ' + JSON.stringify(chain));
          continue;
        }
        if (!g.attributes.normal) g.computeVertexNormals();
        prepared.push({ o, g, count: pos.count });
        total += pos.count;
      }
      if (!total) continue;
      const positions = new Float32Array(total * 3), normals = new Float32Array(total * 3), uvs = new Float32Array(total * 2);
      const nm = new T.Matrix3(), v = new T.Vector3();
      let off = 0, cast = false, recv = false;
      for (const pr of prepared) {
        const o = pr.o, g = pr.g, count = pr.count, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
        nm.getNormalMatrix(o.matrixWorld);
        for (let i = 0; i < count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          const idx = (off + i) * 3;
          positions[idx] = v.x; positions[idx + 1] = v.y; positions[idx + 2] = v.z;
          v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
          normals[idx] = v.x; normals[idx + 1] = v.y; normals[idx + 2] = v.z;
          const ti = (off + i) * 2;
          uvs[ti] = uv ? uv.getX(i) : 0; uvs[ti + 1] = uv ? uv.getY(i) : 0;
        }
        off += count; cast = cast || o.castShadow; recv = recv || o.receiveShadow;
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(positions, 3));
      geo.setAttribute('normal', new T.BufferAttribute(normals, 3));
      geo.setAttribute('uv', new T.BufferAttribute(uvs, 2));
      geo.computeBoundingBox(); geo.computeBoundingSphere();
      const mesh = new T.Mesh(geo, mat);
      mesh.castShadow = cast; mesh.receiveShadow = recv; mesh.frustumCulled = true;
      mesh.matrixAutoUpdate = false; scene.add(mesh);
      for (const pr of prepared) removals.push(pr.o);
      mergedBuckets++; mergedParts += prepared.length;
    }
    for (const o of removals) if (o.parent) o.parent.remove(o);
    return { buckets: mergedBuckets, parts: mergedParts };
  }

  function createWorld(scene, renderer) {
    const state = {
      scene, renderer, mats: createMaterials(), colliders: { circles: [], boxes: [] },
      waterMeshes: [], waterUniforms: null, skyUniforms: null, sky: null, sun: null, hemi: null,
      lanternMats: [], latticeMats: [], petals: [], jets: [], butterflies: [], floats: []
    };
    state.addCircle = (x, z, r) => state.colliders.circles.push({ x, z, r });
    state.addBox = (x, z, w, d, rot) => state.colliders.boxes.push({ x, z, hw: w / 2, hd: d / 2, rot: rot || 0 });
    state.localToWorld2 = (g, x, z) => {
      const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y);
      return { x: g.position.x + x * c + z * s, z: g.position.z - x * s + z * c };
    };

    // 灯光
    state.hemi = new T.HemisphereLight(0xd7ebf4, 0x77815a, 1.35); scene.add(state.hemi);
    const sun = new T.DirectionalLight(0xffe2b0, 2.55);
    sun.castShadow = true;
    sun.shadow.mapSize.set(window.innerWidth < 900 ? 1024 : 2048, window.innerWidth < 900 ? 1024 : 2048);
    const sc = sun.shadow.camera; sc.left = -52; sc.right = 52; sc.top = 52; sc.bottom = -52; sc.near = 1; sc.far = 190;
    sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.035;
    scene.add(sun); scene.add(sun.target); state.sun = sun;
    scene.fog = new T.FogExp2(0xdedccc, 0.0021);

    buildSkyAndHills(state);
    buildGroundAndWater(state);
    YMY.WorldKit = { box, cyl, sphere, plane, rod, v3, polyRoofGeometry, makeRoofGeometry, canvasTexture, makePlaqueTexture, rng, clamp, lerp };
    YMY.Architecture.populate(state);
    // 远处树林环带（无碰撞）
    YMY.Architecture.addDistantTrees(state);
    // 建筑构件按材质合批，减少绘制调用
    state.mergeInfo = mergeStaticGeometry(scene);

    state.applyPhase = function (phase, immediate) {
      const top = new T.Color(phase.top), horizon = new T.Color(phase.horizon), lower = new T.Color(phase.lower);
      state.skyUniforms.uTop.value.copy(top); state.skyUniforms.uHorizon.value.copy(horizon); state.skyUniforms.uLower.value.copy(lower);
      state.skyUniforms.uCloud.value.set(phase.cloud); state.skyUniforms.uSunColor.value.set(phase.sunColor);
      state.skyUniforms.uSunDir.value.fromArray(phase.sunDir).normalize();
      state.waterUniforms.uDeep.value.set(phase.waterDeep); state.waterUniforms.uShallow.value.set(phase.waterShallow);
      state.waterUniforms.uSky.value.set(phase.waterSky); state.waterUniforms.uSunColor.value.set(phase.sunColor);
      state.waterUniforms.uSunDir.value.fromArray(phase.sunDir).normalize();
      state.sun.color.set(phase.sunColor); state.sun.intensity = phase.dirInt;
      state.hemi.color.set(phase.hemiSky); state.hemi.groundColor.set(phase.hemiGround); state.hemi.intensity = phase.hemiInt;
      scene.fog.color.set(phase.fog); scene.fog.density = phase.fogDensity;
      renderer.toneMappingExposure = phase.exposure;
      state.mats.lattice.emissiveIntensity = 0.08 + (phase.lantern - .7) * .2;
      state.mats.latticeSoft.emissiveIntensity = 0.06 + (phase.lantern - .7) * .16;
      state.mats.lantern.emissiveIntensity = phase.lantern;
      state.currentPhase = phase;
    };

    state.update = function (dt, time, playerPos, cameraPos) {
      state.skyUniforms.uTime.value = time;
      state.waterUniforms.uTime.value = time;
      const cp = cameraPos || state.renderer.__camPos || new T.Vector3();
      state.sky.position.copy(cp);
      // 靠近镜头的树冠与树干柔和隐去，避免遮挡取景
      if (state.fadeGroups) {
        for (const fg of state.fadeGroups) {
          const arr = fg.mesh.instanceMatrix.array, base = fg.base;
          let dirty = false;
          for (let i = 0; i < fg.count; i++) {
            const d = Math.hypot(cp.x - fg.cx[i], cp.z - fg.cz[i]);
            let f = 1;
            if (d < fg.inner) f = 0.001;
            else if (d < fg.radius) { const t = (d - fg.inner) / (fg.radius - fg.inner); f = Math.max(0.001, t * t * (3 - 2 * t)); }
            if (Math.abs(f - fg.last[i]) > 0.005) {
              fg.last[i] = f; const o = i * 16;
              for (let k = 0; k < 16; k++) arr[o + k] = base[o + k];
              arr[o] *= f; arr[o + 1] *= f; arr[o + 2] *= f;
              arr[o + 4] *= f; arr[o + 5] *= f; arr[o + 6] *= f;
              arr[o + 8] *= f; arr[o + 9] *= f; arr[o + 10] *= f;
              arr[o + 12] = fg.cx[i] + (base[o + 12] - fg.cx[i]) * f;
              arr[o + 13] = base[o + 13] * f;
              arr[o + 14] = fg.cz[i] + (base[o + 14] - fg.cz[i]) * f;
              dirty = true;
            }
          }
          if (dirty) fg.mesh.instanceMatrix.needsUpdate = true;
        }
      }
      // 主光跟随玩家以保持清晰阴影
      const sd = state.skyUniforms.uSunDir.value;
      state.sun.target.position.set(playerPos.x, 0, playerPos.z);
      state.sun.position.set(playerPos.x + sd.x * 85, sd.y * 85 + 8, playerPos.z + sd.z * 85);
      state.sun.target.updateMatrixWorld();
      // 水面浮叶、水花和落花
      for (const f of state.floats) {
        f.obj.position.y = f.baseY + Math.sin(time * .9 + f.phase) * .025;
        f.obj.rotation.z = Math.sin(time * .6 + f.phase) * .08;
      }
      for (const p of state.petals) {
        p.mesh.position.x += Math.sin(time * 1.1 + p.ph) * dt * .35 + p.wind * dt;
        p.mesh.position.y -= dt * p.speed;
        if (p.mesh.position.y < .1) { p.mesh.position.y = 5.5 + Math.random() * 3; p.mesh.position.x = p.x0 + (Math.random() - .5) * 10; p.mesh.position.z = p.z0 + (Math.random() - .5) * 9; }
        p.mesh.rotation.x += dt * p.spin; p.mesh.rotation.z += dt * p.spin * .6;
      }
      for (const b of state.butterflies) {
        const t = time * b.speed + b.ph;
        b.group.position.set(b.cx + Math.sin(t) * b.rx + Math.sin(t * 2.3) * .5, b.y + Math.sin(t * 1.7) * .55, b.cz + Math.cos(t * .8) * b.rz);
        b.group.rotation.y = Math.atan2(Math.cos(t) * b.rx, -Math.sin(t * .8) * b.rz);
        const flap = Math.sin(time * 15 + b.ph) * .7;
        b.wl.rotation.z = flap; b.wr.rotation.z = -flap;
      }
      if (state.jetMats) for (const jm of state.jetMats) jm.opacity = .43 + Math.sin(time * 5 + jm.userData.ph) * .08;
    };
    return state;
  }

  YMY.createWorld = createWorld;
  YMY.rng = rng;
})();
