/* 圆明园 · 九州漫游 — 场景布局与景点数据（艺术化示意，非考古实测） */
(function () {
  'use strict';
  const YMY = (window.YMY = window.YMY || {});

  const HALF = 96;
  const START = { x: 0, z: 71.5, rot: Math.PI };
  const LAKES = [
    { id: 'mirror', name: '镜湖', cx: 0, cz: 0, rx: 48, rz: 35 },
    { id: 'west', name: '安和湾', cx: -65, cz: 4, rx: 18, rz: 13.5 },
    { id: 'lotus', name: '荷风池', cx: -64, cz: -43, rx: 18, rz: 11 },
    { id: 'east', name: '东湾', cx: 67, cz: 13, rx: 16, rz: 11 }
  ];
  const ISLANDS = [
    { cx: 0, cz: 5, rx: 18, rz: 15, walkRx: 17.2, walkRz: 14.3 }
  ];

  /* 可行走的桥与水上栈道。line: 线性桥面；poly: 折线栈道。 */
  const WALKS = [
    { id: 'south-bridge', kind: 'stone', arch: 0.75, half: 2.05, pts: [[0, 36.9], [0, 20.2]] },
    { id: 'north-bridge', kind: 'stone', arch: 0.58, half: 2.05, pts: [[0, -10.1], [0, -36.9]] },
    { id: 'wanfang-boardwalk', kind: 'wood', arch: 0.0, half: 1.45, pts: [[-45.2, 18], [-51, 14], [-56, 12], [-60, 12]] },
    { id: 'wanfang-deck', kind: 'wood', arch: 0.0, circle: { cx: -60, cz: 12, r: 2.75 } },
    { id: 'lotus-boardwalk', kind: 'wood', arch: 0.0, half: 1.45, pts: [[-45.6, -28.2], [-48.2, -31.0], [-52, -35], [-57, -40], [-63, -42]] },
    { id: 'lotus-deck', kind: 'wood', arch: 0.0, circle: { cx: -63, cz: -42, r: 2.75 } }
  ];

  /* 道路中心线。主干道宽，园路窄。 */
  const PATHS = [
    { kind: 'axis', w: 6.2, pts: [[0, 88], [0, 37.5]] },
    { kind: 'axis', w: 6.6, pts: [[0, -37], [0, -44.5]] },
    { kind: 'garden', w: 4.2, pts: [[-20, 68], [-31, 60], [-42, 48], [-50, 35], [-51, 26], [-45.2, 18.5]] },
    { kind: 'garden', w: 3.5, pts: [[-45.2, 18.5], [-54, 23.5], [-68, 25], [-80, 22], [-86, 12], [-86, -4], [-81, -19], [-71, -27], [-58, -29], [-48, -28], [-44, -27], [-45, -24]] },
    { kind: 'garden', w: 3.3, pts: [[-45, -24], [-40.5, -23.5], [-36.3, -28.5], [-35.0, -35.5], [-28, -41], [-23, -44.5]] },
    { kind: 'garden', w: 3.6, pts: [[20, 68], [33, 61], [46, 51], [52, 41], [51, 28], [50, 22], [47.5, 15], [46.5, 6], [47.5, 0], [50, -10], [51.5, -8]] },
    { kind: 'garden', w: 3.3, pts: [[46, 51], [48, 59], [53, 66], [58, 69]] },
    { kind: 'garden', w: 3.1, pts: [[58, 69], [65, 63], [66, 58]] },
    { kind: 'garden', w: 3.3, pts: [[44, -22], [40, -31], [30, -40], [23, -44.5]] },
    { kind: 'garden', w: 3.0, pts: [[-40.5, -23.5], [-42.1, -25.4], [-45.6, -28.2]] }
  ];

  const PLAZAS = [
    { id: 'south-court', type: 'rect', x: 0, z: 77, w: 52, d: 20 },
    { id: 'north-terrace', type: 'rect', x: 0, z: -54.5, w: 52, d: 23 },
    { id: 'blossom-court', type: 'ellipse', x: 58, z: 63, rx: 16, rz: 10 },
    { id: 'western-terrace', type: 'rect', x: 61.5, z: -17, w: 34, d: 24 }
  ];

  /* 寻访印记。view 为“前往”后的落点与朝向，stamp 为自动打卡点。 */
  const POIS = [
    {
      id: 'zhengda', no: '壹', name: '正大光明', en: 'THE FRONT COURT', cat: '宫廷正殿',
      color: '#bd5a46', stamp: { x: 0, z: 74.5, r: 10.5 },
      view: { x: 0, z: 71.8, rot: Math.PI, yaw: 0, pitch: 0.2, dist: 12.5 },
      poem: '洞达心田，正大光明。',
      body: '正大光明殿为圆明园宫廷区正殿，是举行朝会与庆典之所。殿前开阔的庭院，向北经镜湖与湖心九州清晏相接。本景以重檐、朱柱与白石台基，重绘“天子临朝”的端凝气象。',
      tip: '面向北方，沿中轴前行，白石长桥会把你引向湖心的九州清晏。'
    },
    {
      id: 'jiuzhou', no: '贰', name: '九州清晏', en: 'ISLE OF TRANQUILITY', cat: '湖心寝宫',
      color: '#b05842', stamp: { x: 0, z: 16, r: 10.5 },
      view: { x: 0, z: 16.2, rot: Math.PI, yaw: 0, pitch: 0.21, dist: 24.5 },
      poem: '九州共此一湖月，清晏长留万国春。',
      body: '“九州清晏”取“河清海晏、天下太平”之意，是圆明园盛期最重要的帝后寝宫区之一。数字场景将它安放在镜湖中央：前殿临水，后殿环翠，两侧以廊庑与林木相拥，一桥南通宫廷，一桥北接上下天光。',
      tip: '绕到主殿两侧，会发现临水小径与两株花树；桥的另一端是上下天光。'
    },
    {
      id: 'shangxia', no: '叁', name: '上下天光', en: 'HALL BETWEEN SKY & WATER', cat: '临湖楼阁',
      color: '#587c73', stamp: { x: 0, z: -42, r: 10.5 },
      view: { x: 0, z: -41.5, rot: Math.PI, yaw: 0, pitch: 0.22, dist: 22.0 },
      poem: '上下天光，一碧万顷。',
      body: '景名出自范仲淹《岳阳楼记》“上下天光，一碧万顷”。盛期此处为两层临水楼阁，前有平台探入湖中，左右各有亭榭。登临送目，湖光天色相接，是圆明园借景水天的代表作。',
      tip: '从湖北侧的平台俯瞰，楼阁、石桥与远山会在同一幅画面里。'
    },
    {
      id: 'wanfang', no: '肆', name: '万方安和', en: 'THE WONDROUS VILLA', cat: '水院奇构',
      color: '#627c70', stamp: { x: -50, z: 16, r: 11.5 },
      view: { x: -46.2, z: 19.6, rot: -2.25, yaw: 0.89, pitch: 0.25, dist: 15.5 },
      poem: '万方同此安和境，一水环流卍字春。',
      body: '万方安和是圆明园中形制最奇特的建筑群之一：殿宇平面呈“卍”字形，共三十三间，临水而筑，冬暖夏凉。数字场景以曲桥引路，将九座小殿组合成旋转相衔的“卍”字，寓意天下太平、万方安和。',
      tip: '沿木栈道走到尽头的水上平台，近距离看九座殿宇如何在水中相接。'
    },
    {
      id: 'quyuan', no: '伍', name: '曲院风荷', en: 'LOTUS BREEZE', cat: '荷塘清赏',
      color: '#7d9364', stamp: { x: -45, z: -28.5, r: 11.2 },
      view: { x: -42.1, z: -25.4, rot: -2.2, yaw: 0.94, pitch: 0.23, dist: 14.5 },
      poem: '接天莲叶无穷碧，映日荷花别样红。',
      body: '“曲院风荷”原是西湖十景之一，圆明园仿其意境叠石理水、植荷筑亭。此处以六角荷亭、九曲木桥与满池莲叶入画：夏日凭栏，风过荷香，水面层层涟漪把亭影揉碎。',
      tip: '走上曲折的木栈道，到湖心平台闻荷风，回望亭檐与柳丝。'
    },
    {
      id: 'haiyan', no: '陆', name: '海晏堂', en: 'THE ZODIAC FOUNTAIN', cat: '西洋楼水法',
      color: '#b18d56', stamp: { x: 51, z: -17, r: 11.5 },
      view: { x: 49.1, z: -17, rot: Math.PI / 2, yaw: -Math.PI / 2, pitch: 0.16, dist: 21.5 },
      poem: '十二时辰循水转，河清海晏颂升平。',
      body: '海晏堂建于乾隆二十四年（1759 年），是圆明园西洋楼景区中规模最大的建筑。阶前大型喷水池两侧原设十二尊人身兽首铜像，以水报时：每至一时辰，相应兽首便喷水。本景以巴洛克式立面、贝壳形水法与十二生肖铜像，重现“河清海晏”的奇观。',
      tip: '绕过喷水池，从侧面看十二兽首喷出的水弧与石阶倒影。'
    },
    {
      id: 'xinghua', no: '柒', name: '杏花春馆', en: 'ALMOND BLOSSOM COTTAGE', cat: '山村野趣',
      color: '#b87982', stamp: { x: 58, z: 68.5, r: 10.5 },
      view: { x: 58, z: 69.2, rot: Math.PI, yaw: 0, pitch: 0.22, dist: 16.5 },
      poem: '借问酒家何处有，牧童遥指杏花村。',
      body: '杏花春馆取意杜牧《清明》诗中的“杏花村”。盛期此处仿乡村田舍，矮屋疏篱、菜圃杏林相映；后经增建，成为九州景区西北部的高点。数字场景以茅亭、竹篱、菜畦与漫山粉杏，留一方质朴的田园春色。',
      tip: '在花树下慢慢走一圈，留意花瓣、菜畦和檐下的小灯笼。'
    }
  ];

  /* 光照时段 */
  const PHASES = [
    {
      id: 'morning', name: '晨光', top: '#4f91bf', horizon: '#f7dfc3', lower: '#bccbc0',
      sunDir: [-0.34, 0.62, 0.48], sunColor: '#ffe1aa', cloud: '#fff0dc',
      fog: '#d4dfd6', fogDensity: 0.00125, dirInt: 2.9, hemiSky: '#d4e9f7', hemiGround: '#697653', hemiInt: 1.08,
      exposure: 1.06, waterDeep: '#0e5864', waterShallow: '#55a6a0', waterSky: '#cfe9e8', lantern: 1.3
    },
    {
      id: 'day', name: '韶光', top: '#3c80b6', horizon: '#d9edf1', lower: '#b8cec8',
      sunDir: [-0.22, 0.88, 0.35], sunColor: '#fff4d7', cloud: '#ffffff',
      fog: '#d3e4e0', fogDensity: 0.001, dirInt: 2.75, hemiSky: '#e3f2ff', hemiGround: '#78855c', hemiInt: 1.25,
      exposure: 1.02, waterDeep: '#0d6470', waterShallow: '#57b4ae', waterSky: '#d4eef0', lantern: 0.7
    },
    {
      id: 'dusk', name: '夕照', top: '#36445f', horizon: '#eca679', lower: '#a99d92',
      sunDir: [-0.78, 0.3, 0.25], sunColor: '#ffae6c', cloud: '#ffd2bb',
      fog: '#cda78f', fogDensity: 0.00145, dirInt: 2.55, hemiSky: '#c6c5e0', hemiGround: '#665f4c', hemiInt: .98,
      exposure: 1.08, waterDeep: '#153a4d', waterShallow: '#a68879', waterSky: '#f6c3a3', lantern: 3.0
    }
  ];

  function waterContains(lake, x, z, grow) {
    const g = grow || 0;
    const dx = (x - lake.cx) / (lake.rx + g);
    const dz = (z - lake.cz) / (lake.rz + g);
    return dx * dx + dz * dz < 1;
  }

  YMY.LAYOUT = { HALF, START, LAKES, ISLANDS, WALKS, PATHS, PLAZAS, POIS, PHASES, waterContains };
})();
