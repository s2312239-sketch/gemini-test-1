window.TP = window.TP || {};

(function (TP) {
  TP.WORLD = { width: 2560, height: 1680, margin: 72 };
  TP.START = { x: 430, y: 1260, angle: -0.58 };

  TP.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  TP.lerp = (a, b, t) => a + (b - a) * t;
  TP.dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  TP.angleNorm = (a) => {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  };
  TP.lerpHex = (c1, c2, t) => {
    const a = parseInt(c1.slice(1), 16);
    const b = parseInt(c2.slice(1), 16);
    const r = Math.round(TP.lerp((a >> 16) & 255, (b >> 16) & 255, t));
    const g = Math.round(TP.lerp((a >> 8) & 255, (b >> 8) & 255, t));
    const bl = Math.round(TP.lerp(a & 255, b & 255, t));
    return `rgb(${r},${g},${bl})`;
  };

  TP.PALETTE = {
    slateAbyss: '#10202e',
    slateDeep: '#172a3a',
    slateMid: '#1d3547',
    washi: '#ede4d0',
    washiDim: '#d9cdb4',
    fog: '#8fa7a8',
    vermilion: '#d94b30',
    amber: '#f2a93b',
    amberBright: '#fde29e',
    cedar: '#4e392c',
    cedarDark: '#2a1f1b',
    canopy: '#cbbba0',
    catCream: '#e8d8bc',
    catGinger: '#d78e54'
  };

  // Water & mist palette evolves organically from dusk rain -> lantern night -> dawn gold
  TP.DUSK_PHASES = [
    { water: '#1b3143', waterDeep: '#122230', mist: '#5a7682', rock: '#283d4d', edge: '#8fa7a8' },
    { water: '#182b3d', waterDeep: '#101d2b', mist: '#486271', rock: '#223545', edge: '#7f999d' },
    { water: '#142434', waterDeep: '#0d1925', mist: '#394f60', rock: '#1e2f3d', edge: '#6d8690' },
    { water: '#1f3241', waterDeep: '#152534', mist: '#7b807d', rock: '#293a47', edge: '#c6ba9c' }
  ];

  // Hand-authored granite headlands (world coords) with village house anchor specs
  TP.ISLANDS = [
    { id: 'slipway', x: 300, y: 1380, rx: 195, ry: 120, seed: 11, houses: [{ dx: -60, dy: -36 }, { dx: 18, dy: -52 }, { dx: -16, dy: 8 }] },
    { id: 'tinhau', x: 640, y: 760, rx: 175, ry: 115, seed: 23, houses: [{ dx: -44, dy: -30 }, { dx: 26, dy: -22 }, { dx: -8, dy: 16 }] },
    { id: 'salt', x: 1120, y: 1260, rx: 190, ry: 122, seed: 37, houses: [{ dx: -52, dy: -24 }, { dx: 18, dy: -40 }, { dx: 48, dy: 12 }, { dx: -12, dy: 14 }] },
    { id: 'banyan', x: 1290, y: 460, rx: 215, ry: 128, seed: 49, houses: [{ dx: -72, dy: -16 }, { dx: -10, dy: -32 }, { dx: 54, dy: -12 }, { dx: 22, dy: 24 }] },
    { id: 'arcade', x: 1840, y: 980, rx: 185, ry: 126, seed: 61, houses: [{ dx: -36, dy: -42 }, { dx: 30, dy: -24 }, { dx: -48, dy: 12 }, { dx: 26, dy: 26 }] },
    { id: 'gull', x: 2130, y: 430, rx: 155, ry: 110, seed: 73, houses: [{ dx: -34, dy: 10 }] },
    { id: 'reed', x: 2210, y: 1380, rx: 168, ry: 112, seed: 89, houses: [{ dx: -24, dy: -22 }, { dx: 34, dy: 8 }] }
  ];

  TP.LIGHTHOUSE = { islandId: 'gull', x: 2110, y: 396 };

  // Seven named harbour residents & heartfelt unspoken letters
  TP.PIERS = [
    {
      id: 'fook', islandId: 'slipway', name: 'Ah-Fook', pier: 'Slipway Four',
      x: 472, y: 1298, dockAngle: -0.42, portrait: 'assets/portraits/fook.svg',
      role: 'Retired Ferry Mechanic',
      excerpt: '"The east swell turns sharp beside Stone Gull after nine. I wrote every quirk down for whoever takes the wheel."'
    },
    {
      id: 'cheung', islandId: 'tinhau', name: 'Uncle Cheung', pier: 'Tin Hau Pier',
      x: 815, y: 785, dockAngle: 0.12, portrait: 'assets/portraits/cheung.svg',
      role: 'Harbour Clockmaker',
      excerpt: '"Thirty winters is long enough to hold a grudge over one wooden boat. Keep the brass compass—I kept the chime."'
    },
    {
      id: 'meiling', islandId: 'salt', name: 'Mei-Ling', pier: 'Salt Steps',
      x: 1126, y: 1110, dockAngle: -1.52, portrait: 'assets/portraits/meiling.svg',
      role: 'Night Noodle Cook',
      excerpt: '"Turn the flame off the moment the scallion oil goes quiet. That is the whole secret, daughter."'
    },
    {
      id: 'lan', islandId: 'banyan', name: 'Sister Lan', pier: 'Banyan Row',
      x: 1300, y: 616, dockAngle: 1.56, portrait: 'assets/portraits/lan.svg',
      role: 'Indigo Seamstress',
      excerpt: '"Returning the brass thimble you lent me in 1978. It still smells faintly of cedar rain."'
    },
    {
      id: 'tzeyau', islandId: 'arcade', name: 'Tze-Yau', pier: 'Arcade Lane',
      x: 1632, y: 970, dockAngle: 3.12, portrait: 'assets/portraits/tzeyau.svg',
      role: 'Verandah Bookseller',
      excerpt: '"You left a pressed white camellia inside page ninety-two. I kept the shelf dry until you returned."'
    },
    {
      id: 'siuming', islandId: 'gull', name: 'Siu-Ming', pier: 'Stone Gull Rock',
      x: 1966, y: 472, dockAngle: 2.75, portrait: 'assets/portraits/siuming.svg',
      role: 'Keeper’s Grandson',
      excerpt: '"Please give this gull drawing to the girl at West Jetty. She shares bread with the one missing a toe."'
    },
    {
      id: 'ho', islandId: 'reed', name: 'Grandmother Ho', pier: 'Outer Reed',
      x: 2046, y: 1326, dockAngle: -2.65, portrait: 'assets/portraits/ho.svg',
      role: 'Fisherwoman',
      excerpt: '"A folded blank sheet carrying only a warm wax thumbprint and jasmine tea scent: still here."'
    }
  ];

  // Granite shoals clearly telegraphed by animated concentric foam rings
  TP.REEFS = [
    { x: 690, y: 1120, r: 28 }, { x: 895, y: 1005, r: 24 }, { x: 930, y: 545, r: 30 },
    { x: 1470, y: 785, r: 26 }, { x: 1450, y: 1150, r: 29 }, { x: 1670, y: 635, r: 25 },
    { x: 1860, y: 1325, r: 27 }, { x: 1920, y: 725, r: 22 }, { x: 560, y: 510, r: 26 },
    { x: 1640, y: 1465, r: 31 }, { x: 2290, y: 825, r: 28 }, { x: 350, y: 880, r: 25 }
  ];

  // Calligraphic tidal current ribbons (ride with them for quiet momentum & lower oil burn)
  TP.CURRENTS = [
    { x: 520, y: 1060, vx: 42, vy: -38, len: 290, w: 68 },
    { x: 985, y: 770, vx: 58, vy: -26, len: 310, w: 72 },
    { x: 1580, y: 510, vx: 62, vy: 8, len: 330, w: 74 },
    { x: 1430, y: 1295, vx: 56, vy: 12, len: 320, w: 66 },
    { x: 1990, y: 1120, vx: -12, vy: 56, len: 280, w: 64 },
    { x: 880, y: 1340, vx: -54, vy: -10, len: 260, w: 60 },
    { x: 1790, y: 735, vx: 30, vy: 52, len: 250, w: 62 }
  ];

  // Red & ivory channel buoys swaying lightly along harbour lanes
  TP.BUOYS = [
    { x: 565, y: 1210 }, { x: 940, y: 905 }, { x: 1295, y: 885 },
    { x: 1590, y: 690 }, { x: 1850, y: 590 }, { x: 1945, y: 1180 }
  ];

  // Marsh reed clusters around Outer Reed & shallow edges
  TP.REEDS = [
    { x: 2045, y: 1410, n: 10 }, { x: 2110, y: 1215, n: 9 }, { x: 2305, y: 1260, n: 11 },
    { x: 1045, y: 490, n: 8 }, { x: 470, y: 750, n: 8 }, { x: 1980, y: 920, n: 9 },
    { x: 1280, y: 1350, n: 8 }, { x: 225, y: 1240, n: 9 }
  ];

  // Initial floating lantern oil jars along the bay
  TP.FLOATS = [
    { x: 650, y: 980 }, { x: 940, y: 1165 }, { x: 1065, y: 640 },
    { x: 1480, y: 625 }, { x: 1545, y: 1180 }, { x: 1755, y: 810 },
    { x: 2010, y: 660 }, { x: 2010, y: 1050 }, { x: 1765, y: 1270 },
    { x: 830, y: 1380 }
  ];

  // Precompute irregular smooth rock polygon vertices once
  TP.buildIslandPoly = (isl) => {
    const pts = [];
    const count = 20;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const w = 1 + 0.14 * Math.sin(a * 3 + isl.seed) + 0.08 * Math.cos(a * 5 - isl.seed * 0.6);
      pts.push({ x: isl.x + Math.cos(a) * isl.rx * w, y: isl.y + Math.sin(a) * isl.ry * w });
    }
    return pts;
  };
  TP.ISLANDS.forEach((isl) => { isl.poly = TP.buildIslandPoly(isl); });
})(window.TP);
