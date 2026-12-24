/* 圆明园 · 九州漫游 — 亭台楼阁、桥梁、花木与点景 */
(function () {
  'use strict';
  const T = THREE, YMY = window.YMY, L = YMY.LAYOUT;
  let K, box, cyl, sphere, plane, rod, v3, polyRoofGeometry, makeRoofGeometry, canvasTexture, makePlaqueTexture, rng, clamp, lerp;
  const localMats = {};
  function bind() {
    K = YMY.WorldKit;
    ({ box, cyl, sphere, plane, rod, v3, polyRoofGeometry, makeRoofGeometry, canvasTexture, makePlaqueTexture, rng, clamp, lerp } = K);
    if (!localMats.diamond) {
      localMats.diamond = new T.MeshStandardMaterial({ color: 0x244d4d, roughness: .25, metalness: .35, emissive: 0xffbb70, emissiveIntensity: 0.04 });
      localMats.white = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .92 });
      localMats.flower = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .85 });
    }
  }

  function makeRail(g, ax, az, bx, bz, y, mat, opts) {
    opts = opts || {};
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz); if (len < .05) return;
    const ang = Math.atan2(-dz, dx), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const h = opts.height || .82, gap = opts.gap || 1.1;
    box(g, len, .13, .16, mat, mx, y + h, mz, ang);
    box(g, len, .065, .09, mat, mx, y + h * .46, mz, ang);
    const n = Math.max(1, Math.round(len / gap));
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = ax + dx * t, z = az + dz * t;
      box(g, .16, h, .16, mat, x, y + h / 2, z, ang);
      if (opts.finial !== false) box(g, .23, .12, .23, mat, x, y + h + .09, z, ang);
    }
  }

  function createPlaqueTextureAndMat(text) {
    if (localMats['plaque_' + text]) return localMats['plaque_' + text];
    const tex = makePlaqueTexture(text);
    const mat = new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    localMats['plaque_' + text] = mat; return mat;
  }

  function addPlaque(parent, text, width, x, y, z, ry, mats) {
    const g = new T.Group(); g.position.set(x, y, z); if (ry) g.rotation.y = ry;
    const h = width * 144 / 512;
    box(g, width + .24, h + .22, .13, mats.gold, 0, 0, -.03, 0, false, false);
    box(g, width + .08, h + .08, .15, mats.redDark, 0, 0, .015, 0, false, false);
    const p = plane(g, width, h, createPlaqueTextureAndMat(text), 0, 0, .105);
    p.renderOrder = 3;
    parent.add(g); return g;
  }

  function addLantern(parent, x, y, z, mats, scale, cast) {
    const sc = scale || 1, g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(sc); parent.add(g);
    cyl(g, .016, .016, .46, mats.woodDark, 0, .22, 0, 5, false, false);
    sphere(g, 1, mats.lantern, 0, 0, 0, .245, .31, .245, false);
    cyl(g, .13, .15, .07, mats.gold, 0, .3, 0, 10, false, false);
    cyl(g, .12, .14, .065, mats.gold, 0, -.3, 0, 10, false, false);
    cyl(g, .025, .075, .36, mats.lanternTassel, 0, -.5, 0, 6, false, false);
    cyl(g, .055, .055, .09, mats.gold, 0, -.67, 0, 8, false, false);
    if (cast) g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  function addLanternPost(state, x, z, mats, rot, register) {
    const g = new T.Group(); g.position.set(x, 0, z); if (rot) g.rotation.y = rot; state.scene.add(g);
    cyl(g, .28, .36, .32, mats.stone, 0, .16, 0, 8);
    cyl(g, .22, .28, .12, mats.marble, 0, .38, 0, 8);
    cyl(g, .075, .1, 2.45, mats.woodDark, 0, 1.6, 0, 7);
    box(g, .8, .075, .075, mats.woodDark, .2, 2.8, 0);
    cyl(g, .026, .026, .24, mats.woodDark, .5, 2.68, 0, 5, false, false);
    addLantern(g, .5, 2.34, 0, mats, .82, false);
    if (register !== false) state.addCircle(x, z, .38);
    return g;
  }

  function createRoof(state, roofMat, w, d, h, opts) {
    opts = opts || {};
    const mats = state.mats;
    const geoInfo = makeRoofGeometry(w, d, h, opts.overhang === undefined ? 1.35 : opts.overhang, opts.lift === undefined ? .7 : opts.lift, opts.ridgeInset || 0);
    const g = new T.Group(), geo = geoInfo.geo;
    const mesh = new T.Mesh(geo, roofMat); mesh.castShadow = true; mesh.receiveShadow = false; g.add(mesh);
    const trim = opts.trim || mats.gold, halfW = geoInfo.halfW, halfD = geoInfo.halfD, r = geoInfo.r, lf = geoInfo.lf;
    // 檐口金线
    box(g, 2 * halfW + .1, .14, .15, trim, 0, .05, halfD, 0, false, false);
    box(g, 2 * halfW + .1, .14, .15, trim, 0, .05, -halfD, 0, false, false);
    box(g, .15, .14, 2 * halfD + .1, trim, halfW, .05, 0, 0, false, false);
    box(g, .15, .14, 2 * halfD + .1, trim, -halfW, .05, 0, 0, false, false);
    // 正脊与鸱吻
    if (r > .25) {
      rod(g, v3(-r - .16, h + .15, 0), v3(r + .16, h + .15, 0), .14, trim, 8);
      for (const sx of [-1, 1]) {
        sphere(g, .22, trim, sx * (r + .2), h + .22, 0, 1, 1.1, 1, false);
        const tip = new T.Mesh(new T.ConeGeometry(.15, .55, 5), trim);
        tip.position.set(sx * (r + .27), h + .55, 0); tip.rotation.z = -sx * .25; tip.castShadow = false; g.add(tip);
      }
    }
    // 顶部宝瓶
    sphere(g, r > .25 ? .19 : .24, trim, 0, h + .27, 0, 1, 1.15, 1, false);
    cyl(g, .03, .13, .46, trim, 0, h + .63, 0, 7, false, false);
    // 四条垂脊与翘角
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      rod(g, v3(sx * r, h + .13, 0), v3(sx * halfW * .985, lf + .08, sz * halfD * .985), .1, trim, 6);
      const dir = v3(sx * .82, .52, sz * .82).normalize();
      const fin = new T.Mesh(new T.ConeGeometry(.14, .98, 5), trim);
      fin.position.set(sx * halfW * .95 + dir.x * .35, lf + .1 + dir.y * .35, sz * halfD * .95 + dir.z * .35);
      fin.quaternion.setFromUnitVectors(v3(0, 1, 0), dir); fin.castShadow = false; g.add(fin);
    }
    g.userData.topY = h + .65; return g;
  }

  function createHall(state, o) {
    const mats = state.mats;
    const cw = o.w, cd = o.d, h = o.h === undefined ? 4.0 : o.h, base = o.base === undefined ? .72 : o.base;
    const wallMat = o.wall || mats.redWall, roofMat = o.roof || mats.roofJade, colMat = o.column || mats.redBright;
    const simple = !!o.simple, doubleEave = !!o.doubleEave;
    const g = new T.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.rot || 0; state.scene.add(g);
    // 白石台基
    box(g, cw + 2.8, base, cd + 2.8, mats.stoneLight, 0, base / 2, .25);
    box(g, cw + 2.98, .12, cd + 2.98, mats.marble, 0, base - .055, .25);
    box(g, cw + 2.5, .16, cd + 2.5, mats.stone, 0, .08, .25);
    const frontZ = cd / 2 + 1.65;
    const stairW = Math.min(9.5, cw * .44);
    if (!simple && o.steps !== 0) {
      for (let i = 0; i < 3; i++) {
        const topH = base * (1 - (i + 1) / 4);
        box(g, stairW - i * .28, topH, .55, mats.stoneLight, 0, topH / 2, frontZ + (i + .5) * .52);
        box(g, stairW - i * .28, .055, .58, mats.marble, 0, topH + .015, frontZ + (i + .5) * .52);
      }
      // 御路丹陛浮雕
      const ramp = box(g, Math.min(3.0, stairW * .34), .16, 1.65, mats.marble, 0, base * .52, frontZ + .72);
      ramp.rotation.x = -.46;
    }
    if (!simple) {
      // 台基栏杆（正面为台阶留口）
      const edgeX = cw / 2 + 1.3, edgeZ = cd / 2 + 1.5;
      if (o.rails !== false) {
        makeRail(g, -edgeX, edgeZ, -stairW / 2 - .22, edgeZ, base, mats.marble, { height: .8, gap: 1.05 });
        makeRail(g, stairW / 2 + .22, edgeZ, edgeX, edgeZ, base, mats.marble, { height: .8, gap: 1.05 });
        makeRail(g, -edgeX, -cd / 2 - 1.02, -edgeX, edgeZ, base, mats.marble, { height: .8, gap: 1.15 });
        makeRail(g, edgeX, -cd / 2 - 1.02, edgeX, edgeZ, base, mats.marble, { height: .8, gap: 1.15 });
        // 台阶两侧望柱
        for (const sx of [-1, 1]) {
          const px = sx * (stairW / 2 + .12), pz = frontZ + 1.72;
          box(g, .27, 1.1, .27, mats.marble, px, .55, pz); sphere(g, .16, mats.marble, px, 1.2, pz, 1, 1.2, 1, false);
        }
      }
    }
    // 墙体与木构
    const bodyW = cw - 1.05, bodyD = cd - .9, bodyH = h - .22, bodyCz = -.12;
    box(g, bodyW, bodyH, bodyD, wallMat, 0, base + bodyH / 2, bodyCz);
    box(g, bodyW + .06, .22, bodyD + .06, mats.redDark, 0, base + .11, bodyCz);
    box(g, cw + .35, .32, .38, mats.redDark, 0, base + h - .03, cd / 2 - .12);
    box(g, cw + .35, .32, .38, mats.redDark, 0, base + h - .03, -cd / 2 + .12);
    box(g, cw + .55, .18, cd + .55, mats.beam, 0, base + h + .1, 0);
    // 檐柱
    const bays = o.bays || Math.max(3, Math.round(cw / 3.3));
    const colR = Math.min(.25, .1 + cw * .008);
    for (let i = 0; i <= bays; i++) {
      const x = -cw / 2 + .44 + i * (cw - .88) / bays;
      for (const z of [cd / 2 - .28, -cd / 2 + .28]) {
        cyl(g, colR * .9, colR, h, colMat, x, base + h / 2, z, 10);
        cyl(g, colR * 1.45, colR * 1.5, .15, mats.marble, x, base + .075, z, 10);
        box(g, colR * 3.4, .23, colR * 3.4, mats.beam, x, base + h - .25, z);
      }
    }
    // 格扇窗与槛墙
    const frontZ2 = cd / 2 - .045;
    const dadoH = h * .22;
    box(g, cw - 1.15, dadoH, .14, mats.redDark, 0, base + dadoH / 2 + .02, frontZ2);
    box(g, cw - 1.05, .09, .18, mats.beam, 0, base + dadoH + .03, frontZ2 + .03);
    const latW = cw - 1.5, latH = h * .57, latY = base + dadoH + .09 + latH / 2 + .05;
    plane(g, latW, latH, o.lattice || mats.lattice, 0, latY, frontZ2 + .068);
    // 侧/后墙也以暗色格窗点出层次
    if (!simple) {
      for (const sx of [-1, 1]) {
        plane(g, cd - 2.0, h * .47, mats.latticeSoft, sx * (bodyW / 2 + .02), base + h * .5, bodyCz, sx * Math.PI / 2);
      }
    }
    // 中央朱门
    if (o.doors !== false) {
      const dp = Math.min(3.7, (cw - 1.1) / bays * .88), dh = h * .74;
      box(g, dp + .42, dh + .28, .16, mats.beam, 0, base + dh / 2 + .15, cd / 2 - .01);
      box(g, dp, dh, .3, mats.redDark, 0, base + dh / 2 + .16, cd / 2 + .03);
      box(g, .07, dh, .32, mats.redDark, 0, base + dh / 2 + .16, cd / 2 + .035);
      for (const sx of [-1, 1]) for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
        sphere(g, .042, mats.gold, sx * (dp * .27 + c * dp * .22), base + dh * .22 + r * dh * .18, cd / 2 + .205, 1, 1, .55, false);
      }
      for (const sx of [-1, 1]) sphere(g, .075, mats.gold, sx * .23, base + dh * .53 + .16, cd / 2 + .205, 1, 1, .55, false);
    }
    const roofY = base + h + .19;
    let topY = roofY, plaqueY, plaqueZ = cd / 2 + .12, plaqueW = o.plaqueW || Math.min(4.5, cw * .3);
    if (doubleEave) {
      const lowH = o.roofLowH || 1.6, upW = cw * .72, upD = cd * .68, upH = o.upperH || Math.max(1.8, h * .46);
      const r1 = createRoof(state, roofMat, cw + .35, cd + .35, lowH, { overhang: 1.55, lift: .82 }); r1.position.y = roofY; g.add(r1);
      const upBase = roofY + lowH * .57;
      // 上层回廊
      box(g, upW + 1.8, .16, upD + 1.8, mats.redDark, 0, upBase - .02, 0);
      makeRail(g, -(upW + 1.7) / 2, (upD + 1.7) / 2, (upW + 1.7) / 2, (upD + 1.7) / 2, upBase + .07, mats.redBright, { height: .56, gap: 1.0, finial: false });
      makeRail(g, -(upW + 1.7) / 2, -(upD + 1.7) / 2, -(upW + 1.7) / 2, (upD + 1.7) / 2, upBase + .07, mats.redBright, { height: .56, gap: 1.0, finial: false });
      makeRail(g, (upW + 1.7) / 2, -(upD + 1.7) / 2, (upW + 1.7) / 2, (upD + 1.7) / 2, upBase + .07, mats.redBright, { height: .56, gap: 1.0, finial: false });
      // 上层墙身
      box(g, upW - .5, upH, upD - .55, o.upperWall || wallMat, 0, upBase + upH / 2, 0);
      box(g, upW + .12, .26, .3, mats.redDark, 0, upBase + upH - .1, upD / 2 - .14);
      box(g, upW + .1, .16, .28, mats.beam, 0, upBase + .1, upD / 2 - .12);
      const uBays = Math.max(3, Math.round(upW / 3.3));
      for (let i = 0; i <= uBays; i++) {
        const x = -upW / 2 + .35 + i * (upW - .7) / uBays;
        cyl(g, colR * .82, colR * .92, upH, colMat, x, upBase + upH / 2, upD / 2 - .18, 9);
        cyl(g, colR * .82, colR * .92, upH, colMat, x, upBase + upH / 2, -upD / 2 + .18, 9);
      }
      plane(g, upW - 1.15, upH * .62, o.lattice || mats.lattice, 0, upBase + upH * .54, upD / 2 - .015);
      box(g, upW - 1.05, .11, .17, mats.beam, 0, upBase + upH * .22, upD / 2 + .03);
      const rH2 = o.roofTopH || Math.max(1.8, Math.min(upW, upD) * .48);
      const r2 = createRoof(state, roofMat, upW + .3, upD + .3, rH2, { overhang: 1.55, lift: .82 }); r2.position.y = upBase + upH + .17; g.add(r2);
      plaqueY = upBase + upH * .55; plaqueZ = upD / 2 + .16;
      topY = upBase + upH + .17 + rH2 + .65;
    } else {
      const roofH = o.roofH || Math.max(2.0, Math.min(cw, cd) * .46);
      const r1 = createRoof(state, roofMat, cw + .35, cd + .35, roofH, { overhang: 1.55, lift: .82, trim: o.trim });
      r1.position.y = roofY; g.add(r1);
      plaqueY = base + h - .38; plaqueZ = cd / 2 + .16;
      topY = roofY + roofH + .65;
    }
    if (o.name) addPlaque(g, o.name, plaqueW, 0, plaqueY, plaqueZ, 0, mats);
    if (o.lanterns !== false) {
      const lx = cw / 2 - 1.0, ly = base + h - .3, lz = cd / 2 + .85;
      addLantern(g, -lx, ly, lz, mats, .95, false); addLantern(g, lx, ly, lz, mats, .95, false);
      if (cw > 14) { addLantern(g, -3.3, ly, lz, mats, .8, false); addLantern(g, 3.3, ly, lz, mats, .8, false); }
    }
    if (o.register !== false) {
      const cw2 = cw + 2.9, cd2 = cd + 3.5, off = 1.2;
      const wp = state.localToWorld2(g, 0, off);
      state.addBox(wp.x, wp.z, cw2, cd2, g.rotation.y);
    }
    return { group: g, topY, frontZ, base };
  }

  function createPavilion(state, o) {
    const mats = state.mats;
    const sides = o.sides || 6, r = o.r || 2.8, h = o.h || 3.1, base = o.base === undefined ? .5 : o.base;
    const roofMat = o.roof || mats.roofJade;
    const g = new T.Group(); g.position.set(o.x, 0, o.z); if (o.rot) g.rotation.y = o.rot; state.scene.add(g);
    cyl(g, r + 1.05, r + 1.22, base, mats.stoneLight, 0, base / 2, 0, sides);
    cyl(g, r + 1.12, r + 1.12, .1, mats.marble, 0, base - .04, 0, sides);
    // 台阶
    for (let i = 0; i < 2; i++) {
      const topH = base * (1 - (i + 1) / 3);
      box(g, 2.6 - i * .3, topH, .55, mats.stoneLight, 0, topH / 2, r + 1.05 + (i + .5) * .48);
    }
    const offset = Math.PI / sides;
    const colPoints = [];
    for (let i = 0; i < sides; i++) {
      const a = offset + i * Math.PI * 2 / sides;
      const px = Math.sin(a) * r, pz = Math.cos(a) * r;
      colPoints.push([px, pz, a]);
      cyl(g, .17, .21, h, o.column || mats.redBright, px, base + h / 2, pz, 9);
      cyl(g, .27, .3, .13, mats.marble, px, base + .065, pz, 9);
      box(g, .5, .2, .5, mats.beam, px, base + h - .12, pz);
      addLantern(g, px * .94, base + h - .38, pz * .94, mats, .72, false);
    }
    // 美人靠坐凳
    for (let i = 0; i < sides; i++) {
      const a = colPoints[i][2], b = colPoints[(i + 1) % sides][2];
      const midA = (a + b) / 2;
      if (Math.abs(Math.atan2(Math.sin(midA), Math.cos(midA))) < (sides === 4 ? .86 : .55)) continue;
      const pa = colPoints[i], pb = colPoints[(i + 1) % sides];
      rod(g, v3(pa[0], base + h - .2, pa[1]), v3(pb[0], base + h - .2, pb[1]), .11, mats.redDark, 6);
      rod(g, v3(pa[0] * .93, base + .48, pa[1] * .93), v3(pb[0] * .93, base + .48, pb[1] * .93), .075, mats.woodRed, 6);
      // 靠背栏
      const inset = .78, p1 = v3(pa[0] * inset, base + .85, pa[1] * inset), p2 = v3(pb[0] * inset, base + .85, pb[1] * inset);
      rod(g, p1, p2, .055, mats.woodRed, 5);
    }
    // 攒尖顶
    const roofH = o.roofH || (r * .72 + .2);
    const rg = new T.Mesh(polyRoofGeometry(r + 1.35, sides, roofH, .66, .12), roofMat);
    rg.position.y = base + h + .12; rg.castShadow = true; g.add(rg);
    const roofY = base + h + .12;
    for (let i = 0; i < sides; i++) {
      const a = offset + i * Math.PI * 2 / sides, ex = Math.sin(a) * (r + 1.35), ez = Math.cos(a) * (r + 1.35);
      rod(g, v3(.08, roofY + roofH, 0), v3(ex, roofY + .66, ez), .095, o.trim || mats.gold, 6);
      const fin = new T.Mesh(new T.ConeGeometry(.12, .82, 5), o.trim || mats.gold);
      const dir = v3(Math.sin(a) * .86, .48, Math.cos(a) * .86).normalize();
      fin.position.set(ex * .97 + dir.x * .22, roofY + .68 + dir.y * .22, ez * .97 + dir.z * .22);
      fin.quaternion.setFromUnitVectors(v3(0, 1, 0), dir); g.add(fin);
      // 宝顶下的短柱
      if (i === 0) { /* 装饰性垂莲柱在角上 */ }
      cyl(g, .075, .11, .42, mats.gold, ex * .88, roofY + .56, ez * .88, 6, false, false);
      sphere(g, .115, mats.gold, ex * .88, roofY + .3, ez * .88, 1, 1.25, 1, false);
    }
    // 檐口线
    const ring = new T.Mesh(new T.TorusGeometry(r + 1.34, .055, 5, sides * 4), mats.gold);
    ring.rotation.x = Math.PI / 2; ring.rotation.z = offset; ring.position.y = roofY + .03; g.add(ring);
    sphere(g, .23, mats.gold, 0, roofY + roofH + .16, 0, 1, 1.1, 1, false);
    cyl(g, .03, .11, .55, mats.gold, 0, roofY + roofH + .55, 0, 7, false, false);
    sphere(g, .13, mats.gold, 0, roofY + roofH + .88, 0, 1, 1.2, 1, false);
    if (o.name) addPlaque(g, o.name, o.plaqueW || 2.6, 0, base + h - .1, r * .87, 0, mats);
    if (o.register !== false) state.addCircle(o.x, o.z, r + 1.25);
    return { group: g, topY: roofY + roofH + 1 };
  }

  function createGallery(state, pts, o) {
    o = o || {}; const mats = state.mats, w = o.w || 2.4, h = o.h || 2.75, base = o.base === undefined ? .3 : o.base;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      if (len < .2) continue;
      const rot = Math.atan2(-dz, dx), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      const g = new T.Group(); g.position.set(mx, 0, mz); g.rotation.y = rot; state.scene.add(g);
      box(g, len + .25, base, w + .5, mats.stoneLight, 0, base / 2, 0);
      const n = Math.max(2, Math.round(len / 2.5));
      for (let j = 0; j <= n; j++) {
        const x = -len / 2 + j * len / n;
        for (const sz of [-1, 1]) {
          cyl(g, .14, .17, h, o.column || mats.redBright, x, base + h / 2, sz * (w / 2 - .16), 8);
          cyl(g, .22, .25, .1, mats.marble, x, base + .05, sz * (w / 2 - .16), 8);
        }
      }
      for (const sz of [-1, 1]) {
        box(g, len, .26, .24, mats.redDark, 0, base + h - .12, sz * (w / 2 - .16));
        makeRail(g, -len / 2, sz * (w / 2 - .35), len / 2, sz * (w / 2 - .35), base + .06, mats.redBright, { height: .47, gap: 1.3, finial: false });
      }
      box(g, len, .16, w + .25, mats.beam, 0, base + h + .02, 0);
      const roof = createRoof(state, o.roof || mats.roofJade, len, w + .3, o.roofH || 1.05, { overhang: .65, lift: .34 });
      roof.position.y = base + h + .08; g.add(roof);
      state.addBox(mx, mz, len + .3, w + .7, rot);
    }
  }

  /* ============ 桥与水上栈道 ============ */
  function createStoneBridge(state, a, b, width, arch) {
    const mats = state.mats, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const rot = Math.atan2(-dz, dx), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const g = new T.Group(); g.position.set(mx, 0, mz); g.rotation.y = rot; state.scene.add(g);
    const n = Math.max(5, Math.round(len / 2.0)), segLen = len / n;
    const archAt = t => arch * Math.sin(Math.PI * t);
    // 桥身石拱与桥墩
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, x = -len / 2 + t * len, y = archAt(t), slope = Math.atan(Math.PI * arch / len * Math.cos(Math.PI * t));
      const deck = box(g, segLen + .06, .24, width, mats.stoneLight, x, .08 + y, 0);
      deck.rotation.z = slope;
      const lip = box(g, segLen + .08, .09, width + .18, mats.marble, x, .24 + y, 0); lip.rotation.z = slope;
    }
    // 桥下两个桥洞的意象：中段略抬高并加石墩
    for (const sx of [-len * .27, len * .27]) {
      box(g, 1.2, .8, width + .6, mats.stone, sx, -.12, 0);
      box(g, 1.55, .25, width + .85, mats.stoneDark, sx, -.5, 0);
    }
    // 栏杆
    const postN = Math.max(4, Math.round(len / 2.1));
    for (const sz of [-1, 1]) {
      const zz = sz * (width / 2 - .02);
      let prevTop = null, prevMid = null;
      for (let i = 0; i <= postN; i++) {
        const t = i / postN, x = -len / 2 + t * len, y = archAt(t);
        box(g, .18, 1.05, .18, mats.marble, x, .24 + y + .52, zz);
        sphere(g, .125, mats.marble, x, .24 + y + 1.1, zz, 1, 1.15, 1, false);
        const top = v3(x, .24 + y + 1.0, zz), mid = v3(x, .24 + y + .58, zz);
        if (prevTop) { rod(g, prevTop, top, .075, mats.marble, 6); rod(g, prevMid, mid, .05, mats.marble, 6); }
        prevTop = top; prevMid = mid;
      }
      for (const sx of [-1, 1]) {
        const x = sx * (len / 2 + .15), y = sx * .0;
        box(g, .3, 1.35, .3, mats.marble, x, .82, zz); sphere(g, .17, mats.marble, x, 1.58, zz, 1, 1.2, 1, false);
      }
    }
    return g;
  }

  function createWoodWalk(state, a, b, half) {
    const mats = state.mats, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), width = half * 2;
    const rot = Math.atan2(-dz, dx), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const g = new T.Group(); g.position.set(mx, 0, mz); g.rotation.y = rot; state.scene.add(g);
    const n = Math.max(2, Math.round(len / .85));
    for (let i = 0; i < n; i++) {
      const x = -len / 2 + (i + .5) * len / n;
      const deck = box(g, len / n - .035, .13, width, i % 2 ? mats.woodDeck : mats.wood, x, .27, 0);
      deck.material = i % 3 === 0 ? mats.woodRed : (i % 3 === 1 ? mats.woodDeck : mats.wood);
    }
    for (const sz of [-half + .28, half - .28]) box(g, len, .14, .16, mats.woodDark, 0, .14, sz);
    const postN = Math.max(2, Math.round(len / 2.0));
    for (const sz of [-1, 1]) {
      const zz = sz * (half - .05); let prevTop = null, prevMid = null;
      for (let i = 0; i <= postN; i++) {
        const x = -len / 2 + i * len / postN;
        box(g, .13, .88, .13, mats.woodDark, x, .7, zz);
        const top = v3(x, 1.16, zz), mid = v3(x, .8, zz);
        if (prevTop) { rod(g, prevTop, top, .075, mats.woodRed, 6); rod(g, prevMid, mid, .045, mats.woodRed, 5); }
        prevTop = top; prevMid = mid;
      }
    }
    return g;
  }

  function createDeck(state, c, r, mats, openAngle) {
    const g = new T.Group(); g.position.set(c.cx, 0, c.cz); state.scene.add(g);
    cyl(g, r, r, .17, mats.woodDeck, 0, .27, 0, 24);
    cyl(g, r + .13, r + .1, .14, mats.woodDark, 0, .18, 0, 24);
    const prevAngle = openAngle === undefined ? 0 : openAngle;
    const seg = 36;
    for (let i = 0; i < seg; i++) {
      const a = i / seg * Math.PI * 2;
      const d = Math.atan2(Math.sin(a - prevAngle), Math.cos(a - prevAngle));
      if (Math.abs(d) < .42) continue;
      const x = Math.sin(a) * (r - .1), z = Math.cos(a) * (r - .1);
      box(g, .13, .88, .13, mats.woodDark, x, .72, z, a);
      const a2 = (i + 1) / seg * Math.PI * 2;
      const d2 = Math.atan2(Math.sin(a2 - prevAngle), Math.cos(a2 - prevAngle));
      if (i < seg - 1 && Math.abs(d2) >= .42) {
        const x2 = Math.sin(a2) * (r - .1), z2 = Math.cos(a2) * (r - .1);
        rod(g, v3(x, 1.16, z), v3(x2, 1.16, z2), .075, mats.woodRed, 6);
        rod(g, v3(x, .8, z), v3(x2, .8, z2), .045, mats.woodRed, 5);
      }
    }
    return g;
  }

  /* ============ 西洋楼水法：海晏堂 ============ */
  function archedWindow(parent, x, y0, z, w, rectH, archR, mats, frameMat) {
    const fm = frameMat || mats.creamLight, gm = localMats.diamond;
    plane(parent, w + .34, rectH + .25, fm, x, y0 + rectH / 2 - .05, z - .018);
    const arcF = new T.Mesh(new T.CircleGeometry(archR + .17, 20, 0, Math.PI), fm);
    arcF.position.set(x, y0 + rectH, z - .018); parent.add(arcF);
    plane(parent, w, rectH, gm, x, y0 + rectH / 2, z + .016);
    const arcG = new T.Mesh(new T.CircleGeometry(archR, 20, 0, Math.PI), gm);
    arcG.position.set(x, y0 + rectH, z + .016); parent.add(arcG);
    box(parent, w + .6, .16, .34, fm, x, y0 - .09, z + .05);
    box(parent, w + .7, .11, .42, mats.creamLight, x, y0 + rectH + archR + .22, z + .04);
    box(parent, .055, rectH + archR * .45, .045, mats.gold, x, y0 + rectH * .55, z + .035, 0, false, false);
    box(parent, w, .045, .043, mats.gold, x, y0 + rectH * .62, z + .035, 0, false, false);
  }

  function createZodiacHead(parent, idx, mats) {
    const br = mats.bronze, hi = mats.bronzeLight;
    const add = (x, y, z, sx, sy, sz, mat, rz, rx) => {
      const s = sphere(parent, 1, mat || br, x, y, z, sx, sy, sz, true);
      if (rz) s.rotation.z = rz; if (rx) s.rotation.x = rx; return s;
    };
    const horn = (x, y, z, rad, len, rz, rx, mat) => {
      const c = new T.Mesh(new T.ConeGeometry(rad, len, 6), mat || br);
      c.position.set(x, y, z); if (rz) c.rotation.z = rz; if (rx) c.rotation.x = rx; c.castShadow = true; parent.add(c); return c;
    };
    // 颈与底托
    cyl(parent, .2, .27, .26, br, 0, .1, -.03, 10);
    add(0, .32, -.01, .31, .3, .3, br);
    if (idx === 0) { // 鼠
      add(0, .25, .25, .2, .170, .24, br);
      add(.23, .55, -.03, .18, .18, .075, hi, -.12); add(-.23, .55, -.03, .18, .18, .075, hi, .12);
      add(0, .25, .43, .075, .075, .075, hi);
      rod(parent, v3(.1, .25, .4), v3(.36, .3, .38), .014, hi, 5); rod(parent, v3(.1, .23, .4), v3(.35, .19, .36), .014, hi, 5);
    } else if (idx === 1) { // 牛
      add(0, .24, .26, .22, .19, .24, br);
      horn(.35, .68, -.02, .075, .42, -.82, -.1, hi); horn(-.35, .68, -.02, .075, .42, .82, -.1, hi);
      add(.29, .47, .0, .15, .085, .08, hi, -.35); add(-.29, .47, .0, .15, .085, .08, hi, .35);
      add(0, .22, .43, .17, .11, .08, hi);
    } else if (idx === 2) { // 虎
      add(0, .23, .27, .22, .18, .23, br);
      add(.23, .55, .0, .14, .14, .09, br, -.35); add(-.23, .55, .0, .14, .14, .09, br, .35);
      add(0, .21, .4, .15, .1, .085, hi);
      add(0, .13, .39, .085, .04, .045, br);
      add(.1, .54, .26, .08, .025, .03, hi, .4); add(-.1, .54, .26, .08, .025, .03, hi, -.4);
    } else if (idx === 3) { // 兔
      add(0, .21, .26, .18, .16, .21, br);
      add(.14, .86, -.05, .09, .34, .07, br, -.15, -.12); add(-.14, .86, -.05, .09, .34, .07, br, .15, -.12);
      add(.13, .86, -.02, .05, .27, .035, hi, -.15, -.12); add(-.13, .86, -.02, .05, .27, .035, hi, .15, -.12);
      add(0, .2, .42, .1, .08, .07, hi);
    } else if (idx === 4) { // 龙
      add(0, .23, .3, .26, .19, .24, br);
      add(0, .12, .45, .18, .1, .14, hi);
      horn(.2, .79, -.05, .075, .4, -.25, -.5, hi); horn(-.2, .79, -.05, .075, .4, .25, -.5, hi);
      for (let i = 0; i < 5; i++) { const a = -1.1 + i * .55; add(Math.sin(a) * .32, .28 + Math.cos(a) * .28, -.13, .1, .1, .09, hi); }
      rod(parent, v3(.12, .15, .46), v3(.34, .1, .52), .018, br, 5); rod(parent, v3(.34, .1, .52), v3(.41, .24, .46), .016, br, 5);
      rod(parent, v3(-.12, .15, .46), v3(-.34, .1, .52), .018, br, 5); rod(parent, v3(-.34, .1, .52), v3(-.41, .24, .46), .016, br, 5);
    } else if (idx === 5) { // 蛇
      parent.remove(parent.children[parent.children.length - 1]);
      // 以盘绕的蛇身代替颈托
      const body = new T.Mesh(new T.TorusGeometry(.27, .115, 8, 24), br); body.rotation.x = Math.PI / 2; body.position.y = .13; body.castShadow = true; parent.add(body);
      const body2 = new T.Mesh(new T.TorusGeometry(.19, .095, 8, 24), hi); body2.rotation.x = Math.PI / 2; body2.position.y = .28; body2.castShadow = true; parent.add(body2);
      add(0, .51, .07, .18, .19, .24, br, 0, .25);
      add(0, .44, .3, .12, .075, .1, hi);
      horn(0, .38, .42, .028, .2, Math.PI / 2, 0, mats.redBright);
    } else if (idx === 6) { // 马
      add(0, .19, .34, .19, .19, .28, br);
      add(0, .29, .45, .14, .13, .13, hi);
      horn(.15, .72, -.06, .065, .25, -.16, 0, br); horn(-.15, .72, -.06, .065, .25, .16, 0, br);
      for (let i = 0; i < 4; i++) add(0, .58 - i * .14, -.26 - i * .035, .075, .13, .15, hi, 0, -.15);
    } else if (idx === 7) { // 羊
      add(0, .2, .27, .2, .17, .22, br);
      add(0, .2, .4, .12, .09, .085, hi);
      for (const sx of [-1, 1]) {
        horn(sx * .17, .73, -.09, .075, .36, sx * .25, -.1, hi);
        const c2 = horn(sx * .25, .79, -.18, .07, .22, sx * .9, -.2, hi);
      }
      add(.28, .4, 0, .14, .07, .08, br, sxFn(-1)); add(-.28, .4, 0, .14, .07, .08, br, sxFn(1));
      add(0, .03, .31, .07, .15, .07, hi);
    } else if (idx === 8) { // 猴
      add(0, .3, .0, .32, .32, .29, br);
      add(.33, .34, 0, .13, .17, .07, hi); add(-.33, .34, 0, .13, .17, .07, hi);
      add(0, .22, .28, .21, .16, .17, hi);
      add(0, .16, .4, .11, .06, .07, br);
      add(0, .49, .25, .19, .055, .07, br);
    } else if (idx === 9) { // 鸡
      for (let i = 0; i < 3; i++) add((i - 1) * .11, .68 + (i === 1 ? .07 : 0), .03, .095, .13, .13, hi);
      add(.25, .44, .02, .12, .065, .06, br, -.3); add(-.25, .44, .02, .12, .065, .06, br, .3);
      const beak = horn(0, .32, .39, .11, .3, 0, Math.PI / 2, hi);
      add(0, .15, .3, .07, .14, .07, mats.redBright); add(.08, .13, .27, .055, .11, .055, mats.redBright); add(-.08, .13, .27, .055, .11, .055, mats.redBright);
    } else if (idx === 10) { // 狗
      add(0, .22, .29, .19, .16, .21, br);
      add(0, .24, .43, .12, .085, .085, hi);
      add(.29, .43, .0, .12, .25, .09, br, -.4, -.1); add(-.29, .43, .0, .12, .25, .09, br, .4, -.1);
      add(.27, .58, -.02, .09, .13, .08, hi, -.55); add(-.27, .58, -.02, .09, .13, .08, hi, .55);
    } else if (idx === 11) { // 猪
      add(0, .24, .26, .24, .17, .22, br);
      const snout = new T.Mesh(new T.CylinderGeometry(.16, .18, .23, 14), hi);
      snout.rotation.x = Math.PI / 2; snout.position.set(0, .22, .43); snout.castShadow = true; parent.add(snout);
      add(.26, .58, .03, .15, .14, .07, br, -.5); add(-.26, .58, .03, .15, .14, .07, br, .5);
      add(0, .21, .555, .14, .13, .035, br);
    }
    function sxFn(v) { return v * .25; }
  }

  function createWestPalace(state) {
    const mats = state.mats;
    const g = new T.Group(); g.position.set(69.5, 0, -17); g.rotation.y = -Math.PI / 2; state.scene.add(g);
    // 场地浅色铺面与台基
    box(g, 31.5, .07, 28.2, mats.creamLight, 0, .035, 9.0, 0, false, true);
    box(g, 29.6, 2.15, 12.6, mats.creamLight, 0, 1.075, 1.3);
    box(g, 30.0, .2, 12.95, mats.stoneLight, 0, 2.15, 1.3);
    box(g, 30.0, .26, 12.95, mats.stone, 0, .18, 1.3);
    box(g, 29.2, .18, 12.3, mats.creamLight, 0, 1.35, 1.3);
    // 台基顶层栏杆
    makeRail(g, -14.6, 7.52, -12.25, 7.52, 2.25, mats.marble, { height: .8, gap: .95 });
    makeRail(g, 12.25, 7.52, 14.6, 7.52, 2.25, mats.marble, { height: .8, gap: .95 });
    makeRail(g, -14.62, -4.98, -14.62, 7.52, 2.25, mats.marble, { height: .8, gap: 1.0 });
    makeRail(g, 14.62, -4.98, 14.62, 7.52, 2.25, mats.marble, { height: .8, gap: 1.0 });
    // 两侧大台阶
    for (const sx of [-1, 1]) {
      const tx = sx * 10.25;
      for (let i = 0; i < 8; i++) {
        const top = 2.15 * (1 - (i + 1) / 8);
        box(g, 3.8, top, .58, mats.creamLight, tx, top / 2, 7.86 + i * .57);
        box(g, 3.95, .065, .61, mats.stoneLight, tx, top + .03, 7.86 + i * .57);
      }
      for (const side of [-1, 1]) {
        const rx = tx + side * 2.08;
        box(g, .42, 2.95, .42, mats.creamLight, rx, 1.48, 7.5);
        sphere(g, .27, mats.marble, rx, 3.08, 7.5, 1, 1.15, 1, false);
        box(g, .42, 1.25, .42, mats.creamLight, rx, .62, 12.42);
        sphere(g, .22, mats.marble, rx, 1.42, 12.42, 1, 1.15, 1, false);
        rod(g, v3(rx, 3.02, 7.78), v3(rx, 1.25, 12.2), .085, mats.marble, 8);
        for (let i = 1; i < 6; i++) {
          const t = i / 6, z = lerp(7.78, 12.2, t), yy = lerp(2.0, .22, t);
          box(g, .15, yy + .8, .15, mats.marble, rx, yy + .4, z);
        }
      }
    }
    // 建筑主体
    const b = new T.Group(); b.position.y = 2.16; g.add(b);
    box(b, 22.2, 8.1, 7.4, mats.cream, 0, 4.05, 0);
    box(b, 22.9, .38, 8.0, mats.creamLight, 0, 8.13, 0);
    box(b, 22.55, .16, 7.75, mats.stoneLight, 0, 8.42, 0);
    box(b, 22.65, .3, 7.85, mats.creamLight, 0, 4.15, 0);
    box(b, 22.5, 1.05, 7.65, mats.stoneLight, 0, .52, 0);
    // 壁柱
    for (const px of [-10.7, -7.15, -3.58, 0, 3.58, 7.15, 10.7]) {
      box(b, px === 0 ? .62 : .48, 7.72, .3, mats.creamLight, px, 4.05, 3.76);
      box(b, px === 0 ? .8 : .64, .25, .44, mats.stoneLight, px, 7.62, 3.86);
      box(b, px === 0 ? .8 : .64, .24, .46, mats.stoneLight, px, 4.43, 3.86);
    }
    // 一层拱窗与中央拱门
    for (const wx of [-8.85, -5.35, -1.8, 1.8, 5.35, 8.85]) archedWindow(b, wx, 1.42, 3.73, 1.36, 1.85, .68, mats, mats.creamLight);
    archedWindow(b, 0, 1.04, 3.78, 1.95, 2.25, .975, mats, mats.creamLight);
    // 二层拱窗
    for (const wx of [-8.85, -5.35, -1.8, 1.8, 5.35, 8.85]) archedWindow(b, wx, 4.93, 3.73, 1.05, 1.25, .525, mats, mats.creamLight);
    // 中央题额
    addPlaque(b, '海晏堂', 4.0, 0, 7.12, 3.86, 0, mats);
    // 山花
    const tri = new T.Shape(); tri.moveTo(-4.6, 0); tri.lineTo(4.6, 0); tri.lineTo(0, 2.6); tri.closePath();
    const ped = new T.Mesh(new T.ExtrudeGeometry(tri, { depth: .58, bevelEnabled: false }), mats.creamLight);
    ped.position.set(0, 8.3, 3.55); ped.castShadow = true; b.add(ped);
    const relief = new T.Mesh(new T.TorusGeometry(.56, .11, 8, 24), mats.gold); relief.position.set(0, 9.38, 4.17); b.add(relief);
    sphere(b, .25, mats.gold, 0, 9.38, 4.17, 1, 1, .38, false);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2;
      rod(b, v3(Math.cos(a) * .62, 9.38 + Math.sin(a) * .62, 4.16), v3(Math.cos(a) * .86, 9.38 + Math.sin(a) * .86, 4.16), .035, mats.gold, 5);
    }
    // 侧翼穹顶楼
    for (const sx of [-1, 1]) {
      const tx = sx * 12.75, tz = -.35;
      box(b, 4.9, 7.25, 6.1, mats.cream, tx, 3.63, tz);
      box(b, 5.25, .3, 6.5, mats.creamLight, tx, 7.15, tz);
      box(b, 5.15, 1.1, 6.35, mats.stoneLight, tx, .55, tz);
      for (const cx of [-2.15, 2.15]) for (const cz of [-2.65, 3.05]) {
        box(b, .42, 6.95, .34, mats.creamLight, tx + cx, 3.55, tz + cz);
      }
      archedWindow(b, tx, 3.35, tz + 3.06, 1.35, 2.25, .68, mats, mats.creamLight);
      archedWindow(b, tx, .75, tz + 3.06, 1.3, .75, .65, mats, mats.stoneLight);
      const drum = cyl(b, 2.18, 2.18, .9, mats.creamLight, tx, 7.75, tz, 18);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; box(b, .22, .96, .22, mats.creamLight, tx + Math.sin(a) * 2.14, 7.75, tz + Math.cos(a) * 2.14, a); }
      const domeGeo = new T.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2);
      const dome = new T.Mesh(domeGeo, mats.roofCopper);
      dome.position.set(tx, 8.2, tz); dome.scale.set(2.28, 1.82, 2.28); dome.castShadow = true; b.add(dome);
      cyl(b, .2, .36, .8, mats.gold, tx, 10.25, tz, 10);
      sphere(b, .25, mats.gold, tx, 10.8, tz, 1, 1.2, 1, false);
      cyl(b, .02, .1, .6, mats.gold, tx, 11.25, tz, 6, false, false);
      // 顶楼小窗与花瓶栏杆
      makeRail(b, tx - 2.35, tz + 3.12, tx + 2.35, tz + 3.12, 7.3, mats.creamLight, { height: .62, gap: .69, finial: false });
      makeRail(b, tx - 2.35, tz - 2.72, tx + 2.35, tz - 2.72, 7.3, mats.creamLight, { height: .62, gap: .69, finial: false });
      // 小天使花瓶式顶饰
      for (const cx of [-2.2, 2.2]) {
        cyl(b, .18, .28, .55, mats.creamLight, tx + cx, 7.75, tz + 3.1, 8);
        sphere(b, .16, mats.gold, tx + cx, 8.1, tz + 3.1, 1, 1.1, 1, false);
      }
    }
    // 铜瓦坡顶
    const roof = createRoof(state, mats.roofCopper, 21.8, 7.2, 2.15, { overhang: .35, lift: .08, trim: mats.creamLight });
    roof.position.y = 8.5; b.add(roof);
    // 屋面最高处栏杆（中段）
    makeRail(b, -10.8, 3.72, -4.9, 3.72, 8.55, mats.creamLight, { height: .7, gap: .78, finial: false });
    makeRail(b, 4.9, 3.72, 10.8, 3.72, 8.55, mats.creamLight, { height: .7, gap: .78, finial: false });

    // ===== 贝壳水法、喷水池、十二兽首 =====
    const pool = { x: 0, z: 13.4, rx: 7.4, rz: 5.7 };
    // 池壁与压顶
    const wallGeo = new T.CylinderGeometry(1, 1, .8, 56, 1, true);
    const poolWall = new T.Mesh(wallGeo, mats.creamLight); poolWall.scale.set(pool.rx, 1, pool.rz); poolWall.position.set(pool.x, .4, pool.z); poolWall.castShadow = true; poolWall.receiveShadow = true; g.add(poolWall);
    const baseRing = new T.Mesh(new T.CylinderGeometry(1, 1.02, .16, 56), mats.stoneLight); baseRing.scale.set(pool.rx + .2, 1, pool.rz + .2); baseRing.position.set(pool.x, .08, pool.z); g.add(baseRing);
    const rimGeo = new T.TorusGeometry(1, .065, 8, 72); rimGeo.rotateX(Math.PI / 2);
    const rim = new T.Mesh(rimGeo, mats.marble); rim.scale.set(pool.rx, 1, pool.rz); rim.position.set(pool.x, .82, pool.z); g.add(rim);
    const rim2 = new T.Mesh(rimGeo, mats.stoneLight); rim2.scale.set(pool.rx + .04, 1, pool.rz + .04); rim2.position.set(pool.x, .52, pool.z); g.add(rim2);
    // 池水（共享动态水纹材质）
    const waterGeo = new T.CircleGeometry(1, 64); waterGeo.rotateX(-Math.PI / 2);
    const pwater = new T.Mesh(waterGeo, state.waterMat); pwater.scale.set(pool.rx - .2, 1, pool.rz - .2); pwater.position.set(pool.x, .65, pool.z); g.add(pwater);
    // 中央叠水台座与贝壳
    box(g, 5.4, 2.25, 2.2, mats.creamLight, 0, 1.125, 8.85);
    box(g, 5.9, .22, 2.65, mats.marble, 0, 2.25, 8.85);
    box(g, 5.1, .28, 2.2, mats.stoneLight, 0, .18, 8.85);
    const shell = new T.Group(); shell.position.set(0, 2.46, 7.95); g.add(shell);
    for (let i = 0; i < 13; i++) {
      const a = lerp(-1.25, 1.25, i / 12);
      const petal = new T.Mesh(new T.SphereGeometry(1, 10, 6), i % 2 ? mats.creamLight : mats.marble);
      petal.scale.set(.3, 1.2 + Math.cos(a) * .15, .22);
      petal.position.set(Math.sin(a) * 1.15, Math.cos(a) * 1.05 + .3, .1 + Math.cos(a) * .2);
      petal.rotation.z = -a; petal.castShadow = true; shell.add(petal);
    }
    sphere(shell, .32, mats.gold, 0, .45, .3, 1, 1, .55, false);
    for (const sx of [-1, 1]) {
      const swirl = new T.Mesh(new T.TorusGeometry(.26, .11, 8, 18, Math.PI * 1.6), mats.gold);
      swirl.position.set(sx * 1.15, .75, .35); swirl.rotation.z = sx * .5; shell.add(swirl);
    }
    // 贝壳散落的水线
    const jetMats = [];
    function addJet(a, b, c, rad, thick) {
      const curve = new T.QuadraticBezierCurve3(a, b, c);
      const jm = mats.waterJet.clone();
      jm.opacity = .48; jm.userData.ph = Math.random() * 6.28; jetMats.push(jm);
      const tube = new T.Mesh(new T.TubeGeometry(curve, 12, thick || .035, 5, false), jm); tube.renderOrder = 4; tube.castShadow = false; parentAddJet(tube);
    }
    function parentAddJet(m) { if (m.parent) m.parent.remove(m); g.add(m); }
    for (let i = 0; i < 7; i++) {
      const lx = lerp(-1.4, 1.4, i / 6);
      const start = v3(lx, 4.2 + Math.cos(lx * .75) * .55, 7.75);
      const end = v3(lx * 2.04, .7, 10.6 + Math.abs(lx) * .3 + (i % 2) * .5);
      const mid = v3((start.x + end.x) / 2, Math.max(start.y, 3.8) + .5, (start.z + end.z) / 2);
      addJet(start, mid, end, .035, .04);
    }
    // 池面水花圈
    for (let i = 0; i < 7; i++) {
      const lx = lerp(-2.8, 2.8, i / 6), ring = new T.Mesh(new T.TorusGeometry(.2, .035, 5, 12), mats.waterJet);
      ring.rotation.x = Math.PI / 2; ring.position.set(lx, .69, 10.7 + Math.abs(lx) * .15); g.add(ring);
    }
    // 十二兽首
    const zodiacNames = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
    const rowZ = [9.15, 10.82, 12.49, 14.16, 15.83, 17.5];
    for (let side = -1; side <= 1; side += 2) for (let k = 0; k < 6; k++) {
      const idx = (side === 1 ? k : 6 + k), px = side * 8.75, pz = rowZ[k];
      box(g, 1.35, .22, 1.35, mats.stoneLight, px, .11, pz);
      box(g, .88, .88, .88, mats.cream, px, .65, pz);
      box(g, 1.16, .18, 1.16, mats.marble, px, 1.15, pz);
      box(g, 1.02, .08, 1.02, mats.gold, px, 1.27, pz);
      const dirx = -px, dirz = pool.z - pz, ry = Math.atan2(dirx, dirz);
      const hd = new T.Group(); hd.position.set(px, 1.3, pz); hd.rotation.y = ry; g.add(hd);
      createZodiacHead(hd, idx, mats);
      // 从兽首口中喷向池心的水弧
      const fx = Math.sin(ry), fz = Math.cos(ry);
      const start = v3(px + fx * .55, 2.31, pz + fz * .55);
      const end = v3(lerp(px, pool.x, .64), .7, lerp(pz, pool.z, .45));
      const mid = v3(lerp(start.x, end.x, .38), 2.85 + (k % 2) * .18, lerp(start.z, end.z, .38));
      addJet(start, mid, end, .035, .034);
      const ring = new T.Mesh(new T.TorusGeometry(.2, .03, 5, 12), mats.waterJet);
      ring.rotation.x = Math.PI / 2; ring.position.set(end.x, .69, end.z); g.add(ring);
      // 世界碰撞：兽首基座
      const wp = state.localToWorld2(g, px, pz);
      state.addCircle(wp.x, wp.z, .78);
    }
    state.jetMats = (state.jetMats || []).concat(jetMats);
    // 场地植物与外圈栏杆
    makeRail(g, -14.3, 22.2, -8.8, 22.2, .05, mats.marble, { height: .85, gap: 1.25 });
    makeRail(g, 8.8, 22.2, 14.3, 22.2, .05, mats.marble, { height: .85, gap: 1.25 });
    // 顶花坛盆景式柏树
    for (const sx of [-1, 1]) {
      cyl(g, .85, 1.1, .65, mats.stoneLight, sx * 13.4, 2.55, 6.65, 12);
      cyl(g, .13, .18, 2.5, mats.woodDark, sx * 13.4, 4.1, 6.65, 7);
      for (let k = 0; k < 3; k++) {
        const c = new T.Mesh(new T.ConeGeometry(1.25 - k * .25, 1.55, 9), new T.MeshStandardMaterial({ color: 0x355c49, roughness: .95 }));
        c.position.set(sx * 13.4, 4.55 + k * .78, 6.65); c.castShadow = true; g.add(c);
      }
      const wp = state.localToWorld2(g, sx * 13.4, 6.2); state.addCircle(wp.x, wp.z, 1.05);
    }
    // 建筑与水池碰撞
    const bWin = state.localToWorld2(g, 0, 3.2);
    state.addBox(bWin.x, bWin.z, 31.6, 18.0, g.rotation.y);
    const pWin = state.localToWorld2(g, pool.x, pool.z);
    state.addCircle(pWin.x, pWin.z, 6.0);
    return g;
  }

  function createCenser(state, x, z) {
    const mats = state.mats, g = new T.Group(); g.position.set(x, 0, z); state.scene.add(g);
    cyl(g, .86, .98, .26, mats.stoneLight, 0, .13, 0, 12);
    cyl(g, .66, .78, .2, mats.marble, 0, .36, 0, 12);
    // 三足铜鼎
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2 + .4;
      const leg = new T.Mesh(new T.CylinderGeometry(.085, .11, .62, 7), mats.bronze);
      leg.position.set(Math.sin(a) * .38, .77, Math.cos(a) * .38); leg.rotation.z = Math.sin(a) * .12; leg.rotation.x = -Math.cos(a) * .12; leg.castShadow = true; g.add(leg);
    }
    const body = new T.Mesh(new T.SphereGeometry(1, 16, 10), mats.bronze); body.scale.set(.7, .48, .7); body.position.y = 1.24; body.castShadow = true; g.add(body);
    cyl(g, .62, .55, .12, mats.bronzeLight, 0, 1.68, 0, 16);
    cyl(g, .48, .58, .07, mats.bronzeLight, 0, 1.79, 0, 16);
    for (const sx of [-1, 1]) {
      const handle = new T.Mesh(new T.TorusGeometry(.26, .06, 6, 16, Math.PI), mats.bronze);
      handle.position.set(sx * .68, 1.55, 0); handle.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2; handle.castShadow = true; g.add(handle);
    }
    for (const sz of [-1, 1]) {
      const boss = new T.Mesh(new T.TorusGeometry(.18, .045, 6, 16), mats.bronzeLight);
      boss.position.set(0, 1.26, sz * .68); g.add(boss);
    }
    state.addCircle(x, z, .95);
    return g;
  }

  function createSouthCourt(state) {
    const mats = state.mats;
    createHall(state, {
      x: 0, z: 89.2, w: 30, d: 7.2, h: 5.25, base: .86, bays: 9, doubleEave: true,
      roofLowH: 1.65, upperH: 2.1, roofTopH: 2.25, roof: mats.roofGold, wall: mats.redWall,
      column: mats.redBright, name: '正大光明', plaqueW: 4.9, lanterns: true, rails: true
    });
    for (const sx of [-1, 1]) {
      createHall(state, {
        x: sx * 22.2, z: 82.2, w: 8.8, d: 4.6, h: 3.45, base: .62, bays: 4,
        roof: mats.roofJade, wall: mats.redWall, name: null, simple: true, steps: 0, lanterns: true, doors: false
      });
    }
    createCenser(state, -8.8, 78.2); createCenser(state, 8.8, 78.2);
    for (const sx of [-1, 1]) {
      addLanternPost(state, sx * 4.65, 64.8, mats, 0);
      addLanternPost(state, sx * 4.65, 55.8, mats, 0);
      addLanternPost(state, sx * 4.65, 47.2, mats, 0);
    }
  }

  function createJiuzhou(state) {
    const mats = state.mats;
    createHall(state, {
      x: 0, z: 5.5, w: 22, d: 8, h: 4.65, base: .82, bays: 7, doubleEave: true,
      roofLowH: 1.5, upperH: 2.22, roofTopH: 2.35, roof: mats.roofJade, wall: mats.redWall,
      name: '九州清晏', plaqueW: 4.5, lanterns: true
    });
    createHall(state, {
      x: 0, z: -4.3, w: 14.4, d: 4.7, h: 3.55, base: .65, bays: 5, simple: true, steps: 0,
      roof: mats.roofDeep, wall: mats.redWall, doors: false, lanterns: false, rails: false
    });
    // 前后殿之间的过厅
    box(state.scene, 4.2, .16, 1.8, mats.marble, 0, .14, .95);
    for (const sx of [-1, 1]) addLanternPost(state, sx * 5.5, 17.3, mats, 0);
    // 湖心岛上的叠石
    createRockery(state, -15.3, 3.0, .75, 0.4);
    createRockery(state, 15.2, -2.8, .72, 1.6);
  }

  function createShangxia(state) {
    const mats = state.mats;
    createHall(state, {
      x: 0, z: -57.3, w: 18.5, d: 7.2, h: 4.05, base: .88, bays: 5, doubleEave: true,
      roofLowH: 1.42, upperH: 2.25, roofTopH: 2.25, roof: mats.roofJade, wall: mats.redWall,
      name: '上下天光', plaqueW: 4.15, lanterns: true
    });
    for (const sx of [-1, 1]) {
      createPavilion(state, {
        x: sx * 16.7, z: -51.8, r: 2.65, sides: 4, h: 3.05, base: .55, rot: Math.PI / 4,
        roof: mats.roofJade, roofH: 2.15, lanterns: true
      });
      createGallery(state, [[sx * 9.6, -56.8], [sx * 13.1, -53.5]], { w: 2.25, h: 2.55, roof: mats.roofJade, roofH: 1.05 });
    }
    for (const sx of [-1, 1]) addLanternPost(state, sx * 4.55, -39.9, mats, 0);
    for (const sx of [-1, 1]) addLanternPost(state, sx * 11.2, -43.3, mats, 0);
  }

  function createWanfang(state) {
    const mats = state.mats;
    const common = {
      h: 2.25, base: .4, wall: mats.cream, roof: mats.roofGray, column: mats.redBright,
      simple: true, steps: 0, doors: false, rails: false, lanterns: false, bays: 3, register: true
    };
    // 中心殿
    createHall(state, Object.assign({}, common, {
      x: -65, z: 2.0, w: 4.5, d: 4.5, h: 2.65, doubleEave: true, roofLowH: .95,
      upperH: 1.22, roofTopH: 1.32, name: '万方安和', plaqueW: 2.75, lanterns: true, roof: mats.roofDeep
    }));
    const wings = [
      { x: -60.9, z: 2.0, w: 4.4, d: 2.9, rot: 0 },
      { x: -60.0, z: 4.8, w: 4.2, d: 2.8, rot: Math.PI / 2 },
      { x: -65.0, z: 5.85, w: 4.2, d: 2.9, rot: Math.PI / 2 },
      { x: -67.2, z: 7.35, w: 4.2, d: 2.8, rot: 0 },
      { x: -69.1, z: 2.0, w: 4.4, d: 2.9, rot: 0 },
      { x: -70.0, z: -.85, w: 4.2, d: 2.8, rot: Math.PI / 2 },
      { x: -65.0, z: -1.85, w: 4.2, d: 2.9, rot: Math.PI / 2 },
      { x: -62.9, z: -3.35, w: 4.2, d: 2.8, rot: 0 }
    ];
    for (const w of wings) createHall(state, Object.assign({}, common, { x: w.x, z: w.z, w: w.w, d: w.d, rot: w.rot }));
    // 栈道尽头平台与殿基之间的短木桥
    box(state.scene, 3.0, .12, 1.75, mats.woodDeck, -60, .275, 8.8);
    for (const sx of [-1.55, 1.55]) {
      box(state.scene, .13, .86, .13, mats.woodDark, -60 + sx, .7, 8.15);
      box(state.scene, .13, .86, .13, mats.woodDark, -60 + sx, .7, 9.5);
      rod(state.scene, v3(-60 + sx, 1.13, 8.15), v3(-60 + sx, 1.13, 9.5), .07, mats.woodRed, 6);
    }
  }

  function createQuyuan(state) {
    const mats = state.mats;
    createPavilion(state, {
      x: -41.5, z: -31.5, r: 2.85, sides: 6, h: 3.15, base: .5, rot: 0,
      roof: mats.roofJade, roofH: 2.1, name: '曲院风荷', plaqueW: 2.75, lanterns: true
    });
    // 荷亭前的两方小石灯
    addLanternPost(state, -44.4, -27.2, mats, 0);
    addLanternPost(state, -40.3, -26.4, mats, 0);
  }

  function createXinghua(state) {
    const mats = state.mats;
    createHall(state, {
      x: 58, z: 57.6, w: 11.2, d: 5.0, h: 3.15, base: .45, bays: 4,
      wall: mats.cream, column: mats.woodRed, roof: mats.roofGray, trim: mats.woodDark,
      roofH: 2.15, name: '杏花春馆', plaqueW: 3.35, lanterns: true
    });
    // 茅檐酒肆
    createPavilion(state, {
      x: 68.5, z: 68.3, r: 2.05, sides: 4, h: 2.65, base: .34, rot: Math.PI / 4,
      column: mats.woodRed, roof: mats.thatch, trim: mats.woodDark, roofH: 1.75, lanterns: true
    });
    // 杏花村酒旗
    const fx = 66.6, fz = 70.0, h = 4.3;
    cyl(state.scene, .065, .085, h, mats.woodDark, fx, h / 2, fz, 7);
    box(state.scene, 1.45, .075, .075, mats.woodDark, fx + .68, h - .15, fz);
    const flagTex = canvasTexture(128, 192, (c, w, hh) => {
      const gr = c.createLinearGradient(0, 0, w, hh); gr.addColorStop(0, '#d9b06a'); gr.addColorStop(1, '#b4803d');
      c.fillStyle = gr; c.fillRect(0, 0, w, hh);
      c.strokeStyle = '#7a3b2c'; c.lineWidth = 8; c.strokeRect(7, 7, w - 14, hh - 14);
      c.fillStyle = '#713124'; c.textAlign = 'center'; c.font = '700 66px "STKaiti","KaiTi","SimSun",serif';
      c.fillText('酒', w / 2, 86); c.font = '700 46px "STKaiti","KaiTi","SimSun",serif'; c.fillText('杏花', w / 2, 148);
    });
    const flag = new T.Mesh(new T.PlaneGeometry(1.25, 1.9), new T.MeshStandardMaterial({ map: flagTex, side: T.DoubleSide, roughness: .85 }));
    flag.position.set(fx + 2.0, h - 1.16, fz); flag.rotation.y = -.15; flag.castShadow = true; state.scene.add(flag);
    state.addCircle(fx, fz, .28);
    // 菜畦竹篱
    const x0 = 42.75, x1 = 50.35, z0 = 54.15, z1 = 58.05;
    const fmat = mats.woodDark;
    function fenceLine(a, b) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 1.05));
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t);
        const post = new T.Mesh(new T.CylinderGeometry(.055, .07, 1.0, 6), fmat);
        post.position.set(x, .5, z); post.castShadow = true; state.scene.add(post);
      }
      for (const yy of [.34, .75]) rod(state.scene, v3(a[0], yy, a[1]), v3(b[0], yy, b[1]), .035, mats.wood, 5);
    }
    fenceLine([x0, z0], [x0, z1]); fenceLine([x1, z0], [x1, z1]); fenceLine([x0, z1], [46.4, z1]); fenceLine([47.0, z1], [x1, z1]); fenceLine([x0, z0], [x1, z0]);
    state.addBox((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0);
    // 茅屋旁的柴垛与酒坛
    for (let i = 0; i < 6; i++) {
      const a = i * .55;
      cyl(state.scene, .23, .27, .55, mats.wood, 67.3 + Math.cos(a) * .42, .275, 66.6 + Math.sin(a) * .36, 9);
    }
    for (let i = 0; i < 3; i++) {
      const jar = new T.Mesh(new T.SphereGeometry(1, 10, 8), mats.bronzeLight);
      jar.scale.set(.26, .36, .26); jar.position.set(65.7 + i * .5, .36, 69.0 + (i % 2) * .22); jar.castShadow = true; state.scene.add(jar);
      cyl(state.scene, .13, .17, .11, mats.redDark, jar.position.x, jar.position.y + .34, jar.position.z, 9);
    }
    state.addCircle(67.0, 66.6, 1.05);
    // 花圃边的石凳
    for (const zz of [63.3, 66.3]) {
      box(state.scene, 2.1, .16, .55, mats.marble, 74.0, .48, zz);
      box(state.scene, .36, .48, .48, mats.stone, 73.3, .24, zz); box(state.scene, .36, .48, .48, mats.stone, 74.7, .24, zz);
    }
  }

  function createRockery(state, x, z, scale, seed) {
    const mats = state.mats, rnd = rng(seed || 1), g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(scale || 1); state.scene.add(g);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const geo = new T.DodecahedronGeometry(1, 1);
      const m = new T.Mesh(geo, i % 2 ? mats.rock : mats.rockDark);
      const a = rnd() * 6.28, d = i === 0 ? 0 : .55 + rnd() * .65;
      m.position.set(Math.cos(a) * d, .45 + rnd() * (i === 0 ? 1.4 : .65), Math.sin(a) * d);
      m.scale.set(.55 + rnd() * .55, (.65 + rnd() * .8) * (i === 0 ? 1.35 : 1), .5 + rnd() * .5);
      m.rotation.set(rnd() * .6, rnd() * 6.28, rnd() * .45); m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
    for (let i = 0; i < 7; i++) {
      const grass = new T.Mesh(new T.ConeGeometry(.1, .8 + rnd() * .5, 4), mats.lotus);
      grass.position.set((rnd() - .5) * 2.2, .45, (rnd() - .5) * 2.2); grass.rotation.z = (rnd() - .5) * .6; g.add(grass);
    }
    state.addCircle(x, z, 1.55 * (scale || 1));
    return g;
  }

  function createBoats(state) {
    const mats = state.mats;
    const shape = new T.Shape();
    shape.moveTo(-2.15, 0); shape.quadraticCurveTo(-1.2, .72, 0, .78); shape.quadraticCurveTo(1.25, .7, 2.3, 0);
    shape.quadraticCurveTo(1.25, -.68, 0, -.72); shape.quadraticCurveTo(-1.2, -.68, -2.15, 0);
    const hullGeo = new T.ExtrudeGeometry(shape, { depth: .48, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 2, curveSegments: 8 });
    hullGeo.rotateX(-Math.PI / 2);
    for (const b of [{ x: 21, z: -12, rot: .55, ph: 0 }, { x: -27, z: 17, rot: 2.2, ph: 2.1 }]) {
      const g = new T.Group(); g.position.set(b.x, .08, b.z); g.rotation.y = b.rot; state.scene.add(g);
      g.userData.noMerge = true;
      const hull = new T.Mesh(hullGeo, mats.woodDark); hull.position.y = .35; hull.castShadow = true; g.add(hull);
      const inner = new T.Mesh(hullGeo, mats.wood); inner.scale.set(.86, .3, .78); inner.position.y = .47; g.add(inner);
      // 乌篷
      const canopyGeo = new T.CylinderGeometry(.68, .68, 1.65, 14, 1, true, 0, Math.PI);
      canopyGeo.rotateZ(Math.PI / 2); canopyGeo.rotateY(Math.PI / 2);
      const canopy = new T.Mesh(canopyGeo, mats.thatch); canopy.position.set(-.25, .88, 0); canopy.scale.set(1, 1, .92); canopy.castShadow = true; g.add(canopy);
      // 船尾长橹
      rod(g, v3(-1.55, .95, .25), v3(-3.0, .25, .75), .05, mats.wood, 6);
      // 船头小灯笼
      cyl(g, .025, .025, .65, mats.woodDark, 1.55, 1.02, 0, 5, false, false);
      addLantern(g, 1.85, 1.13, 0, mats, .45, false);
      state.floats.push({ obj: g, baseY: .08, phase: b.ph });
    }
  }

  function populate(state) {
    bind();
    const mats = state.mats;
    // 建筑
    createSouthCourt(state);
    createJiuzhou(state);
    createShangxia(state);
    createWanfang(state);
    createQuyuan(state);
    createWestPalace(state);
    createXinghua(state);

    // 桥与木栈道
    const deckLinks = {
      'wanfang-deck': [-56, 12], 'lotus-deck': [-57, -40]
    };
    for (const wk of L.WALKS) {
      if (wk.pts) {
        for (let i = 0; i < wk.pts.length - 1; i++) {
          if (wk.kind === 'stone') createStoneBridge(state, wk.pts[i], wk.pts[i + 1], wk.half * 2, wk.arch);
          else createWoodWalk(state, wk.pts[i], wk.pts[i + 1], wk.half);
        }
      }
      if (wk.circle) {
        const link = deckLinks[wk.id] || [wk.circle.cx, wk.circle.cz - 1];
        wk.openAngle = Math.atan2(link[0] - wk.circle.cx, link[1] - wk.circle.cz);
        createDeck(state, wk.circle, wk.circle.r, mats, wk.openAngle);
      }
    }
    // 石拱桥周围点景灯
    for (const sx of [-1, 1]) {
      addLanternPost(state, sx * 4.55, 38.8, mats, 0);
      addLanternPost(state, sx * 4.55, -38.6, mats, 0);
    }
    // 沿湖灯柱
    addLanternPost(state, -46.2, 21.0, mats, 0);
    addLanternPost(state, -48.9, 28.0, mats, 0);
    addLanternPost(state, -43.0, -24.2, mats, 0);
    addLanternPost(state, 53.0, 30.0, mats, 0);
    addLanternPost(state, 49.4, 16.0, mats, 0);

    createBoats(state);
    createRockery(state, -44.2, -36.8, .85, 7.1);
    createRockery(state, -42.2, 39.2, 1.05, 4.4);
    createRockery(state, -50.0, 9.0, .8, 9.2);
    createVegetation(state);
    state.addDistantTrees = addDistantTrees;
  }

  /* ============ 花木：垂柳、古松、红枫、杏花、荷塘与蝴蝶 ============ */
  function createVegetation(state) {
    const mats = state.mats, sc = state.scene;
    const rnd = rng(20240927);
    const trees = [];
    const canopyMats = { leaf: new T.MeshStandardMaterial({ color: 0xffffff, roughness: .93 }), trunk: new T.MeshStandardMaterial({ color: 0xffffff, roughness: .96 }) };
    const trunkGeo = new T.CylinderGeometry(.62, 1, 1, 7);
    const sphereGeo = new T.SphereGeometry(1, 10, 8);
    const coneGeo = new T.ConeGeometry(1, 1, 9);

    function distSegSq(x, z, ax, az, bx, bz) {
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      let t = ((x - ax) * dx + (z - az) * dz) / l2; t = Math.max(0, Math.min(1, t));
      const px = ax + dx * t, pz = az + dz * t; return (x - px) * (x - px) + (z - pz) * (z - pz);
    }
    function insideBox(b, x, z, pad) {
      const dx = x - b.x, dz = z - b.z, c = Math.cos(b.rot), s = Math.sin(b.rot);
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      return Math.abs(lx) < b.hw + pad && Math.abs(lz) < b.hd + pad;
    }
    function nearPathOrWalk(x, z, margin) {
      for (const p of L.PATHS) for (let i = 0; i < p.pts.length - 1; i++) {
        if (distSegSq(x, z, p.pts[i][0], p.pts[i][1], p.pts[i + 1][0], p.pts[i + 1][1]) < Math.pow(p.w / 2 + margin, 2)) return true;
      }
      for (const w of L.WALKS) {
        if (w.pts) for (let i = 0; i < w.pts.length - 1; i++) {
          if (distSegSq(x, z, w.pts[i][0], w.pts[i][1], w.pts[i + 1][0], w.pts[i + 1][1]) < Math.pow(w.half + margin, 2)) return true;
        }
        if (w.circle && Math.hypot(x - w.circle.cx, z - w.circle.cz) < w.circle.r + margin) return true;
      }
      return false;
    }
    function isWater(x, z, grow) { for (const l of L.LAKES) if (L.waterContains(l, x, z, grow)) return true; return false; }
    function insideAnyBuilding(x, z, pad) {
      for (const b of state.colliders.boxes) if (insideBox(b, x, z, pad)) return true;
      for (const c of state.colliders.circles) if (Math.hypot(x - c.x, z - c.z) < c.r + pad) return true;
      return false;
    }
    function canPlant(x, z, margin, opts) {
      opts = opts || {};
      if (Math.abs(x) > 92.5 || Math.abs(z) > 91.5) return false;
      if (isWater(x, z, opts.waterGrow === undefined ? .9 + margin : opts.waterGrow)) return false;
      if (nearPathOrWalk(x, z, margin + .55)) return false;
      if (insideAnyBuilding(x, z, margin + .45)) return false;
      // 广场与庭院
      for (const pl of L.PLAZAS) {
        if (pl.type === 'rect') {
          if (Math.abs(x - pl.x) < pl.w / 2 + margin && Math.abs(z - pl.z) < pl.d / 2 + margin) return false;
        } else {
          const dx = (x - pl.x) / (pl.rx + margin), dz = (z - pl.z) / (pl.rz + margin);
          const inside = dx * dx + dz * dz < 1;
          if (opts.allowBlossom) {
            const ddx = (x - 58) / (9.6 + margin), ddz = (z - 63) / (6.2 + margin);
            if (ddx * ddx + ddz * ddz < 1) return false;
          } else if (inside) return false;
        }
      }
      for (const poi of L.POIS) {
        const v = poi.view;
        if (Math.hypot(x - v.x, z - v.z) < 5.0) return false;
        const cx = v.x + Math.sin(v.yaw) * Math.cos(v.pitch) * v.dist;
        const cz = v.z + Math.cos(v.yaw) * Math.cos(v.pitch) * v.dist;
        const r = distSegSq(x, z, v.x, v.z, cx, cz);
        if (r < 4.6 * 4.6) return false;
      }
      return true;
    }
    function addTree(kind, x, z, s, rot, extra) {
      const t = Object.assign({ kind, x, z, s: s || 1, rot: rot === undefined ? rnd() * 6.28 : rot, seed: rnd() }, extra || {});
      trees.push(t);
      // 只登记将在可行走区域撞到的树干
      state.addCircle(x, z, .55 + .12 * t.s);
      return t;
    }
    function tryCluster(kind, count, cx, cz, rx, rz, sMin, sMax, opts) {
      let made = 0;
      for (let k = 0; k < count * 14 && made < count; k++) {
        const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd());
        const x = cx + Math.cos(a) * rx * rr, z = cz + Math.sin(a) * rz * rr;
        if (!canPlant(x, z, 1.15, opts)) continue;
        addTree(kind, x, z, lerp(sMin, sMax, rnd())); made++;
      }
      return made;
    }
    // 湖心岛上的两株杏花
    addTree('blossom', -9.7, 14.0, .84, .4);
    addTree('blossom', 9.7, 14.0, .86, 2.1);

    // 垂柳：沿四片水面散布
    const lakeWillow = [
      { lake: L.LAKES[0], want: 25, out: 4.0 }, { lake: L.LAKES[1], want: 6, out: 2.8 },
      { lake: L.LAKES[2], want: 7, out: 2.8 }, { lake: L.LAKES[3], want: 5, out: 2.8 }
    ];
    for (const lw of lakeWillow) {
      let made = 0;
      for (let k = 0; k < lw.want * 12 && made < lw.want; k++) {
        const a = rnd() * Math.PI * 2;
        const rx = lw.lake.rx + lw.out + rnd() * 2.4, rz = lw.lake.rz + lw.out + rnd() * 2.1;
        const x = lw.lake.cx + Math.cos(a) * rx, z = lw.lake.cz + Math.sin(a) * rz;
        if (!canPlant(x, z, .7, { waterGrow: .55 })) continue;
        addTree('willow', x, z, .88 + rnd() * .35); made++;
      }
    }
    // 杏花林：杏花春馆四周
    tryCluster('blossom', 46, 58, 63.7, 23, 17, .8, 1.25, { allowBlossom: true });
    tryCluster('blossom', 6, 46, 42, 9, 7, .75, 1.05, {});
    // 古松：北侧与西北边界
    tryCluster('pine', 13, -24, -82, 28, 10, .8, 1.25, {});
    tryCluster('pine', 12, 30, -83, 34, 10, .8, 1.25, {});
    tryCluster('pine', 8, -67, -62, 15, 5, .8, 1.2, {});
    tryCluster('pine', 6, -87, -17, 5, 9, .75, 1.1, {});
    // 红枫：西岸与东侧林缘
    tryCluster('maple', 10, -79, 33, 11, 14, .8, 1.2, {});
    tryCluster('maple', 8, -76, -18, 11, 6, .8, 1.15, {});
    tryCluster('maple', 8, 78, 38, 10, 11, .8, 1.15, {});
    tryCluster('maple', 5, 36, 38, 12, 7, .75, 1.1, {});
    // 杂树成林：填充远近层次的阔叶树
    let broad = 0;
    for (let k = 0; k < 900 && broad < 88; k++) {
      const x = (rnd() * 2 - 1) * 91, z = (rnd() * 2 - 1) * 90;
      if (!canPlant(x, z, 1.35, {})) continue;
      addTree('broadleaf', x, z, .8 + rnd() * .55); broad++;
    }

    // ===== 实例化树干与树冠 =====
    const height = { broadleaf: 3.5, maple: 3.2, blossom: 2.55, pine: 4.25, willow: 3.25 };
    const allTrunks = new T.InstancedMesh(trunkGeo, canopyMats.trunk, trees.length);
    allTrunks.castShadow = true; allTrunks.receiveShadow = false; sc.add(allTrunks);
    const trunkColor = new T.Color(), dummy = new T.Object3D();
    state.fadeGroups = state.fadeGroups || [];
    function addFade(mesh, centers, inner, radius) {
      const n = mesh.count; if (!n) return;
      const cx = new Float32Array(n), cz = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const c = centers[i];
        cx[i] = Array.isArray(c) ? c[0] : c.x; cz[i] = Array.isArray(c) ? c[1] : c.z;
      }
      state.fadeGroups.push({ mesh, base: mesh.instanceMatrix.array.slice(), cx, cz, count: n, inner, radius, last: new Float32Array(n).fill(-1) });
    }
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i], h = height[t.kind] * t.s;
      dummy.position.set(t.x, h / 2, t.z); dummy.rotation.set(0, t.rot, 0); dummy.scale.set(.34 * t.s, h, .34 * t.s); dummy.updateMatrix();
      allTrunks.setMatrixAt(i, dummy.matrix);
      const shade = .21 + ((i * 37) % 11) * .011;
      trunkColor.setRGB(shade * 1.07, shade * .82, shade * .64); allTrunks.setColorAt(i, trunkColor);
    }
    allTrunks.instanceMatrix.needsUpdate = true; if (allTrunks.instanceColor) allTrunks.instanceColor.needsUpdate = true;
    addFade(allTrunks, trees, 5.2, 11.2);

    const leafPals = {
      broadleaf: { h: [.25, .33], s: [.36, .54], l: [.22, .35] },
      maple: { h: [.02, .09], s: [.58, .8], l: [.34, .46] },
      blossom: { h: [.955, 1.0], s: [.42, .62], l: [.68, .82] },
      pine: { h: [.40, .45], s: [.32, .45], l: [.17, .27] },
      willow: { h: [.19, .245], s: [.36, .5], l: [.31, .45] }
    };
    const canopyOffsets = {
      broadleaf: [[0, 3.75, 0, 1.55], [-1.12, 3.25, .32, 1.02], [1.16, 3.32, -.28, 1.08], [.25, 4.85, .12, .92], [-.22, 3.08, -.78, .92], [.55, 3.08, .8, .86], [-.78, 4.32, -.38, .86]],
      maple: [[0, 3.35, 0, 1.42], [-.95, 3.02, .3, 1.02], [.98, 3.1, -.25, 1.06], [.05, 4.38, .05, .9], [-.25, 3.6, -.6, .8]],
      blossom: [[0, 2.95, 0, 1.3], [-.8, 2.67, .25, .94], [.84, 2.8, -.2, 1.0], [.06, 3.82, .02, .82], [-.4, 3.25, .5, .72], [.42, 3.15, -.52, .7]],
      pine: [], willow: [[0, 3.8, 0, 1.45], [-.68, 3.45, .22, .95], [.7, 3.5, -.2, .98]]
    };
    function leafColor(kind, lf) {
      const pal = leafPals[kind], col = new T.Color();
      col.setHSL(lerp(pal.h[0], pal.h[1], rnd()), lerp(pal.s[0], pal.s[1], rnd()), lerp(pal.l[0], pal.l[1], lf), T.SRGBColorSpace);
      return col;
    }
    for (const kind of ['broadleaf', 'maple', 'blossom', 'willow']) {
      const list = trees.filter(t => t.kind === kind); if (!list.length) continue;
      const offs = canopyOffsets[kind];
      const inst = new T.InstancedMesh(sphereGeo, canopyMats.leaf, list.length * offs.length);
      inst.castShadow = true; inst.receiveShadow = false; sc.add(inst);
      let idx = 0; const centers = [];
      for (const t of list) for (let o = 0; o < offs.length; o++) {
        const of = offs[o], wobble = .9 + rnd() * .22;
        dummy.position.set(t.x + of[0] * t.s, of[1] * t.s, t.z + of[2] * t.s);
        dummy.rotation.set(rnd() * .3, t.rot + o * .8, rnd() * .24);
        dummy.scale.set(of[3] * t.s * wobble, of[3] * t.s * (.86 + rnd() * .17), of[3] * t.s * wobble);
        dummy.updateMatrix(); inst.setMatrixAt(idx, dummy.matrix); centers.push([t.x, t.z]);
        inst.setColorAt(idx, leafColor(kind, rnd())); idx++;
      }
      inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      addFade(inst, centers, 5.2, 11.2);
    }
    // 古松三层宝塔状树冠
    const pines = trees.filter(t => t.kind === 'pine');
    if (pines.length) {
      const layers = [[3.25, 2.25, 2.85], [4.78, 1.72, 2.65], [6.25, 1.13, 2.22]];
      const inst = new T.InstancedMesh(coneGeo, canopyMats.leaf, pines.length * layers.length);
      inst.castShadow = true; sc.add(inst);
      let idx = 0; const centers = [];
      for (const t of pines) for (const ly of layers) {
        dummy.position.set(t.x, ly[0] * t.s, t.z); dummy.rotation.set(0, t.rot, 0);
        dummy.scale.set(ly[1] * t.s, ly[2] * t.s, ly[1] * t.s); dummy.updateMatrix(); inst.setMatrixAt(idx, dummy.matrix);
        inst.setColorAt(idx, leafColor('pine', rnd())); centers.push([t.x, t.z]); idx++;
      }
      inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      addFade(inst, centers, 5.6, 12.0);
    }
    // 垂柳丝绦
    const willows = trees.filter(t => t.kind === 'willow');
    if (willows.length) {
      const vineGeo = new T.ConeGeometry(.15, 1, 5); vineGeo.rotateX(Math.PI); // 尖梢垂下
      const nv = 15, inst = new T.InstancedMesh(vineGeo, canopyMats.leaf, willows.length * nv);
      inst.castShadow = true; sc.add(inst);
      let idx = 0; const centers = [];
      for (const t of willows) {
        for (let j = 0; j < nv; j++) {
          const a = j / nv * Math.PI * 2 + t.seed * 5.1, rr = (1.0 + rnd() * .75) * t.s, len = (2.15 + rnd() * 1.55) * t.s;
          const yTop = 3.95 * t.s + rnd() * .25, x = t.x + Math.sin(a) * rr, z = t.z + Math.cos(a) * rr;
          dummy.position.set(x, yTop - len / 2, z); dummy.rotation.set(0, a + rnd(), (rnd() - .5) * .12);
          dummy.scale.set(t.s * (1.0 + rnd() * .3), len, t.s * (1.0 + rnd() * .3)); dummy.updateMatrix();
          inst.setMatrixAt(idx, dummy.matrix); inst.setColorAt(idx, leafColor('willow', rnd())); centers.push([t.x, t.z]); idx++;
        }
      }
      inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      addFade(inst, centers, 5.2, 11.2);
    }

    // ===== 荷塘：莲叶、荷花、芦苇与蝴蝶 =====
    const leafGeo = new T.CircleGeometry(1, 12); leafGeo.rotateX(-Math.PI / 2);
    const leafMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .72, side: T.DoubleSide });
    const leafPlacements = [];
    function addLeaves(lake, count, inner, avoidCenter) {
      let made = 0;
      for (let k = 0; k < count * 7 && made < count; k++) {
        const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * .92;
        const x = lake.cx + Math.cos(a) * lake.rx * rr, z = lake.cz + Math.sin(a) * lake.rz * rr;
        if (rr < (inner || .1)) continue;
        if (avoidCenter) {
          let blocked = false;
          for (const w of L.WALKS) {
            if (w.pts) for (let i = 0; i < w.pts.length - 1; i++) if (distSegSq(x, z, w.pts[i][0], w.pts[i][1], w.pts[i + 1][0], w.pts[i + 1][1]) < 2.45) blocked = true;
            if (w.circle && Math.hypot(x - w.circle.cx, z - w.circle.cz) < w.circle.r + .8) blocked = true;
          }
          if (blocked) continue;
        }
        leafPlacements.push({ x, z, size: .48 + rnd() * .62, ry: rnd() * 6.28, lake });
        made++;
      }
    }
    addLeaves(L.LAKES[2], 105, .02, true);
    addLeaves(L.LAKES[3], 42, .02, true);
    addLeaves(L.LAKES[0], 52, .78, true);
    const leafInst = new T.InstancedMesh(leafGeo, leafMat, leafPlacements.length); sc.add(leafInst);
    const lc = new T.Color();
    for (let i = 0; i < leafPlacements.length; i++) {
      const p = leafPlacements[i];
      dummy.position.set(p.x, .105 + (i % 7) * .002, p.z); dummy.rotation.set(0, p.ry, 0);
      dummy.scale.set(p.size, 1, p.size * (.82 + (i % 5) * .06)); dummy.updateMatrix(); leafInst.setMatrixAt(i, dummy.matrix);
      lc.setHSL(.25 + rnd() * .1, .34 + rnd() * .2, .25 + rnd() * .13, T.SRGBColorSpace); leafInst.setColorAt(i, lc);
    }
    leafInst.instanceMatrix.needsUpdate = true; if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;

    const flowerGeomPink = new T.MeshStandardMaterial({ color: 0xf3a6b8, roughness: .64, side: T.DoubleSide, emissive: 0x6c2230, emissiveIntensity: .08 });
    const flowerGeomWhite = new T.MeshStandardMaterial({ color: 0xffe8e6, roughness: .62, side: T.DoubleSide, emissive: 0x6c4d42, emissiveIntensity: .06 });
    const stemMat = new T.MeshStandardMaterial({ color: 0x54885c, roughness: .86 });
    const petalGeo = new T.ConeGeometry(.125, .48, 5), coreGeo = new T.SphereGeometry(.105, 8, 6);
    function createLotusFlower(x, z, mat, sca) {
      const g = new T.Group(); g.position.set(x, .13, z); g.scale.setScalar(sca || 1); sc.add(g);
      cyl(g, .03, .045, .68, stemMat, 0, .34, 0, 6, false, false);
      for (let layer = 0; layer < 2; layer++) {
        const n = layer === 0 ? 9 : 6, tilt = layer === 0 ? .72 : 1.15, len = layer === 0 ? .95 : .72;
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2 + layer * .35;
          const dir = v3(Math.sin(a) * tilt, 1, Math.cos(a) * tilt).normalize();
          const petal = new T.Mesh(petalGeo, mat);
          petal.position.set(dir.x * .25 * len, .67 + dir.y * .25 * len, dir.z * .25 * len);
          petal.quaternion.setFromUnitVectors(v3(0, 1, 0), dir); petal.scale.set(1, len, 1); petal.castShadow = false; g.add(petal);
        }
      }
      const core = new T.Mesh(coreGeo, mats.lanternTassel); core.position.y = .76; core.scale.set(1, .8, 1); g.add(core);
      return g;
    }
    const lotusFlowerPts = [];
    for (const lake of [L.LAKES[2], L.LAKES[3], L.LAKES[0]]) {
      const want = lake.id === 'lotus' ? 15 : (lake.id === 'east' ? 5 : 4);
      let made = 0;
      for (let k = 0; k < want * 12 && made < want; k++) {
        const a = rnd() * 6.28, rr = lake.id === 'mirror' ? .78 + rnd() * .16 : .18 + Math.sqrt(rnd()) * .66;
        const x = lake.cx + Math.cos(a) * lake.rx * rr, z = lake.cz + Math.sin(a) * lake.rz * rr;
        let blocked = false;
        for (const w of L.WALKS) {
          if (w.pts) for (let i = 0; i < w.pts.length - 1; i++) if (distSegSq(x, z, w.pts[i][0], w.pts[i][1], w.pts[i + 1][0], w.pts[i + 1][1]) < 4.2) blocked = true;
          if (w.circle && Math.hypot(x - w.circle.cx, z - w.circle.cz) < w.circle.r + 1.2) blocked = true;
        }
        if (lake.id === 'mirror' && Math.abs(x) < 4.5) blocked = true;
        if (blocked) continue;
        createLotusFlower(x, z, rnd() > .34 ? flowerGeomPink : flowerGeomWhite, .72 + rnd() * .42); made++;
      }
    }
    // 芦苇：荷池与东湾岸边
    const reedGeo = new T.ConeGeometry(.06, 1, 4), reedMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .9 });
    const reedInst = new T.InstancedMesh(reedGeo, reedMat, 170); sc.add(reedInst);
    let ri = 0;
    for (const lake of [L.LAKES[2], L.LAKES[3], L.LAKES[0]]) {
      const want = lake.id === 'lotus' ? 70 : (lake.id === 'east' ? 50 : 50);
      let made = 0;
      for (let k = 0; k < want * 4 && made < want; k++) {
        const a = rnd() * 6.28, rr = .96 + rnd() * .055;
        const x = lake.cx + Math.cos(a) * lake.rx * rr, z = lake.cz + Math.sin(a) * lake.rz * rr;
        if (nearPathOrWalk(x, z, -.75)) continue;
        if (lake.id === 'mirror' && Math.abs(x) < 4.0) continue;
        const hh = .8 + rnd() * 1.1;
        dummy.position.set(x, .08 + hh / 2, z); dummy.rotation.set((rnd() - .5) * .2, rnd() * 6.28, (rnd() - .5) * .2);
        dummy.scale.set(.8 + rnd() * .6, hh, .8 + rnd() * .6); dummy.updateMatrix(); reedInst.setMatrixAt(ri, dummy.matrix);
        lc.setHSL(.15 + rnd() * .1, .32 + rnd() * .16, .27 + rnd() * .12, T.SRGBColorSpace); reedInst.setColorAt(ri, lc); ri++; made++;
      }
    }
    reedInst.count = ri; reedInst.instanceMatrix.needsUpdate = true; if (reedInst.instanceColor) reedInst.instanceColor.needsUpdate = true;

    // 野花点点：以实例化小圆锥铺在草地上
    const flGeo = new T.ConeGeometry(.105, .28, 5), flMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .84 });
    const flCount = 520, flInst = new T.InstancedMesh(flGeo, flMat, flCount); sc.add(flInst);
    let fi = 0, tries = 0;
    while (fi < flCount && tries < 9000) {
      tries++;
      const x = (rnd() * 2 - 1) * 90, z = (rnd() * 2 - 1) * 89;
      if (isWater(x, z, .25)) continue;
      if (nearPathOrWalk(x, z, .55)) continue;
      if (insideAnyBuilding(x, z, .5)) continue;
      if (!canPlant(x, z, .35, { allowBlossom: true })) continue;
      const s = .65 + rnd() * .9;
      dummy.position.set(x + (rnd() - .5), .1, z + (rnd() - .5)); dummy.rotation.set(0, rnd() * 6.28, (rnd() - .5) * .35);
      dummy.scale.set(s, s, s); dummy.updateMatrix(); flInst.setMatrixAt(fi, dummy.matrix);
      const pal = ['#fff0d3', '#f3b7cb', '#f0ce76', '#dfb3e4', '#fff8e8'][Math.floor(rnd() * 5)];
      lc.set(pal); flInst.setColorAt(fi, lc); fi++;
    }
    flInst.count = fi; flInst.instanceMatrix.needsUpdate = true; if (flInst.instanceColor) flInst.instanceColor.needsUpdate = true;

    // 蝴蝶：花林与荷塘上翩跹
    const wingGeo = new T.CircleGeometry(.15, 8); wingGeo.rotateX(-Math.PI / 2); wingGeo.translate(.14, 0, 0);
    const bfCols = ['#ffe4a3', '#ffd0dd', '#f8f2dc', '#f7c98d', '#e8c9f2'];
    const bfHomes = [];
    for (let i = 0; i < 9; i++) bfHomes.push({ cx: 58 + (rnd() - .5) * 24, cz: 65 + (rnd() - .5) * 16, rx: 3 + rnd() * 4, rz: 2 + rnd() * 3, y: 1.1 + rnd() * 1.3 });
    for (let i = 0; i < 5; i++) bfHomes.push({ cx: -61 + (rnd() - .5) * 20, cz: -41 + (rnd() - .5) * 10, rx: 2.5 + rnd() * 3, rz: 2 + rnd() * 2.4, y: .85 + rnd() * 1.0 });
    for (const home of bfHomes) {
      const g = new T.Group(); g.position.set(home.cx, home.y, home.cz); sc.add(g);
      g.userData.noMerge = true;
      const mat = new T.MeshBasicMaterial({ color: bfCols[Math.floor(rnd() * bfCols.length)], side: T.DoubleSide, transparent: true, opacity: .92, toneMapped: false });
      const body = new T.Mesh(new T.CylinderGeometry(.025, .03, .3, 6), mats.woodDark); body.rotation.x = Math.PI / 2; g.add(body);
      const wl = new T.Group(), wr = new T.Group(); wl.position.x = .02; wr.position.x = -.02; wr.scale.x = -1; g.add(wl); g.add(wr);
      const ml = new T.Mesh(wingGeo, mat), mr = new T.Mesh(wingGeo, mat); wl.add(ml); wr.add(mr);
      state.butterflies.push({ group: g, wl, wr, cx: home.cx, cz: home.cz, rx: home.rx, rz: home.rz, y: home.y, speed: .32 + rnd() * .35, ph: rnd() * 6.28 });
    }

    // 飘落的杏花瓣
    const petalPals = [
      new T.MeshBasicMaterial({ color: 0xffd6df, side: T.DoubleSide, transparent: true, opacity: .92 }),
      new T.MeshBasicMaterial({ color: 0xffe9ec, side: T.DoubleSide, transparent: true, opacity: .9 }),
      new T.MeshBasicMaterial({ color: 0xf5b2c1, side: T.DoubleSide, transparent: true, opacity: .85 })
    ];
    const pGeo = new T.PlaneGeometry(.15, .09);
    for (let i = 0; i < 74; i++) {
      const m = new T.Mesh(pGeo, petalPals[i % 3]); sc.add(m);
      m.userData.noMerge = true;
      const x = 36 + rnd() * 45, z = 43 + rnd() * 41, y = .5 + rnd() * 8.5;
      m.position.set(x, y, z); m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
      state.petals.push({ mesh: m, x0: x, z0: z, ph: rnd() * 6.28, wind: .1 + rnd() * .35, speed: .26 + rnd() * .55, spin: .5 + rnd() * 1.2 });
    }
  }

  function addDistantTrees(state) {
    bind();
    const sc = state.scene, rnd = rng(99031);
    const N = 120;
    const trunkMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    const leafMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    const trunkGeo = new T.CylinderGeometry(.6, 1, 1, 5);
    const leafGeo = new T.SphereGeometry(1, 8, 6);
    const trunks = new T.InstancedMesh(trunkGeo, trunkMat, N), leaves = new T.InstancedMesh(leafGeo, leafMat, N * 2);
    sc.add(trunks); sc.add(leaves);
    const dummy = new T.Object3D(), col = new T.Color(); let k = 0;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2 + (rnd() - .5) * .11, radius = 138 + rnd() * 28;
      const x = Math.cos(a) * radius, z = Math.sin(a) * radius, sca = .8 + rnd() * .65, h = (4.2 + rnd() * 2.2) * sca;
      dummy.position.set(x, h / 2, z); dummy.rotation.set(0, rnd() * 6.28, 0); dummy.scale.set(.5 * sca, h, .5 * sca); dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
      col.setRGB(.18, .15, .11).multiplyScalar(.8 + rnd() * .5); trunks.setColorAt(i, col);
      for (let c = 0; c < 2; c++) {
        const rr = (3.3 + rnd() * 1.6) * sca;
        dummy.position.set(x + (c === 0 ? (rnd() - .5) : (rnd() - .5) * 2.4) * sca, h + (c === 0 ? .6 : 2.1 * sca), z + (rnd() - .5) * 1.8 * sca);
        dummy.rotation.set(0, rnd() * 6.28, 0); dummy.scale.set(rr, rr * (.78 + rnd() * .2), rr * (.85 + rnd() * .2)); dummy.updateMatrix(); leaves.setMatrixAt(k, dummy.matrix);
        col.setHSL(.27 + rnd() * .07, .28 + rnd() * .14, .25 + rnd() * .12, T.SRGBColorSpace); leaves.setColorAt(k, col); k++;
      }
    }
    trunks.instanceMatrix.needsUpdate = true; if (trunks.instanceColor) trunks.instanceColor.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true; if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  }

  YMY.Architecture = { populate: populate, addDistantTrees: addDistantTrees };
})();
