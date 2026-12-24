/* 圆明园 · 九州漫游 — 可操控的园林小主顾（原创程序化角色） */
(function () {
  'use strict';
  const T = THREE, YMY = window.YMY;

  function createFanTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    x.clearRect(0, 0, 256, 256);
    x.save(); x.beginPath(); x.arc(128, 128, 119, 0, 7); x.clip();
    const g = x.createRadialGradient(105, 95, 10, 128, 128, 136);
    g.addColorStop(0, '#fff7df'); g.addColorStop(.7, '#f1e0bd'); g.addColorStop(1, '#d7bf93');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    // 折枝杏花
    x.strokeStyle = '#6d4a36'; x.lineWidth = 7; x.lineCap = 'round';
    x.beginPath(); x.moveTo(49, 176); x.bezierCurveTo(92, 148, 123, 134, 169, 94); x.stroke();
    x.lineWidth = 5; x.beginPath(); x.moveTo(110, 139); x.quadraticCurveTo(135, 145, 163, 127); x.stroke();
    const px = [132, 88, 109, 153, 170, 119, 143, 184, 89], py = [111, 143, 155, 149, 94, 185, 130, 74, 92], pr = [22, 19, 18, 18, 24, 17, 17, 20, 17];
    px.forEach((p, i) => {
      const yy = py[i], r = pr[i];
      x.fillStyle = i % 3 === 0 ? '#f4b0be' : '#ffd7de';
      for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + i; x.beginPath(); x.ellipse(p + Math.cos(a) * r * .45, yy + Math.sin(a) * r * .45, r * .52, r * .35, a, 0, 7); x.fill(); }
      x.fillStyle = '#d8974d'; x.beginPath(); x.arc(p, yy, r * .18, 0, 7); x.fill();
    });
    x.fillStyle = '#44695e'; x.globalAlpha = .85;
    for (const l of [[153, 110, -.6], [162, 140, .5], [90, 170, .8], [133, 168, -.4]]) { x.beginPath(); x.ellipse(l[0], l[1], 20, 6, l[2], 0, 7); x.fill(); }
    x.globalAlpha = 1;
    x.fillStyle = 'rgba(67,50,36,.78)'; x.font = '700 26px "STKaiti","KaiTi","SimSun",serif'; x.textAlign = 'center'; x.fillText('清风', 207, 203);
    x.restore();
    x.strokeStyle = '#8c5c36'; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 119, 0, 7); x.stroke();
    x.strokeStyle = '#c89b55'; x.lineWidth = 2; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke();
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; return tex;
  }

  function createCharacter(scene) {
    const root = new T.Group(); root.position.set(0, 0, 0); scene.add(root);
    const model = new T.Group(); root.add(model);

    const mats = {
      skin: new T.MeshStandardMaterial({ color: 0xf2cfb0, roughness: .78 }),
      skinShade: new T.MeshStandardMaterial({ color: 0xd9ab8c, roughness: .8 }),
      hair: new T.MeshStandardMaterial({ color: 0x211e1e, roughness: .68 }),
      robe: new T.MeshStandardMaterial({ color: 0x2f7776, roughness: .8 }),
      robeLight: new T.MeshStandardMaterial({ color: 0x4a9390, roughness: .8 }),
      robeDark: new T.MeshStandardMaterial({ color: 0x1d5155, roughness: .84 }),
      pants: new T.MeshStandardMaterial({ color: 0xe4d8bd, roughness: .94 }),
      collar: new T.MeshStandardMaterial({ color: 0xf5ecd8, roughness: .9 }),
      sash: new T.MeshStandardMaterial({ color: 0xb34736, roughness: .8 }),
      gold: new T.MeshStandardMaterial({ color: 0xd0aa59, roughness: .35, metalness: .6 }),
      boot: new T.MeshStandardMaterial({ color: 0x243735, roughness: .85 }),
      sole: new T.MeshStandardMaterial({ color: 0xd9ccb0, roughness: .95 }),
      eye: new T.MeshStandardMaterial({ color: 0x161414, roughness: .4 }),
      blush: new T.MeshBasicMaterial({ color: 0xe9938c, transparent: true, opacity: .4, depthWrite: false }),
      mouth: new T.MeshBasicMaterial({ color: 0xa34c4b }),
      jade: new T.MeshStandardMaterial({ color: 0x66b8a1, roughness: .3, metalness: .1, emissive: 0x163a34, emissiveIntensity: .32 })
    };
    const msh = (geo, mat, parent, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = false; (parent || model).add(m); return m; };
    const bootGeo = new T.BoxGeometry(.22, .18, .36), legGeo = new T.CylinderGeometry(.125, .135, .44, 10);
    const soleGeo = new T.BoxGeometry(.235, .065, .38), cuffGeo = new T.CylinderGeometry(.105, .115, .075, 10);

    // 腿与云头靴
    function makeLeg(sx) {
      const g = new T.Group(); g.position.set(sx * .16, .8, 0); model.add(g);
      msh(legGeo, mats.pants, g, 0, -.23, 0);
      msh(bootGeo, mats.boot, g, 0, -.5, .07);
      msh(soleGeo, mats.sole, g, 0, -.61, .08);
      msh(new T.BoxGeometry(.235, .075, .06), mats.sash, g, 0, -.45, .235);
      const toe = msh(new T.SphereGeometry(.1, 8, 6), mats.boot, g, 0, -.51, .24); toe.scale.set(1, .6, 1.15);
      return g;
    }
    const legL = makeLeg(-1), legR = makeLeg(1);

    // 长衫下摆
    const skirt = msh(new T.CylinderGeometry(.275, .43, .56, 18, 1, false), mats.robe, model, 0, .69, 0);
    skirt.scale.z = .8;
    const skirtDark = msh(new T.CylinderGeometry(.435, .445, .065, 18, 1, true), mats.robeDark, model, 0, .43, 0);
    skirtDark.scale.z = .8;
    // 下摆开衩与镶边
    for (const sx of [-.09, .09]) {
      const trim = msh(new T.BoxGeometry(.045, .49, .035), mats.collar, model, sx, .66, .325);
      trim.rotation.x = .12; trim.rotation.z = -sx * .6;
    }
    // 衣襟交领
    const la = msh(new T.BoxGeometry(.075, .43, .04), mats.collar, model, -.085, 1.12, .212); la.rotation.z = .52; la.rotation.x = -.08;
    const lb = msh(new T.BoxGeometry(.075, .43, .04), mats.collar, model, .085, 1.12, .222); lb.rotation.z = -.52; lb.rotation.x = -.08;
    const lapelEdge = msh(new T.BoxGeometry(.27, .05, .045), mats.sash, model, 0, .94, .232); lapelEdge.rotation.z = -.05;

    // 上身
    const torso = new T.Group(); torso.position.y = 1.04; model.add(torso);
    const chest = msh(new T.CylinderGeometry(.245, .305, .56, 16), mats.robe, torso, 0, 0, 0); chest.scale.z = .79;
    const chestBand = msh(new T.CylinderGeometry(.258, .283, .12, 16), mats.robeLight, torso, 0, .15, 0); chestBand.scale.z = .80;
    const collarRing = msh(new T.CylinderGeometry(.16, .18, .085, 16), mats.collar, torso, 0, .285, .005); collarRing.scale.z = .86;
    // 腰间革带、玉扣与流苏
    const belt = msh(new T.CylinderGeometry(.306, .315, .1, 18), mats.sash, model, 0, .83, 0); belt.scale.z = .8;
    const belt2 = msh(new T.CylinderGeometry(.315, .318, .035, 18), mats.gold, model, 0, .842, 0); belt2.scale.z = .8;
    const buckle = msh(new T.CylinderGeometry(.085, .085, .05, 14), mats.gold, model, 0, .83, .255); buckle.rotation.x = Math.PI / 2;
    msh(new T.SphereGeometry(.042, 10, 8), mats.jade, model, 0, .83, .285).scale.z = .5;
    // 胸口团纹
    const emblem = msh(new T.TorusGeometry(.07, .014, 6, 18), mats.gold, torso, 0, .07, .238); emblem.rotation.x = .08;
    msh(new T.SphereGeometry(.026, 8, 6), mats.jade, torso, 0, .07, .247).scale.z = .5;
    // 腰间后侧玉佩
    const pend = new T.Group(); pend.position.set(.18, .78, -.24); model.add(pend);
    msh(new T.TorusGeometry(.055, .018, 7, 18), mats.jade, pend, 0, 0, 0);
    msh(new T.CylinderGeometry(.011, .015, .27, 6), mats.sash, pend, 0, -.18, 0);
    msh(new T.SphereGeometry(.024, 8, 6), mats.gold, pend, 0, -.065, 0);

    // 双臂
    function makeArm(sx, isFan) {
      const shoulder = new T.Group(); shoulder.position.set(sx * .285, 1.2, 0); model.add(shoulder);
      const cap = msh(new T.SphereGeometry(.135, 12, 8), mats.robeLight, shoulder, 0, -.02, 0); cap.scale.set(1, .95, .96);
      const upper = msh(new T.CylinderGeometry(.1, .115, .4, 10), mats.robe, shoulder, 0, -.22, 0);
      const fore = new T.Group(); fore.position.y = -.39; shoulder.add(fore);
      msh(new T.CylinderGeometry(.105, .085, .35, 10), mats.robeDark, fore, 0, -.16, 0);
      const cuff = msh(cuffGeo, mats.collar, fore, 0, -.31, 0);
      const hand = msh(new T.SphereGeometry(.085, 10, 8), mats.skin, fore, 0, -.41, .015); hand.scale.set(.9, 1.05, .8);
      return { shoulder, fore, hand, isFan };
    }
    const armL = makeArm(-1, false), armR = makeArm(1, true);
    // 左手团扇：折枝杏花与“清风”题字
    const fan = new T.Group(); fan.position.set(0, -.43, .06); armR.fore.add(fan);
    const silk = new T.Mesh(new T.CircleGeometry(.255, 32), new T.MeshStandardMaterial({ map: createFanTexture(), transparent: true, side: T.DoubleSide, roughness: .82, alphaTest: .15 }));
    silk.position.set(0, -.2, .06); silk.castShadow = true; fan.add(silk);
    const handle = msh(new T.CylinderGeometry(.02, .024, .37, 7), mats.woodRed, fan, 0, .015, .02);
    msh(new T.SphereGeometry(.03, 8, 6), mats.gold, fan, 0, .2, .02);
    const fanTassel = msh(new T.ConeGeometry(.028, .22, 6), mats.sash, fan, 0, .32, .02); fanTassel.rotation.z = Math.PI; // 穗子朝下挂在扇柄端
    fanTassel.position.y = .31;
    fan.rotation.x = -.18; fan.rotation.z = .2;

    // 头与发髻
    const head = new T.Group(); head.position.y = 1.47; model.add(head);
    msh(new T.CylinderGeometry(.085, .105, .16, 10), mats.skinShade, head, 0, -.02, .005);
    const face = msh(new T.SphereGeometry(.222, 20, 16), mats.skin, head, 0, .15, 0); face.scale.set(.98, 1.04, .93);
    // 后发与发髻
    const hairBack = msh(new T.SphereGeometry(.235, 18, 14), mats.hair, head, 0, .18, -.045); hairBack.scale.set(1.02, 1.0, .93);
    // 发际线：齐刘海三束 + 鬓发
    for (const b of [[-.125, .29, .14, .105], [0, .32, .155, .118], [.125, .29, .14, .105]]) {
      const m = msh(new T.SphereGeometry(1, 12, 8), mats.hair, head, b[0], b[1], b[2]); m.scale.set(b[3], b[3] * .72, .075);
    }
    for (const sx of [-1, 1]) {
      const m = msh(new T.SphereGeometry(1, 8, 7), mats.hair, head, sx * .2, .13, .075); m.scale.set(.045, .16, .055);
    }
    // 双丫髻
    const bunL = msh(new T.SphereGeometry(.095, 12, 9), mats.hair, head, -.13, .43, -.03); bunL.scale.y = 1.08;
    const bunR = msh(new T.SphereGeometry(.095, 12, 9), mats.hair, head, .13, .43, -.03); bunR.scale.y = 1.08;
    const topKnot = msh(new T.SphereGeometry(.098, 12, 9), mats.hair, head, 0, .49, -.04); topKnot.scale.y = 1.12;
    for (const sx of [-1, 1]) {
      const tie = msh(new T.TorusGeometry(.078, .025, 7, 16), mats.sash, head, sx * .065, .395, -.03); tie.rotation.x = Math.PI / 2; tie.scale.y = .86;
    }
    // 金钗
    const pin = msh(new T.CylinderGeometry(.012, .012, .44, 6), mats.gold, head, 0, .46, -.06); pin.rotation.z = Math.PI / 2 - .18; pin.castShadow = false;
    const pinTip = msh(new T.SphereGeometry(.035, 8, 6), mats.gold, head, -.21, .49, -.06); pinTip.castShadow = false;
    // 额饰
    const band = msh(new T.TorusGeometry(.202, .013, 6, 24, Math.PI * 1.1), mats.gold, head, 0, .225, .035); band.rotation.set(Math.PI / 2 + .14, 0, -.15); band.castShadow = false;
    const gem = msh(new T.SphereGeometry(.032, 8, 6), mats.sash, head, 0, .33, .18); gem.scale.z = .48; gem.castShadow = false;
    // 面容
    for (const sx of [-1, 1]) {
      const eye = msh(new T.SphereGeometry(.028, 9, 7), mats.eye, head, sx * .078, .155, .196); eye.scale.set(.9, 1.25, .45); eye.castShadow = false;
      const glint = msh(new T.SphereGeometry(.008, 6, 5), new T.MeshBasicMaterial({ color: 0xffffff }), head, sx * .071, .167, .208); glint.castShadow = false;
      const brow = msh(new T.BoxGeometry(.078, .012, .016), mats.hair, head, sx * .079, .225, .193); brow.rotation.z = sx * .12; brow.rotation.y = sx * -.2; brow.castShadow = false;
      const blush = new T.Mesh(new T.CircleGeometry(.044, 12), mats.blush); blush.position.set(sx * .128, .085, .169); blush.rotation.y = sx * .35; head.add(blush);
    }
    const nose = msh(new T.SphereGeometry(.021, 7, 6), mats.skinShade, head, 0, .108, .213); nose.scale.z = .56; nose.castShadow = false;
    const mouth = msh(new T.SphereGeometry(1, 8, 6), mats.mouth, head, 0, .052, .2); mouth.scale.set(.037, .014, .012); mouth.castShadow = false;
    // 垂落红丝带
    const ribbonL = new T.Group(), ribbonR = new T.Group();
    ribbonL.position.set(-.085, .26, -.23); ribbonR.position.set(.085, .26, -.23); head.add(ribbonL); head.add(ribbonR);
    for (const rb of [ribbonL, ribbonR]) {
      const p1 = msh(new T.BoxGeometry(.055, .5, .022), mats.sash, rb, 0, -.25, 0); p1.castShadow = false;
      const p2 = msh(new T.BoxGeometry(.045, .28, .018), mats.sash, rb, 0, -.61, .025); p2.castShadow = false;
    }
    // 落地投影
    const blob = new T.Mesh(new T.CircleGeometry(.58, 24), new T.MeshBasicMaterial({ color: 0x10251d, transparent: true, opacity: .23, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = .035; root.add(blob);

    const state = { phase: 0, blink: 0, nextBlink: 2.2, idleYaw: 0 };
    function update(dt, time, speedNorm, grounded, jumping, backwards) {
      speedNorm = Math.max(0, Math.min(1.3, speedNorm || 0));
      const moving = speedNorm > .06;
      if (moving) state.phase += dt * (4.8 + speedNorm * 5.7);
      const ph = state.phase, amp = moving ? Math.min(1, .35 + speedNorm * .7) : 0;
      const stride = Math.sin(ph), stride2 = Math.sin(ph * 2);
      // 腿与臂
      if (grounded) {
        legL.rotation.x = stride * .66 * amp; legR.rotation.x = -stride * .66 * amp;
        legL.rotation.z = .03; legR.rotation.z = -.03;
        armL.shoulder.rotation.x = -stride * .55 * amp; armR.shoulder.rotation.x = stride * .26 * amp + (moving ? 0 : Math.sin(time * 1.4) * .035);
        armL.shoulder.rotation.z = -.1 - amp * .04; armR.shoulder.rotation.z = .14 + amp * .05;
        armR.fore.rotation.x = -.52 - amp * .12; armL.fore.rotation.x = -.14 - amp * .2;
      } else {
        legL.rotation.x = -.35 + Math.sin(time * 9) * .06; legR.rotation.x = .45; legL.rotation.z = .05; legR.rotation.z = -.05;
        armL.shoulder.rotation.x = -.75; armR.shoulder.rotation.x = -.35; armL.shoulder.rotation.z = -.25; armR.shoulder.rotation.z = .3;
      }
      // 身体起伏、轻晃与转向倾斜
      const bob = moving && grounded ? Math.abs(stride2) * .05 * amp : 0;
      model.position.y = -.045 + bob + Math.sin(time * 1.65) * .008 * (1 - amp * .4);
      torso.rotation.z = moving ? stride * .035 * amp : Math.sin(time * .8) * .012;
      torso.rotation.x = moving ? .05 * amp : .01;
      skirt.rotation.z = moving ? stride * .03 * amp : Math.sin(time * .9) * .008;
      skirt.rotation.x = moving ? -.04 * amp : 0;
      // 头与丝带
      const idleLook = moving ? Math.sin(time * .55) * .06 : Math.sin(time * .42) * .2 + Math.sin(time * .97) * .05;
      head.rotation.y += (idleLook - head.rotation.y) * Math.min(1, dt * 2.2);
      head.rotation.z = moving ? -stride * .028 * amp : Math.sin(time * .77) * .03;
      head.rotation.x = moving ? .02 : Math.sin(time * .9) * .018;
      ribbonL.rotation.x = .12 + Math.sin(time * 1.9 + ph * .3) * .13 + amp * .32;
      ribbonL.rotation.z = .08 + Math.sin(time * 1.4 + .4) * .09;
      ribbonR.rotation.x = .16 + Math.sin(time * 1.9 + 1.7 + ph * .3) * .13 + amp * .3;
      ribbonR.rotation.z = -.07 + Math.sin(time * 1.5 + 1.8) * .08;
      pend.rotation.z = Math.sin(time * 1.35) * .08 + (moving ? stride * .12 * amp : 0);
      fan.rotation.z = .2 + Math.sin(time * 1.1) * .07 + (moving ? stride * .07 * amp : 0);
      // 眨眼
      state.nextBlink -= dt;
      if (state.nextBlink <= 0) { state.blink = .13; state.nextBlink = 2.2 + Math.random() * 3.3; }
      if (state.blink > 0) state.blink -= dt; else state.blink = 0;
      // 不逐个保存眼球引用，微调整个头部略可接受；用 facial group 简化
    }
    return { root, model, update, mats };
  }

  YMY.createCharacter = createCharacter;
})();
