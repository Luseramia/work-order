export const SCENE_WIDTH = 1630;
export const SCENE_HEIGHT = 978;

const WINDOWS = [
  { x: 416, y: 118, w: 356, h: 254, exclude: { x: 514, y: 236, w: 224, h: 66 } },
  { x: 882, y: 118, w: 408, h: 254, exclude: { x: 984, y: 168, w: 196, h: 66 } },
];

// Exact signboard detected on the wooden mezzanine edge in studio-scene.jpg
const SIGNBOARD = { x: 1085, y: 537, w: 125, h: 57 };

// Interactive Neon Zone Sign Hotspots
const ZONES = [
  {
    id: 'backlog',
    label: 'BACKLOG',
    color: '#ffbe55',
    signCenter: { x: 179, y: 205 },
    poly: [
      [100, 180],
      [254, 144],
      [254, 212],
      [100, 250],
    ],
  },
  {
    id: 'in_progress',
    label: 'IN PROGRESS',
    color: '#ffbe55',
    signCenter: { x: 626, y: 269 },
    poly: [
      [514, 236],
      [738, 236],
      [738, 302],
      [514, 302],
    ],
  },
  {
    id: 'pr_review',
    label: 'PR REVIEW',
    color: '#ffd984',
    signCenter: { x: 1082, y: 201 },
    poly: [
      [984, 168],
      [1180, 168],
      [1180, 234],
      [984, 234],
    ],
  },
  {
    id: 'deployed',
    label: 'DEPLOYED',
    color: '#34f59a',
    signCenter: { x: 1481, y: 454 },
    poly: [
      [1400, 396],
      [1562, 434],
      [1562, 514],
      [1400, 476],
    ],
  },
];

// Broad drag-and-drop drop regions covering each full studio area
const DROP_ZONES = [
  { id: 'backlog', x: 0, y: 120, w: 375, h: 740, label: 'BACKLOG', signCenter: { x: 179, y: 205 }, color: '#9bb1c9' },
  { id: 'in_progress', x: 270, y: 390, w: 620, h: 575, label: 'IN PROGRESS', signCenter: { x: 626, y: 269 }, color: '#ffbe55' },
  { id: 'pr_review', x: 795, y: 140, w: 505, h: 525, label: 'PR REVIEW', signCenter: { x: 1082, y: 201 }, color: '#ffd984' },
  { id: 'deployed', x: 1170, y: 380, w: 460, h: 590, label: 'DEPLOYED', signCenter: { x: 1481, y: 454 }, color: '#34f59a' },
];

const ZONE_CENTERS = {
  backlog: { x: 215, y: 490 },
  in_progress: { x: 560, y: 650 },
  pr_review: { x: 1060, y: 430 },
  deployed: { x: 1465, y: 630 },
};

// Interactive prop hitboxes
const CAT_HIT = { x: 604, y: 676, w: 68, h: 48 };
const CAT_BOWL_HIT = { x: 902, y: 788, w: 46, h: 44 };
const PIZZA_HITS = [
  { x: 380, y: 710, w: 62, h: 48 },
  { x: 810, y: 664, w: 86, h: 52 },
];
const COFFEE_HIT = { x: 396, y: 368, w: 128, h: 122 };
const WHITEBOARD_HIT = { x: 84, y: 274, w: 134, h: 214 };
const SERVER_RACKS_HIT = { x: 1192, y: 552, w: 174, h: 276 };

// Sprite cell normalization metrics (walker-wo.png & walker-disk.png are 4 x 128x160)
const SPRITE_CW = 128;
const SPRITE_CH = 160;
const SOLE_Y = 155.5;
const BODY_H = 147.5;

function getTargetBodyH(y) {
  // Match standing character heights in the room: Nina ~158px (y=568), Leo ~176px (y=850)
  return 152 + Math.max(0, Math.min(1, (y - 575) / 310)) * 34;
}

// Verified obstacle-free Isometric Floor NavGraphs
const LEFT_NAV = {
  nodes: {
    draft: { x: 176, y: 734, face: -1 },
    mid: { x: 204, y: 676, face: 1 },
    dev_west: { x: 236, y: 664, face: 1 },
    board: { x: 262, y: 618, face: -1 },
    coffee: { x: 332, y: 582, face: 1 },
  },
  edges: [
    ['draft', 'mid'],
    ['mid', 'dev_west'],
    ['mid', 'board'],
    ['dev_west', 'board'],
    ['board', 'coffee'],
  ],
};

const RIGHT_NAV = {
  nodes: {
    steps: { x: 908, y: 636, face: 1 },
    upper: { x: 962, y: 692, face: -1 },
    dev_east: { x: 992, y: 756, face: -1 },
    hub: { x: 1038, y: 826, face: 1 },
    south: { x: 924, y: 884, face: -1 },
    gate: { x: 1152, y: 906, face: 1 },
    server: { x: 1322, y: 902, face: 1 },
  },
  edges: [
    ['steps', 'upper'],
    ['upper', 'dev_east'],
    ['dev_east', 'hub'],
    ['hub', 'south'],
    ['hub', 'gate'],
    ['gate', 'server'],
  ],
};

function buildAdjacency(nav) {
  const adj = {};
  for (const id of Object.keys(nav.nodes)) adj[id] = [];
  for (const [a, b] of nav.edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  return adj;
}

LEFT_NAV.adj = buildAdjacency(LEFT_NAV);
RIGHT_NAV.adj = buildAdjacency(RIGHT_NAV);

function findNodePath(nav, fromId, toId) {
  if (fromId === toId) return [toId];
  const visited = new Set([fromId]);
  const queue = [[fromId]];
  while (queue.length > 0) {
    const path = queue.shift();
    const cur = path[path.length - 1];
    for (const next of nav.adj[cur] || []) {
      if (visited.has(next)) continue;
      const np = [...path, next];
      if (next === toId) return np;
      visited.add(next);
      queue.push(np);
    }
  }
  return [fromId];
}

// All 13 stationary studio people (exact difference-keyed atlas coordinates in actors-atlas.png)
const ACTORS = [
  { id: 'nina', name: 'Nina', role: 'Product Planner', zone: 'backlog', x: 220, y: 394, w: 92, h: 124, ay: 0, p3x: 96, fps: 2.3, phase: 0.0, typist: false, quips: ['Updating sprint board', 'New story ready!', 'Backlog groomed!'] },
  { id: 'ken', name: 'Ken', role: 'Backend Dev', zone: 'in_progress', x: 388, y: 512, w: 82, h: 98, ay: 128, p3x: 86, fps: 3.4, phase: 1.1, typist: true, quips: ['Lo-fi beats & APIs', 'Refactoring auth...', 'Tests going green!'] },
  { id: 'toby', name: 'Toby', role: 'Fullstack Dev', zone: 'in_progress', x: 646, y: 492, w: 102, h: 118, ay: 230, p3x: 106, fps: 3.8, phase: 0.4, typist: false, quips: ['IT COMPILED!!', 'Zero bugs found!', 'Ship it!'] },
  { id: 'may', name: 'May', role: 'Frontend Dev', zone: 'in_progress', x: 298, y: 640, w: 96, h: 112, ay: 352, p3x: 100, fps: 3.2, phase: 2.2, typist: true, quips: ['Tuning pixel UI', 'CSS grid aligned!', 'Vibing to rain'] },
  { id: 'sam', name: 'Sam', role: 'API Engineer', zone: 'in_progress', x: 432, y: 706, w: 116, h: 118, ay: 468, p3x: 120, fps: 3.6, phase: 3.0, typist: true, quips: ['Optimizing queries', 'Cache hit 99%!', 'Shipping patch...'] },
  { id: 'rin', name: 'Rin', role: 'UI Engineer', zone: 'in_progress', x: 728, y: 680, w: 106, h: 114, ay: 590, p3x: 110, fps: 3.0, phase: 1.7, typist: true, quips: ['Fixing edge case', 'Almost PR ready', 'Coffee time soon'] },
  { id: 'grace', name: 'Grace', role: 'QA Lead', zone: 'pr_review', x: 862, y: 328, w: 104, h: 110, ay: 758, p3x: 108, fps: 2.5, phase: 0.8, typist: false, quips: ['Checking edge cases', 'Smoke test passed', 'Verifying PR...'] },
  { id: 'ethan', name: 'Ethan', role: 'Backend Review', zone: 'pr_review', x: 914, y: 382, w: 94, h: 98, ay: 872, p3x: 98, fps: 3.3, phase: 2.6, typist: true, quips: ['Checking diff lines', 'Looks clean!', 'Unit tests green'] },
  { id: 'devon', name: 'Devon', role: 'Security Review', zone: 'pr_review', x: 936, y: 316, w: 88, h: 86, ay: 974, p3x: 92, fps: 2.4, phase: 3.9, typist: false, quips: ['Auth looks solid', 'No SQLi detected', 'Approved!'] },
  { id: 'alex', name: 'Alex', role: 'Staff Reviewer', zone: 'pr_review', x: 1022, y: 304, w: 116, h: 96, ay: 1064, p3x: 120, fps: 2.9, phase: 1.4, typist: false, quips: ['LGTM! Ship it!', 'Clean diff here', '1 nit, then merge'] },
  { id: 'noah', name: 'Noah', role: 'Frontend Review', zone: 'pr_review', x: 1120, y: 382, w: 96, h: 100, ay: 1164, p3x: 100, fps: 3.1, phase: 0.2, typist: true, quips: ['Checking layout', 'Responsive OK!', 'Merge it!'] },
  { id: 'mira', name: 'Mira', role: 'Tech Lead', zone: 'pr_review', x: 1194, y: 348, w: 82, h: 100, ay: 1268, p3x: 86, fps: 2.2, phase: 1.9, typist: false, quips: ['Docs look crisp', 'Nice refactor!', 'Merge queued'] },
  { id: 'leo', name: 'Leo', role: 'DevOps Engineer', zone: 'deployed', x: 1368, y: 652, w: 108, h: 132, ay: 1372, p3x: 112, fps: 2.7, phase: 0.6, typist: true, quips: ['Pipeline green!', 'Uptime 99.9%', 'Rollout v2.5.0!'] },
];

const ACTOR_BY_ID = Object.fromEntries(ACTORS.map((a) => [a.id, a]));

const CAT_ATLAS = { x: 602, y: 676, w: 70, h: 46, ay: 708, p3x: 74, fps: 1.15 };
const POSE_SEQ = [0, 1, 2, 1];
const CODE_TOKENS = ['</>', '{}', '+1', 'fn()', '✓'];

// Subtle ambient sticky notes that gently pulse on the left whiteboard
const WHITEBOARD_NOTES = [
  { x: 112, y: 330, w: 16, h: 16, color: '#ffbe55' },
  { x: 146, y: 318, w: 18, h: 16, color: '#4de8ff' },
  { x: 188, y: 328, w: 16, h: 16, color: '#f472b6' },
  { x: 130, y: 374, w: 18, h: 16, color: '#34f59a' },
  { x: 174, y: 364, w: 18, h: 18, color: '#fde047' },
  { x: 210, y: 370, w: 15, h: 15, color: '#4de8ff' },
];

// Open slots on the whiteboard for newly created tickets
const STICKY_SLOTS = [
  { x: 100, y: 400 }, { x: 124, y: 404 }, { x: 148, y: 398 }, { x: 172, y: 408 },
  { x: 104, y: 426 }, { x: 128, y: 430 }, { x: 152, y: 422 }, { x: 176, y: 432 },
];

// Code scanline shimmer anchors inside visible monitors
const MONITORS = [
  { x: 604, y: 400, w: 54, h: 36, color: '#4de8ff' },
  { x: 354, y: 616, w: 52, h: 34, color: '#34f59a', skew: 0.36 },
  { x: 492, y: 688, w: 54, h: 34, color: '#4de8ff', skew: 0.32 },
  { x: 706, y: 652, w: 52, h: 32, color: '#a78bfa', skew: -0.35 },
  { x: 1505, y: 680, w: 46, h: 52, color: '#34f59a', crt: true },
];

// Approximate positions of warm Edison string lights along ceiling rafters
const STRING_BULBS = [
  [122, 134], [156, 126], [192, 118], [234, 110], [278, 102],
  [324, 92], [368, 84], [412, 76], [462, 68], [516, 62],
  [574, 58], [634, 56], [696, 58], [758, 66], [824, 72],
  [892, 66], [964, 58], [1038, 56], [1112, 60], [1186, 68],
  [1258, 80], [1328, 96], [1394, 112], [1458, 128],
];

// Lamp beam centers for gentle floating golden dust motes
const LAMP_BEAMS = [
  { x: 462, y: 120 },
  { x: 656, y: 132 },
  { x: 1094, y: 118 },
  { x: 1470, y: 200 },
];

// Server cabinet geometry (used for ambient LEDs, 3-stage rollout, and health scan)
const RACKS = [
  { x: 1218, y: 618, cols: 3, rows: 7, dx: 22, dy: 24 },
  { x: 1296, y: 604, cols: 3, rows: 7, dx: 22, dy: 24 },
  { x: 1372, y: 590, cols: 3, rows: 7, dx: 22, dy: 24 },
];

const SERVER_LEDS = [];
RACKS.forEach((rack, ri) => {
  for (let r = 0; r < rack.rows; r++) {
    for (let c = 0; c < rack.cols; c++) {
      SERVER_LEDS.push({
        ri,
        r,
        x: rack.x + c * rack.dx,
        y: rack.y + r * rack.dy,
        phase: ri * 1.9 + r * 0.8 + c * 1.3,
        color: c === 2 ? '#4de8ff' : r % 3 === 0 ? '#ffbe55' : '#34f59a',
      });
    }
  }
});

// Twinkling distant city window lights inside the 2 big windows
const CITY_LIGHTS = [];
WINDOWS.forEach((win, wi) => {
  for (let i = 0; i < 36; i++) {
    const px = win.x + 18 + ((i * 67 + wi * 31) % (win.w - 36));
    const py = win.y + 84 + ((i * 43 + wi * 19) % (win.h - 96));
    const colors = ['#ffbe55', '#4de8ff', '#ffd984', '#f472b6'];
    CITY_LIGHTS.push({
      x: px,
      y: py,
      w: i % 3 === 0 ? 6 : 4,
      h: 4,
      color: colors[i % colors.length],
      phase: i * 0.9 + wi * 2.1,
    });
  }
});

// Crisp 16-bit pixel icon bitmaps (no OS emoji dependency)
const PIXEL_ICONS = {
  coffee: {
    pal: { w: '#f1f5f9', c: '#6b3e26', s: '#cbd5e1', o: '#17121b' },
    rows: [
      '..s..s..',
      '...s....',
      '.oooooo.',
      'owccccwo',
      'owwwwwwoo',
      'owwwwwwo',
      'owwwwwwo',
      '.oooooo.',
    ],
  },
  pizza: {
    pal: { b: '#c27b3a', y: '#ffd052', r: '#ef4444', o: '#17121b' },
    rows: [
      '.bbbbbb.',
      'byyyyyyb',
      'byryyyyb',
      '.byyyry.',
      '.byyyyb.',
      '..byyb..',
      '..byyb..',
      '...oo...',
    ],
  },
  bug: {
    pal: { r: '#ef4444', a: '#ffbe55', o: '#17121b' },
    rows: [
      '..o..o..',
      '...oo...',
      'o.oroo.o',
      '.orrrro.',
      'o.raar.o',
      '.orrrro.',
      'o.o..o.o',
      '........',
    ],
  },
  fish: {
    pal: { c: '#4de8ff', b: '#0ea5e9', w: '#ffffff', o: '#17121b' },
    rows: [
      '........',
      '...ccc..',
      '.bcccccc',
      'bbccwccb',
      '.bcccccc',
      '...ccc..',
      '........',
      '........',
    ],
  },
  bolt: {
    pal: { y: '#fde047', a: '#f59e0b' },
    rows: [
      '....yy..',
      '...yy...',
      '..yyy...',
      '.yyyyyy.',
      '...yyya.',
      '..yyy...',
      '.yy.....',
      'y.......',
    ],
  },
  check: {
    pal: { g: '#34f59a', d: '#10b981' },
    rows: [
      '........',
      '......gg',
      '.....ggg',
      'gg..ggg.',
      'gggggg..',
      '.gggg...',
      '..dd....',
      '........',
    ],
  },
  flame: {
    pal: { y: '#fde047', a: '#fb923c', r: '#ef4444' },
    rows: [
      '...y....',
      '..aya...',
      '.arara..',
      'araryra.',
      'aryyyra.',
      'aryyyra.',
      '.raaara.',
      '..rrrr..',
    ],
  },
  bulb: {
    pal: { y: '#fde047', w: '#fef9c3', g: '#94a3b8' },
    rows: [
      '..yyyy..',
      '.yywwyy.',
      '.ywwwwy.',
      '.yyyyyy.',
      '..yyyy..',
      '..gggg..',
      '..gggg..',
      '...gg...',
    ],
  },
};

function drawPixelIcon(ctx, kind, x, y, s = 3) {
  const def = PIXEL_ICONS[kind];
  if (!def) return;
  const ox = Math.round(x - (8 * s) / 2);
  const oy = Math.round(y - (8 * s) / 2);
  for (let r = 0; r < def.rows.length; r++) {
    const row = def.rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      const col = def.pal[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + c * s, oy + r * s, s, s);
    }
  }
}

function drawMiniProgressBar(ctx, cx, cy, w, pct, color, label) {
  const clamped = Math.max(0, Math.min(1, pct));
  const h = 8;
  const boxH = label ? 26 : 14;
  const bx = Math.round(cx - (w + 10) / 2);
  const by = Math.round(cy - boxH / 2);

  ctx.save();
  ctx.fillStyle = 'rgba(13, 21, 32, 0.94)';
  ctx.fillRect(bx, by, w + 10, boxH);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx, by, w + 10, boxH);

  if (label) {
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.fillStyle = '#f1f6fc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(label, cx, by + 3);
  }

  const barX = Math.round(cx - w / 2);
  const barY = by + (label ? 15 : 3);
  ctx.fillStyle = '#090f18';
  ctx.fillRect(barX, barY, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(barX + 1, barY + 1, Math.round((w - 2) * clamped), h - 2);
  ctx.restore();
}

export function createAudioController() {
  let ctx = null;
  let rainGain = null;
  let enabled = false;
  let currentWeather = 'rain';

  function ensureContext() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();

    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99 * b0 + w * 0.08;
      b1 = 0.94 * b1 + w * 0.12;
      data[i] = (b0 + b1) * 0.11;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;

    rainGain = ctx.createGain();
    rainGain.gain.value = 0.0001;

    src.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(ctx.destination);
    src.start();
    return true;
  }

  function syncRain() {
    if (!ctx || !rainGain) return;
    const target = enabled && currentWeather === 'rain' ? 0.18 : 0.0001;
    rainGain.gain.setTargetAtTime(target, ctx.currentTime, 0.25);
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    if (enabled && ensureContext()) {
      if (ctx.state === 'suspended') ctx.resume();
      play('blip');
    }
    syncRain();
  }

  function setWeather(weatherId) {
    currentWeather = weatherId;
    syncRain();
  }

  function playTone(type, freq, startOffset, dur, gainPeak) {
    const now = ctx.currentTime + startOffset;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(gainPeak, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(now);
    o.stop(now + dur + 0.02);
  }

  function play(kind) {
    if (!enabled || !ctx) return;
    try {
      if (kind === 'blip') {
        const now = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(520, now);
        o.frequency.setValueAtTime(780, now + 0.045);
        g.gain.setValueAtTime(0.03, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now);
        o.stop(now + 0.1);
      } else if (kind === 'deploy') {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          playTone('square', freq, i * 0.07, 0.24, 0.035);
        });
      } else if (kind === 'reject') {
        const now = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(270, now);
        o.frequency.setValueAtTime(185, now + 0.08);
        g.gain.setValueAtTime(0.03, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now);
        o.stop(now + 0.2);
      } else if (kind === 'purr') {
        const now = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(135, now);
        o.frequency.linearRampToValueAtTime(195, now + 0.14);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now);
        o.stop(now + 0.24);
      } else if (kind === 'brew') {
        playTone('triangle', 320, 0, 0.12, 0.05);
        playTone('triangle', 440, 0.11, 0.12, 0.05);
        playTone('triangle', 560, 0.22, 0.18, 0.055);
      } else if (kind === 'powerup') {
        [440, 554.37, 659.25, 880].forEach((freq, i) => {
          playTone('square', freq, i * 0.055, 0.18, 0.032);
        });
      } else if (kind === 'scan') {
        playTone('triangle', 680, 0, 0.16, 0.038);
        playTone('triangle', 1120, 0.14, 0.18, 0.032);
        playTone('triangle', 860, 0.3, 0.2, 0.03);
      } else if (kind === 'thunder') {
        const now = ctx.currentTime;
        const len = Math.floor(ctx.sampleRate * 0.9);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let acc = 0;
        for (let i = 0; i < len; i++) {
          acc = acc * 0.96 + (Math.random() * 2 - 1) * 0.18;
          data[i] = acc;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const flt = ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 220;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.32, now + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
        src.connect(flt);
        flt.connect(g);
        g.connect(ctx.destination);
        src.start(now);
      }
    } catch {
      // Ignore autoplay errors
    }
  }

  return { setEnabled, setWeather, play, isEnabled: () => enabled };
}

function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.00001) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createStudioEngine({ canvas, tooltipEl, onZoneClick, onWhiteboardClick, onPizzaBoost, onLog, getState, audio }) {
  const ctx = canvas.getContext('2d');

  // Load clean-floor studio background (fallback to original if missing)
  const bg = new Image();
  let bgLoaded = false;

  bg.onload = () => {
    bgLoaded = true;
  };
  bg.onerror = () => {
    if (!bg.src.endsWith('/studio-scene.jpg')) {
      bg.src = '/studio-scene.jpg';
    }
  };
  bg.src = '/studio-scene-clean.jpg';

  // Load crisp 4-frame transparent RPG walk-cycle sprite sheets
  const woSheet = new Image();
  let woLeftSheet = null;
  let woReady = false;
  woSheet.onload = () => {
    woLeftSheet = buildWoLeftSheet(woSheet);
    woReady = true;
  };
  woSheet.src = '/walker-wo.png';

  function buildWoLeftSheet(srcImg) {
    const out = document.createElement('canvas');
    out.width = SPRITE_CW * 4;
    out.height = SPRITE_CH;
    const g = out.getContext('2d');
    g.imageSmoothingEnabled = false;

    for (let f = 0; f < 4; f++) {
      const ox = f * SPRITE_CW;
      const shiftY = f === 2 ? 3 : 0;
      g.save();
      g.translate(ox + SPRITE_CW, 0);
      g.scale(-1, 1);
      g.drawImage(srcImg, ox, 0, SPRITE_CW, SPRITE_CH, 0, 0, SPRITE_CW, SPRITE_CH);
      g.restore();

      g.save();
      g.fillStyle = '#3897f0';
      g.fillRect(ox + 38, 70 + shiftY, 27, 15);
      g.fillStyle = '#ffffff';
      g.font = 'bold 12px "JetBrains Mono", monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.translate(ox + 51.5, 77.5 + shiftY);
      g.rotate(0.18);
      g.fillText('WO', 0, 0);
      g.restore();
    }
    return out;
  }

  const diskSheet = new Image();
  let diskReady = false;
  diskSheet.onload = () => {
    diskReady = true;
  };
  diskSheet.src = '/walker-disk.png';

  // Load difference-keyed 14-actor animated sprite atlas
  const actorsAtlas = new Image();
  let atlasReady = false;
  actorsAtlas.onload = () => {
    atlasReady = true;
  };
  actorsAtlas.src = '/actors-atlas.png';

  // Category 2: Per-actor lifelike behavior state machine
  const actorStates = {};
  const actorBoostT = {};
  ACTORS.forEach((a) => {
    actorStates[a.id] = {
      mode: 'working',
      timer: 2.0 + Math.random() * 4.5,
      animClock: a.phase,
      poseHold: 0,
      tokenTimer: 2.5 + Math.random() * 4.0,
    };
  });

  // Living floor walkers constrained strictly to verified Isometric Floor NavGraphs
  const walkers = {
    wo: {
      id: 'wo',
      name: 'Ben',
      role: 'Work Order Runner',
      nav: LEFT_NAV,
      sheet: () => (woReady ? woSheet : null),
      x: LEFT_NAV.nodes.mid.x,
      y: LEFT_NAV.nodes.mid.y,
      atNode: 'mid',
      nextNode: null,
      route: [],
      facing: LEFT_NAV.nodes.mid.face,
      strideDist: 0,
      jumpT: 0,
      pauseT: 0.8,
      busy: false,
      badge: '',
      badgeColor: '#38bdf8',
      carryIcon: null,
      onArrive: null,
      patrolIdx: 0,
      patrol: [
        { node: 'board', pause: 0.9 },
        { node: 'coffee', pause: 1.0 },
        { node: 'board', pause: 0.7 },
        { node: 'dev_west', pause: 1.1 },
        { node: 'mid', pause: 0.6 },
        { node: 'draft', pause: 1.0 },
        { node: 'mid', pause: 0.6 },
      ],
      quips: ['Carrying WO folder!', 'Fresh ticket!', 'Heading to Dev!'],
    },
    disk: {
      id: 'disk',
      name: 'Jay',
      role: 'PR & Deploy Courier',
      nav: RIGHT_NAV,
      sheet: () => (diskReady ? diskSheet : null),
      x: RIGHT_NAV.nodes.hub.x,
      y: RIGHT_NAV.nodes.hub.y,
      atNode: 'hub',
      nextNode: null,
      route: [],
      facing: RIGHT_NAV.nodes.hub.face,
      strideDist: 0,
      jumpT: 0,
      pauseT: 0.5,
      busy: false,
      badge: '',
      badgeColor: '#4de8ff',
      carryIcon: null,
      onArrive: null,
      patrolIdx: 0,
      patrol: [
        { node: 'dev_east', pause: 0.9 },
        { node: 'upper', pause: 0.6 },
        { node: 'steps', pause: 1.1 },
        { node: 'upper', pause: 0.6 },
        { node: 'dev_east', pause: 0.8 },
        { node: 'hub', pause: 0.6 },
        { node: 'south', pause: 1.0 },
        { node: 'hub', pause: 0.6 },
        { node: 'gate', pause: 0.6 },
        { node: 'server', pause: 1.1 },
        { node: 'gate', pause: 0.6 },
      ],
      quips: ['PR floppy ready!', 'Shipping to prod!', 'Reviews pending!'],
    },
  };

  let scale = 1;
  let offX = 0;
  let offY = 0;
  let hoveredZoneId = null;
  let rafId = null;
  let lastTime = performance.now();
  let elapsed = 0;

  // Interactive & event timers
  let coffeeBoostT = 0;
  let brewingBarT = 0;
  let brewingBarDur = 1.6;
  let caffeineRushT = 0;
  let serverCascadeT = 0;
  let healthScanT = 0;
  let bugAlertT = 0;
  let catHappyT = 0;
  let lightningT = 0;
  let lightningBolt = [];
  let ambientLightningCooldown = 34;
  let wipFlameAccum = 0;
  let deployRollout = null; // { t, dur, label, stagePlayed }
  let dragTicket = null; // { id, key, fromStatus }
  let dragHoverZone = null;

  // Story Director (Category 2)
  const STORY_IDS = ['coffee_run', 'backlog_handoff', 'pr_debate', 'cat_snack', 'pair_debug', 'server_telemetry'];
  let storyDeck = shuffle(STORY_IDS);
  let nextStoryAt = 2.2;
  const scheduledBeats = [];

  // Dynamic sticky notes added from + NEW TICKET
  const customStickies = [];

  let musicSpawnAccum = 0;
  let zzzAccum = 0;
  let destroyed = false;

  const particles = [];
  const bubbles = [];

  const raindrops = Array.from({ length: 130 }, (_, i) => {
    const win = WINDOWS[i % WINDOWS.length];
    return {
      wi: i % WINDOWS.length,
      x: win.x + Math.random() * win.w,
      y: win.y + Math.random() * win.h,
      len: 16 + Math.random() * 24,
      spd: 290 + Math.random() * 190,
      alpha: 0.22 + Math.random() * 0.28,
    };
  });

  const dustMotes = Array.from({ length: 24 }, (_, i) => {
    const beam = LAMP_BEAMS[i % LAMP_BEAMS.length];
    return {
      baseX: beam.x + (Math.random() - 0.5) * 180,
      baseY: beam.y + Math.random() * 340,
      r: 1.6 + Math.random() * 2.2,
      spd: 0.4 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
      ampX: 16 + Math.random() * 22,
      ampY: 14 + Math.random() * 20,
    };
  });

  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = Math.max(1, parent.clientWidth);
    const h = Math.max(1, parent.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const ratio = w / h;
    const sceneRatio = SCENE_WIDTH / SCENE_HEIGHT;
    const ratioDiff = Math.abs(ratio - sceneRatio) / sceneRatio;
    scale = ratioDiff <= 0.04 ? Math.max(w / SCENE_WIDTH, h / SCENE_HEIGHT) : Math.min(w / SCENE_WIDTH, h / SCENE_HEIGHT);
    offX = (w - SCENE_WIDTH * scale) / 2;
    offY = (h - SCENE_HEIGHT * scale) / 2;
  }

  function toScene(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - offX) / scale,
      y: (clientY - rect.top - offY) / scale,
    };
  }

  function scheduleBeat(delaySec, fn) {
    scheduledBeats.push({ runAt: elapsed + delaySec, fn });
  }

  function setActorMode(id, mode, dur) {
    const st = actorStates[id];
    if (!st) return;
    st.mode = mode;
    st.timer = dur;
    st.poseHold = mode === 'sipping' ? 2 : mode === 'reading' ? (Math.random() > 0.5 ? 0 : 1) : 0;
  }

  function spawnBurst(x, y, kind = 'confetti', count = kind === 'heart' ? 8 : 34) {
    const colors =
      kind === 'heart'
        ? ['#f43f5e', '#fb7185', '#fda4af']
        : kind === 'kibble'
          ? ['#d97706', '#f59e0b', '#fbbf24']
          : ['#34f59a', '#4de8ff', '#ffbe55', '#f472b6', '#a78bfa'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = kind === 'heart' ? 28 + Math.random() * 34 : kind === 'kibble' ? 20 + Math.random() * 35 : 70 + Math.random() * 190;
      particles.push({
        kind: kind === 'kibble' ? 'confetti' : kind,
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: kind === 'heart' ? -45 - Math.random() * 35 : kind === 'kibble' ? -55 - Math.random() * 30 : Math.sin(a) * spd - 140,
        size: kind === 'heart' ? 9 : kind === 'kibble' ? 5 : 6 + Math.floor(Math.random() * 5),
        color: colors[i % colors.length],
        life: kind === 'heart' ? 1.2 : kind === 'kibble' ? 0.65 : 1.0 + Math.random() * 0.7,
        maxLife: kind === 'heart' ? 1.2 : kind === 'kibble' ? 0.65 : 1.7,
      });
    }
  }

  function spawnGlyph(x, y, text, color, dur = 1.8) {
    particles.push({
      kind: 'glyph',
      x,
      y,
      vx: 8 + (Math.random() - 0.5) * 12,
      vy: -24 - Math.random() * 10,
      text,
      color,
      life: dur,
      maxLife: dur,
    });
  }

  function spawnIcon(x, y, iconKind, label = '', color = '#ffd06b', dur = 2.0) {
    particles.push({
      kind: 'icon',
      iconKind,
      label,
      x,
      y,
      vx: 0,
      vy: -20,
      color,
      life: dur,
      maxLife: dur,
    });
  }

  function spawnStamp(x, y, text, color) {
    particles.push({
      kind: 'stamp',
      x,
      y,
      vx: 0,
      vy: -22,
      text,
      color,
      life: 1.55,
      maxLife: 1.55,
    });
  }

  function addBubble(x, y, text, dur = 2.6) {
    for (let i = bubbles.length - 1; i >= 0; i--) {
      if (Math.hypot(bubbles[i].x - x, bubbles[i].y - y) < 235) {
        bubbles.splice(i, 1);
      }
    }
    bubbles.push({ x, y, text, life: dur, maxLife: dur });
  }

  function spawnActorIcon(actorId, iconKind, label = '', color = '#ffd06b', dur = 1.9) {
    const actor = ACTOR_BY_ID[actorId];
    if (!actor) return;
    spawnIcon(actor.x + actor.w / 2, actor.y - 6, iconKind, label, color, dur);
  }

  function actorBubble(actorId, text, dur = 2.6) {
    const actor = ACTOR_BY_ID[actorId];
    if (!actor) return;
    addBubble(actor.x + actor.w / 2, actor.y - 22, text, dur);
  }

  function celebrateTeam() {
    setActorMode('toby', 'celebrating', 2.8);
    setActorMode('alex', 'celebrating', 2.0);
    setActorMode('leo', 'celebrating', 2.6);
    spawnActorIcon('toby', 'check', 'YES!', '#34f59a', 1.8);
    spawnActorIcon('leo', 'bolt', 'LIVE', '#34f59a', 1.8);
  }

  // Strictly route a walker along its NavGraph edges (never cutting diagonally across furniture)
  function routeWalkerTo(w, targetNodeIds, { badge = '', badgeColor = '#4de8ff', carryIcon = null, pauseAfter = 1.4, busy = true, onArrive = null } = {}) {
    const goals = Array.isArray(targetNodeIds) ? targetNodeIds : [targetNodeIds];
    const firstGoal = goals[0];
    let queue = [];

    if (w.nextNode) {
      const pathFromAt = findNodePath(w.nav, w.atNode, firstGoal);
      const pathFromNext = findNodePath(w.nav, w.nextNode, firstGoal);
      if (pathFromAt.length < pathFromNext.length) {
        w.nextNode = w.atNode;
        queue = pathFromAt.slice(1);
      } else {
        queue = pathFromNext.slice(1);
      }
    } else {
      const firstPath = findNodePath(w.nav, w.atNode, firstGoal);
      if (firstPath.length > 1) {
        w.nextNode = firstPath[1];
        queue = firstPath.slice(2);
      }
    }

    let cursor = firstGoal;
    for (let i = 1; i < goals.length; i++) {
      const seg = findNodePath(w.nav, cursor, goals[i]);
      queue.push(...seg.slice(1));
      cursor = goals[i];
    }

    w.busy = busy;
    w.pauseT = 0;
    w.badge = badge;
    w.badgeColor = badgeColor;
    if (carryIcon !== undefined) w.carryIcon = carryIcon;
    w.route = queue;
    w.onArrive = () => {
      w.busy = false;
      w.badge = '';
      w.pauseT = pauseAfter;
      if (onArrive) onArrive();
    };

    if (!w.nextNode && w.route.length === 0) {
      const cb = w.onArrive;
      w.onArrive = null;
      if (cb) cb();
    }
  }

  // =========================================================================
  // CATEGORY 2: 6 COORDINATED AUTONOMOUS MICRO-STORIES
  // =========================================================================
  function runStory(storyId, state) {
    const samples = state.sampleTickets || {};
    const backlogKey = samples.backlog || '#WO-260';
    const codingKey = samples.in_progress || 'SE-693';
    const prKey = samples.pr_review || 'PR #2008';

    if (storyId === 'coffee_run') {
      const requester = Math.random() > 0.5 ? 'ken' : 'may';
      setActorMode(requester, 'reading', 2.4);
      actorBubble(requester, `${ACTOR_BY_ID[requester].name}: กาแฟหมดแก้วแล้ว...`, 2.5);
      spawnActorIcon(requester, 'coffee', '', '#ffbe55', 2.0);
      if (!walkers.wo.busy) {
        routeWalkerTo(walkers.wo, ['coffee'], {
          carryIcon: null,
          pauseAfter: 1.7,
          onArrive: () => {
            brewingBarT = brewingBarDur;
            coffeeBoostT = 3.6;
            audio?.play('brew');
            scheduleBeat(brewingBarDur, () => {
              routeWalkerTo(walkers.wo, ['board', 'dev_west'], {
                carryIcon: 'coffee',
                pauseAfter: 1.5,
                onArrive: () => {
                  walkers.wo.carryIcon = null;
                  addBubble(walkers.wo.x, walkers.wo.y - getTargetBodyH(walkers.wo.y) - 22, 'Ben: เอสเปรสโซร้อนๆ มาส่ง!', 2.6);
                  ['ken', 'may', 'sam'].forEach((id) => {
                    actorBoostT[id] = 5.0;
                    setActorMode(id, 'sipping', 1.6);
                    spawnActorIcon(id, 'bolt', '+⚡', '#fde047', 1.9);
                  });
                  onLog?.('Coffee Run: Ben brewed & delivered espresso to the Dev Island!');
                },
              });
            });
          },
        });
      }
    } else if (storyId === 'backlog_handoff') {
      setActorMode('nina', 'talking', 2.4);
      actorBubble('nina', `Nina: จัดคิว ${backlogKey} แล้วนะ!`, 2.4);
      if (!walkers.wo.busy) {
        routeWalkerTo(walkers.wo, ['board'], {
          pauseAfter: 2.0,
          onArrive: () => {
            walkers.wo.facing = -1;
            walkers.wo.jumpT = 0.35;
            addBubble(walkers.wo.x, walkers.wo.y - getTargetBodyH(walkers.wo.y) - 22, 'Ben: รับทราบ เดี๋ยวส่งทีม Dev!', 2.4);
            onLog?.(`Backlog Sync: Nina handed ${backlogKey} over to Ben.`);
          },
        });
      } else {
        scheduleBeat(1.9, () => {
          setActorMode('ken', 'talking', 1.6);
          actorBubble('ken', `Ken: เห็น ${backlogKey} บนบอร์ดแล้ว!`, 2.3);
        });
      }
    } else if (storyId === 'pr_debate') {
      setActorMode('alex', 'talking', 2.2);
      actorBubble('alex', `Alex: เช็ก ${prKey} กันหน่อย`, 2.2);
      scheduleBeat(2.1, () => {
        setActorMode('mira', 'talking', 2.0);
        actorBubble('mira', 'Mira: โครงสร้างคลีนมาก', 2.2);
      });
      scheduleBeat(4.0, () => {
        setActorMode('grace', 'talking', 2.0);
        spawnActorIcon('grace', 'check', 'LGTM', '#34f59a', 2.0);
        actorBubble('grace', 'Grace: Smoke test ผ่าน!', 2.3);
        onLog?.(`PR Table: Alex, Mira & Grace reviewed ${prKey}.`);
      });
    } else if (storyId === 'cat_snack') {
      if (!walkers.disk.busy) {
        routeWalkerTo(walkers.disk, ['dev_east'], {
          carryIcon: 'fish',
          pauseAfter: 1.8,
          onArrive: () => {
            walkers.disk.carryIcon = null;
            walkers.disk.facing = -1;
            spawnBurst(924, 804, 'kibble', 14);
            addBubble(walkers.disk.x, walkers.disk.y - getTargetBodyH(walkers.disk.y) - 22, 'Jay: เติมขนมให้เจ้าส้ม', 2.2);
            scheduleBeat(0.9, () => {
              catHappyT = 3.0;
              spawnIcon(638, 666, 'fish', '♥', '#4de8ff', 2.0);
              spawnBurst(638, 682, 'heart', 7);
              setActorMode('rin', 'talking', 1.8);
              actorBubble('rin', 'Rin: เจ้าส้มตื่นมากระดิกหาง!', 2.4);
              onLog?.('Cat Snack: Jay refilled the bowl & woke the orange tabby.');
            });
          },
        });
      }
    } else if (storyId === 'pair_debug') {
      setActorMode('sam', 'reading', 2.3);
      actorBubble('sam', `Sam: ติดเคส ${codingKey}...`, 2.2);
      scheduleBeat(2.0, () => {
        setActorMode('may', 'talking', 2.1);
        actorBubble('may', 'May: ลองเช็ก async guard!', 2.2);
      });
      scheduleBeat(3.9, () => {
        spawnActorIcon('sam', 'bulb', 'AHA!', '#fde047', 2.1);
        actorBoostT.sam = 4.0;
        setActorMode('sam', 'working', 4.5);
        setActorMode('toby', 'celebrating', 1.8);
        actorBubble('sam', 'Sam: อ๋อ แก้ได้แล้ว!', 2.4);
        onLog?.(`Pair Debug: May helped Sam solve a blocker on ${codingKey}.`);
      });
    } else if (storyId === 'server_telemetry') {
      const startScan = () => {
        healthScanT = 2.1;
        setActorMode('leo', 'talking', 2.2);
        actorBubble('leo', 'Leo: เช็กสุขภาพเซิร์ฟเวอร์...', 2.2);
        scheduleBeat(2.0, () => {
          spawnIcon(1526, 650, 'check', '99.9%', '#34f59a', 2.0);
          onLog?.('Server Check: Leo confirmed all 3 racks healthy (99.9% uptime).');
        });
      };
      if (!walkers.disk.busy) {
        routeWalkerTo(walkers.disk, ['server'], { pauseAfter: 2.2, onArrive: startScan });
      } else {
        startScan();
      }
    }
  }

  function nextStory(state) {
    if (storyDeck.length === 0) storyDeck = shuffle(STORY_IDS);
    const id = storyDeck.pop();
    runStory(id, state);
    nextStoryAt = elapsed + 7.8 + Math.random() * 2.2;
  }

  // =========================================================================
  // CATEGORY 1: WORKFLOW CHOREOGRAPHY, 3-STAGE DEPLOY & BUG ALERTS
  // =========================================================================
  function triggerTransition(fromZone, toZone, label) {
    if (fromZone === 'backlog' && toZone === 'in_progress') {
      addBubble(walkers.wo.x, walkers.wo.y - getTargetBodyH(walkers.wo.y) - 24, `${label} → Dev`, 2.2);
      audio?.play('blip');
      routeWalkerTo(walkers.wo, ['board', 'dev_west'], {
        badge: label,
        badgeColor: '#38bdf8',
        carryIcon: null,
        pauseAfter: 1.6,
        onArrive: () => {
          spawnStamp(485, 645, 'STARTED', '#ffbe55');
          spawnActorIcon('sam', 'bolt', 'GO!', '#ffbe55', 1.7);
          actorBoostT.sam = 3.5;
        },
      });
    } else if (fromZone === 'in_progress' && toZone === 'pr_review') {
      addBubble(walkers.disk.x, walkers.disk.y - getTargetBodyH(walkers.disk.y) - 24, `${label} → PR`, 2.2);
      audio?.play('blip');
      routeWalkerTo(walkers.disk, ['dev_east', 'steps'], {
        badge: label,
        badgeColor: '#4de8ff',
        carryIcon: null,
        pauseAfter: 1.6,
        onArrive: () => {
          spawnStamp(1070, 415, 'PR READY', '#4de8ff');
          setActorMode('alex', 'talking', 2.2);
          spawnActorIcon('alex', 'check', 'REVIEW', '#4de8ff', 1.8);
        },
      });
    } else if (fromZone === 'pr_review' && toZone === 'deployed') {
      triggerApproveEffect(label);
    } else if (fromZone === 'pr_review' && toZone === 'in_progress') {
      audio?.play('reject');
      spawnStamp(1070, 400, 'CHANGES!', '#f27474');
      const chain = walkers.disk.atNode === 'dev_east' && !walkers.disk.nextNode ? ['steps', 'dev_east'] : ['dev_east'];
      routeWalkerTo(walkers.disk, chain, {
        badge: `FIX ${label}`,
        badgeColor: '#f27474',
        carryIcon: 'bug',
        pauseAfter: 1.6,
        onArrive: () => {
          walkers.disk.carryIcon = null;
          bugAlertT = 5.0;
          setActorMode('sam', 'bug_alert', 5.0);
          setActorMode('rin', 'bug_alert', 5.0);
          spawnActorIcon('sam', 'bug', 'FIX!', '#f27474', 2.2);
          spawnActorIcon('rin', 'bug', 'BUG', '#ffbe55', 2.2);
          actorBubble('sam', `Sam: รีบแก้ ${label} ด่วน!`, 2.5);
          onLog?.(`Changes Requested: ${label} sent back with hotfix alert.`);
        },
      });
    }
  }

  function triggerApproveEffect(label) {
    // Stage 1: PR Stamp & Sprint to Server Bay
    spawnStamp(1082, 330, 'APPROVED!', '#34f59a');
    setActorMode('alex', 'celebrating', 2.2);
    setActorMode('grace', 'celebrating', 1.8);
    spawnActorIcon('alex', 'check', 'LGTM', '#34f59a', 1.9);
    audio?.play('blip');

    const goalChain = walkers.disk.atNode === 'server' && !walkers.disk.nextNode ? ['gate', 'hub', 'gate', 'server'] : ['server'];
    routeWalkerTo(walkers.disk, goalChain, {
      badge: label,
      badgeColor: '#34f59a',
      carryIcon: null,
      pauseAfter: 2.2,
      onArrive: () => {
        // Stage 2: 3-rack sequential LED rollout + CRT progress bar
        deployRollout = { t: 0, dur: 1.65, label, stagePlayed: 0 };
        setActorMode('leo', 'celebrating', 3.4);
        audio?.play('scan');
      },
    });
  }

  function triggerNewStickyNote(key, priority) {
    const slot = STICKY_SLOTS[customStickies.length % STICKY_SLOTS.length];
    const color = priority === 'High' ? '#f472b6' : priority === 'Medium' ? '#ffbe55' : '#4de8ff';
    customStickies.push({ x: slot.x, y: slot.y, color, key, bornAt: elapsed });
    if (customStickies.length > 8) customStickies.shift();
    setActorMode('nina', 'talking', 2.4);
    actorBubble('nina', `Nina: แปะ ${key} แล้ว!`, 2.4);
    spawnIcon(slot.x + 8, slot.y - 6, 'check', 'NEW', color, 1.8);
  }

  function triggerLightning() {
    lightningT = 0.65;
    audio?.play('thunder');
    const win = WINDOWS[Math.random() > 0.5 ? 0 : 1];
    const pts = [];
    let lx = win.x + 60 + Math.random() * (win.w - 120);
    let ly = win.y;
    pts.push([lx, ly]);
    while (ly < win.y + win.h) {
      lx += (Math.random() - 0.5) * 44;
      ly += 24 + Math.random() * 24;
      pts.push([lx, ly]);
    }
    lightningBolt = pts;
  }

  // Drag-and-drop API for main.js
  function resolveDropZone(sx, sy) {
    const hit = DROP_ZONES.find((z) => pointInRect(sx, sy, z));
    return hit ? hit.id : null;
  }

  function setDragTicket(info) {
    dragTicket = info;
    dragHoverZone = null;
  }

  function updateDragClientPos(clientX, clientY) {
    const { x, y } = toScene(clientX, clientY);
    dragHoverZone = resolveDropZone(x, y);
    return dragHoverZone;
  }

  function clearDrag() {
    dragTicket = null;
    dragHoverZone = null;
  }

  function triggerAmbientBubble(zoneId, text) {
    const c = ZONE_CENTERS[zoneId] ?? ZONE_CENTERS.in_progress;
    addBubble(c.x + (Math.random() * 60 - 30), c.y - 110, text, 2.3);
  }

  // =========================================================================
  // RENDERING LAYERS
  // =========================================================================
  function clipWindowWithoutSign(win) {
    ctx.beginPath();
    ctx.rect(win.x, win.y, win.w, win.h);
    const ex = win.exclude;
    ctx.rect(ex.x, ex.y, ex.w, ex.h);
    ctx.clip('evenodd');
  }

  function drawWindowOverlays(weatherId, t) {
    WINDOWS.forEach((win, wi) => {
      ctx.save();
      clipWindowWithoutSign(win);

      if (weatherId === 'dusk') {
        const g = ctx.createLinearGradient(0, win.y, 0, win.y + win.h);
        g.addColorStop(0, 'rgba(138, 60, 102, 0.34)');
        g.addColorStop(0.55, 'rgba(232, 128, 72, 0.32)');
        g.addColorStop(1, 'rgba(255, 190, 96, 0.16)');
        ctx.fillStyle = g;
        ctx.fillRect(win.x, win.y, win.w, win.h);
      } else if (weatherId === 'morning') {
        const g = ctx.createLinearGradient(0, win.y, 0, win.y + win.h);
        g.addColorStop(0, 'rgba(182, 224, 255, 0.44)');
        g.addColorStop(1, 'rgba(235, 246, 255, 0.24)');
        ctx.fillStyle = g;
        ctx.fillRect(win.x, win.y, win.w, win.h);
      }

      if (weatherId !== 'morning') {
        for (const l of CITY_LIGHTS) {
          if (l.x < win.x || l.x > win.x + win.w) continue;
          const a = 0.25 + 0.55 * Math.max(0, Math.sin(t * 2.1 + l.phase));
          if (a < 0.35) continue;
          ctx.globalAlpha = a * (weatherId === 'dusk' ? 0.55 : 0.72);
          ctx.fillStyle = l.color;
          ctx.fillRect(Math.round(l.x), Math.round(l.y), l.w, l.h);
        }
        ctx.globalAlpha = 1;
      }

      if (weatherId === 'rain') {
        ctx.lineWidth = 2;
        for (const r of raindrops) {
          if (r.wi !== wi) continue;
          ctx.strokeStyle = `rgba(186, 228, 255, ${r.alpha})`;
          ctx.beginPath();
          ctx.moveTo(r.x, r.y);
          ctx.lineTo(r.x - r.len * 0.36, r.y + r.len);
          ctx.stroke();
        }

        // Clipped pixel lightning bolt flash inside window panes
        if (lightningT > 0) {
          const flash = Math.min(1, lightningT / 0.35);
          ctx.fillStyle = `rgba(210, 236, 255, ${0.42 * flash})`;
          ctx.fillRect(win.x, win.y, win.w, win.h);
          if (lightningBolt.length > 1) {
            ctx.strokeStyle = `rgba(255, 255, 255, ${flash})`;
            ctx.lineWidth = 4;
            ctx.beginPath();
            lightningBolt.forEach(([lx, ly], i) => (i === 0 ? ctx.moveTo(lx, ly) : ctx.lineTo(lx, ly)));
            ctx.stroke();
          }
        }
      }

      ctx.restore();
    });

    if (weatherId === 'dusk') {
      ctx.fillStyle = 'rgba(255, 138, 66, 0.08)';
      ctx.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
    } else if (weatherId === 'morning') {
      ctx.fillStyle = 'rgba(218, 238, 255, 0.12)';
      ctx.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
    }

    if (lightningT > 0 && weatherId === 'rain') {
      ctx.fillStyle = `rgba(200, 232, 255, ${0.1 * (lightningT / 0.65)})`;
      ctx.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
    }
  }

  function drawStringLightGlow(t, weatherId) {
    if (weatherId === 'morning') return;
    const mult = weatherId === 'dusk' ? 0.6 : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < STRING_BULBS.length; i++) {
      const [bx, by] = STRING_BULBS[i];
      const pulse = 0.7 + 0.3 * Math.sin(t * 2.8 + i * 1.15);
      const r = 18 * pulse;
      const g = ctx.createRadialGradient(bx, by, 1, bx, by, r);
      g.addColorStop(0, `rgba(255, 224, 145, ${0.34 * pulse * mult})`);
      g.addColorStop(1, 'rgba(255, 190, 90, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(bx - r, by - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  function drawDustMotes(t) {
    ctx.save();
    ctx.fillStyle = '#ffe6a8';
    for (const m of dustMotes) {
      const x = m.baseX + Math.sin(t * m.spd + m.phase) * m.ampX;
      const y = m.baseY + Math.cos(t * m.spd * 0.8 + m.phase) * m.ampY;
      const a = 0.18 + 0.22 * Math.sin(t * 1.9 + m.phase);
      ctx.globalAlpha = a;
      ctx.fillRect(Math.round(x), Math.round(y), m.r, m.r);
    }
    ctx.restore();
  }

  function drawWhiteboardAndMonitors(t) {
    // Gentle pulsing highlight on existing whiteboard sticky notes
    ctx.save();
    WHITEBOARD_NOTES.forEach((n, i) => {
      const p = Math.sin(t * 2.2 + i * 1.4);
      if (p > 0.45) {
        ctx.globalAlpha = (p - 0.45) * 0.35;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(n.x, n.y, n.w, n.h);
      }
    });

    // Newly created ticket sticky notes pinned dynamically
    customStickies.forEach((sn) => {
      const age = t - sn.bornAt;
      const pop = age < 0.3 ? 1 + (0.3 - age) * 1.2 : 1;
      const sz = Math.round(15 * pop);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#17121b';
      ctx.fillRect(sn.x - 1, sn.y - 1, sz + 2, sz + 2);
      ctx.fillStyle = sn.color;
      ctx.fillRect(sn.x, sn.y, sz, sz);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(sn.x, sn.y, sz, 3);
    });
    ctx.restore();

    // Animated code lines & hotfix alert glow inside monitors
    const wave = serverCascadeT > 0 || deployRollout !== null;
    const alert = bugAlertT > 0;
    MONITORS.forEach((m, i) => {
      ctx.save();
      if (m.crt) {
        ctx.fillStyle = wave ? 'rgba(52, 245, 154, 0.42)' : 'rgba(52, 245, 154, 0.22)';
        const off = Math.floor(t * (wave ? 16 : 6)) % 12;
        for (let row = 0; row < 4; row++) {
          const ly = m.y + ((row * 12 + off) % (m.h - 6));
          const lw = 14 + ((row * 9 + i * 5) % 24);
          ctx.fillRect(m.x + 5, ly, lw, 2.5);
        }
        const pulse = 0.12 + 0.12 * Math.sin(t * 3.8);
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = `rgba(52, 245, 154, ${wave ? 0.42 : pulse})`;
        ctx.fillRect(m.x - 4, m.y - 4, m.w + 8, m.h + 8);
      } else {
        ctx.translate(m.x, m.y);
        if (m.skew) ctx.transform(1, m.skew, 0, 1, 0, 0);
        const line = Math.floor(t * (alert ? 9.0 : 4.5) + i * 1.7) % 4;
        ctx.fillStyle = alert ? '#f27474' : m.color;
        ctx.globalAlpha = alert ? 0.55 : 0.32;
        ctx.fillRect(6, 7 + line * 6, 18 + (line % 2) * 14, 2.5);
        if (Math.sin(t * (alert ? 14 : 7) + i) > 0) {
          ctx.globalAlpha = 0.65;
          ctx.fillStyle = alert ? '#ffbe55' : '#e2f1ff';
          ctx.fillRect(28 + (line % 2) * 8, 7 + line * 6, 3, 4);
        }
      }
      ctx.restore();
    });
  }

  function drawStationaryActors(t) {
    if (!atlasReady) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (const a of ACTORS) {
      const st = actorStates[a.id];
      let pose = 0;
      if (st.mode === 'reading') {
        pose = st.poseHold;
      } else if (st.mode === 'sipping') {
        pose = 1;
      } else {
        pose = POSE_SEQ[Math.floor(st.animClock) % POSE_SEQ.length];
      }

      if (pose > 0) {
        const sx = pose === 1 ? 0 : a.p3x;
        ctx.drawImage(actorsAtlas, sx, a.ay, a.w, a.h, a.x, a.y, a.w, a.h);
      }

      // Small contextual icon when sipping coffee or in bug_alert mode
      if (st.mode === 'sipping') {
        drawPixelIcon(ctx, 'coffee', a.x + a.w / 2, a.y - 8, 2);
      } else if (st.mode === 'bug_alert' && Math.sin(t * 10 + a.phase) > -0.3) {
        drawPixelIcon(ctx, 'bug', a.x + a.w / 2, a.y - 10, 2);
      }
    }

    // Sleeping orange tabby cat breathing/ear-twitch cycle
    const catSpeed = catHappyT > 0 ? 2.6 : 1.0;
    const catPose = POSE_SEQ[Math.floor(t * CAT_ATLAS.fps * catSpeed) % POSE_SEQ.length];
    if (catPose > 0) {
      const csx = catPose === 1 ? 0 : CAT_ATLAS.p3x;
      ctx.drawImage(actorsAtlas, csx, CAT_ATLAS.ay, CAT_ATLAS.w, CAT_ATLAS.h, CAT_ATLAS.x, CAT_ATLAS.y, CAT_ATLAS.w, CAT_ATLAS.h);
    }
    ctx.restore();
  }

  function drawAnimatedCat(t) {
    const tailWag = Math.sin(t * 3.8) * 4.5;
    const happyLift = catHappyT > 0 ? Math.abs(Math.sin(t * 14)) * -4 : 0;

    ctx.save();
    ctx.strokeStyle = '#1d1418';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(614, 706);
    ctx.quadraticCurveTo(598, 702 + tailWag * 0.55 + happyLift, 596 + tailWag * 0.3, 690 + tailWag + happyLift);
    ctx.stroke();
    ctx.strokeStyle = '#e88b35';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  function drawDynamicSignboard(pendingPrCount) {
    const { x, y, w, h } = SIGNBOARD;
    ctx.fillStyle = '#0e1117';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#1b1d24';
    ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
    ctx.strokeStyle = '#d4a259';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.strokeStyle = 'rgba(212, 162, 89, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(x + 8, y + h / 2, w - 16, 1);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#f1e3bf';
    ctx.fillText('CODE REVIEWS', x + w / 2, y + 19);
    ctx.fillStyle = pendingPrCount > 0 ? '#ffd06b' : '#4ade80';
    ctx.fillText(`// PENDING: ${pendingPrCount}`, x + w / 2, y + 39);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  function drawServerAndCoffeeLife(t, state) {
    const highSteam = coffeeBoostT > 0 || caffeineRushT > 0 || state.codingWipOver;
    const steamRate = highSteam ? 1.85 : 1;
    const steamCount = highSteam ? 7 : 4;
    for (let i = 0; i < steamCount; i++) {
      const cycle = (t * 0.65 * steamRate + i / steamCount) % 1;
      const sx = 438 + Math.sin(t * 2.5 + i * 2) * 8 + (i % 2) * 6;
      const sy = 382 - cycle * (highSteam ? 70 : 44);
      const a = (1 - cycle) * (highSteam ? 0.65 : 0.36);
      ctx.fillStyle = `rgba(241, 245, 249, ${a})`;
      ctx.fillRect(Math.round(sx), Math.round(sy), 6, 6);
    }

    // Mini brewing progress bar above espresso bar
    if (brewingBarT > 0) {
      drawMiniProgressBar(ctx, 456, 344, 72, 1 - brewingBarT / brewingBarDur, '#ffbe55', 'BREWING...');
    }

    // Rack LEDs: normal blink / sequential 3-rack deploy rollout / cyan health scan / celebration wave
    const rollout = deployRollout;
    const scanning = healthScanT > 0;
    const wave = serverCascadeT > 0;
    const scanRow = scanning ? Math.floor((Math.sin(t * 9) * 0.5 + 0.5) * 6.99) : -1;

    for (const led of SERVER_LEDS) {
      let col = null;
      let alpha = 0.72;
      if (rollout) {
        const rackStart = led.ri * (rollout.dur / 3);
        const rackProg = (rollout.t - rackStart) / (rollout.dur / 3);
        if (rackProg > 0) {
          const thresholdRow = 6 - Math.min(6, Math.floor(rackProg * 7));
          if (led.r >= thresholdRow) {
            col = '#34f59a';
            alpha = 0.95;
          }
        }
      } else if (scanning) {
        if (led.r === scanRow) {
          col = '#4de8ff';
          alpha = 1.0;
        } else if (Math.abs(led.r - scanRow) === 1) {
          col = '#38bdf8';
          alpha = 0.45;
        }
      } else if (wave) {
        if (Math.sin(t * 14 - led.y * 0.05) > -0.2) {
          col = '#34f59a';
          alpha = 0.92;
        }
      } else if (Math.sin(t * 3.8 + led.phase) > 0.15) {
        col = led.color;
        alpha = 0.68;
      }

      if (!col) continue;
      ctx.fillStyle = col;
      ctx.globalAlpha = alpha;
      ctx.fillRect(led.x, led.y, 4, 3);
    }
    ctx.globalAlpha = 1;

    if (rollout) {
      drawMiniProgressBar(ctx, 1526, 646, 94, rollout.t / rollout.dur, '#34f59a', `DEPLOY ${rollout.label}`);
    }

    if (wave || rollout) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const pulse = 0.5 + 0.5 * Math.sin(t * 12);
      const g = ctx.createRadialGradient(1525, 695, 16, 1525, 695, 165);
      g.addColorStop(0, `rgba(52, 245, 154, ${0.42 * pulse})`);
      g.addColorStop(1, 'rgba(52, 245, 154, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(1355, 535, 280, 325);
      ctx.restore();
    }
  }

  function drawWalkers(t) {
    const sorted = Object.values(walkers).sort((a, b) => a.y - b.y);
    for (const w of sorted) {
      const sheet = w.sheet();
      if (!sheet) continue;

      const moving = w.nextNode !== null && w.pauseT <= 0;
      const frameIdx = moving ? Math.floor(w.strideDist) % 4 : 1;
      const stepDip = moving && (frameIdx === 1 || frameIdx === 3) ? 1 : 0;
      const jumpOff = w.jumpT > 0 ? -Math.round(Math.abs(Math.sin(t * 18)) * 16) : 0;

      const cellScale = getTargetBodyH(w.y) / BODY_H;
      const drawW = Math.round(SPRITE_CW * cellScale);
      const drawH = Math.round(SPRITE_CH * cellScale);
      const soleOffset = Math.round(drawH * (SOLE_Y / SPRITE_CH));
      const rx = Math.round(w.x);
      const ry = Math.round(w.y);

      ctx.save();
      ctx.fillStyle = 'rgba(20, 11, 9, 0.34)';
      ctx.beginPath();
      ctx.ellipse(rx, ry - 1, drawW * 0.23, drawW * 0.072, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(14, 7, 7, 0.56)';
      if (moving && (frameIdx === 0 || frameIdx === 2) && jumpOff === 0) {
        ctx.beginPath();
        ctx.ellipse(rx - drawW * 0.1, ry - 2, drawW * 0.1, drawW * 0.042, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(rx + drawW * 0.1, ry + 1, drawW * 0.1, drawW * 0.042, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(rx, ry - 1, drawW * 0.16, drawW * 0.048, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(rx, ry + stepDip + jumpOff);
      if (w.id === 'wo' && w.facing === -1 && woLeftSheet) {
        ctx.drawImage(woLeftSheet, frameIdx * SPRITE_CW, 0, SPRITE_CW, SPRITE_CH, -Math.round(drawW / 2), -soleOffset, drawW, drawH);
      } else {
        ctx.scale(w.facing, 1);
        ctx.drawImage(sheet, frameIdx * SPRITE_CW, 0, SPRITE_CW, SPRITE_CH, -Math.round(drawW / 2), -soleOffset, drawW, drawH);
      }
      ctx.restore();

      // Carried pixel prop (coffee cup / fish snack / bug alert)
      if (w.carryIcon) {
        drawPixelIcon(ctx, w.carryIcon, rx + w.facing * 24, ry - soleOffset * 0.56 + stepDip + jumpOff, 3);
      }

      if (w.badge) {
        ctx.save();
        ctx.font = '700 12px "JetBrains Mono", monospace';
        const tw = ctx.measureText(w.badge).width;
        const bw = Math.max(66, tw + 16);
        const bx = rx - bw / 2;
        const by = ry - soleOffset - 22 + stepDip + jumpOff;
        ctx.fillStyle = '#0e1622';
        ctx.fillRect(bx, by, bw, 20);
        ctx.strokeStyle = w.badgeColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, 20);
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(w.badge, rx, by + 10);
        ctx.restore();
      }
    }
  }

  function drawZoneHighlights(state, t) {
    for (const z of ZONES) {
      const isHovered = hoveredZoneId === z.id;
      const isDragTarget = dragTicket && dragHoverZone === z.id;
      const isActive = state.highlightedZone === z.id || state.filter === z.id;
      if (!isHovered && !isActive && !isDragTarget) continue;

      const pulse = 0.65 + 0.35 * Math.sin(t * (isDragTarget ? 9 : 5));
      ctx.save();
      ctx.beginPath();
      z.poly.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.closePath();

      ctx.fillStyle = z.color;
      ctx.globalAlpha = (isDragTarget ? 0.28 : isHovered ? 0.18 : 0.1) * pulse;
      ctx.fill();

      ctx.globalAlpha = isDragTarget || isHovered ? 0.96 : 0.65;
      ctx.strokeStyle = isDragTarget || isHovered ? '#ffffff' : z.color;
      ctx.lineWidth = isDragTarget ? 4.5 : isHovered ? 3.5 : 2.5;
      ctx.shadowColor = z.color;
      ctx.shadowBlur = isDragTarget ? 28 : isHovered ? 22 : 14;
      ctx.stroke();
      ctx.restore();
    }

    // Crisp drop banner while dragging a sidebar ticket over the studio
    if (dragTicket && dragHoverZone) {
      const dz = DROP_ZONES.find((item) => item.id === dragHoverZone);
      if (dz) {
        const text = `DROP ${dragTicket.key} → ${dz.label}`;
        ctx.save();
        ctx.font = '700 13px "JetBrains Mono", monospace';
        const tw = ctx.measureText(text).width;
        const bw = tw + 24;
        const bx = Math.max(20, Math.min(SCENE_WIDTH - bw - 20, dz.signCenter.x - bw / 2));
        const by = dz.signCenter.y + 44;
        ctx.fillStyle = 'rgba(13, 21, 32, 0.94)';
        ctx.fillRect(bx, by, bw, 28);
        ctx.strokeStyle = dz.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, 28);
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, bx + bw / 2, by + 14);
        ctx.restore();
      }
    }
  }

  function drawHudBadges() {
    if (caffeineRushT > 0) {
      const txt = `CAFFEINE RUSH · ${Math.ceil(caffeineRushT)}s`;
      ctx.save();
      ctx.font = '700 11px "JetBrains Mono", monospace';
      const bw = ctx.measureText(txt).width + 38;
      ctx.fillStyle = 'rgba(13, 21, 32, 0.92)';
      ctx.fillRect(18, 18, bw, 26);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(18, 18, bw, 26);
      drawPixelIcon(ctx, 'bolt', 32, 31, 2);
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, 44, 31);
      ctx.restore();
    }
  }

  function drawParticlesAndBubbles() {
    for (const p of particles) {
      const a = Math.min(1, p.life / (p.maxLife * 0.45));
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === 'stamp') {
        const bw = Math.max(108, p.text.length * 11 + 26);
        ctx.fillStyle = '#0f1622';
        ctx.fillRect(p.x - bw / 2, p.y - 16, bw, 32);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(p.x - bw / 2, p.y - 16, bw, 32);
        ctx.font = '700 14px "Silkscreen", monospace';
        ctx.fillStyle = p.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.text, p.x, p.y + 1);
      } else if (p.kind === 'icon') {
        drawPixelIcon(ctx, p.iconKind, p.x, p.y, 2.5);
        if (p.label) {
          ctx.font = '700 11px "Silkscreen", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#141019';
          ctx.fillText(p.label, p.x + 1, p.y - 13);
          ctx.fillStyle = p.color;
          ctx.fillText(p.label, p.x, p.y - 14);
        }
      } else if (p.kind === 'glyph') {
        ctx.font = '700 14px "Silkscreen", monospace';
        ctx.fillStyle = '#141019';
        ctx.fillText(p.text, p.x + 1.5, p.y + 1.5);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      } else if (p.kind === 'heart') {
        const s = p.size;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - s, p.y - s * 0.4, s * 0.9, s * 0.9);
        ctx.fillRect(p.x + s * 0.1, p.y - s * 0.4, s * 0.9, s * 0.9);
        ctx.fillRect(p.x - s * 0.5, p.y + s * 0.2, s, s * 0.9);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.restore();
    }

    for (const b of bubbles) {
      const a = Math.min(1, b.life / 0.4);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '700 12.5px "JetBrains Mono", "Noto Sans Thai", monospace';
      const tw = ctx.measureText(b.text).width;
      const bw = Math.max(92, tw + 22);
      const bx = Math.max(16, Math.min(SCENE_WIDTH - bw - 16, b.x - bw / 2));
      const by = Math.max(16, b.y);
      ctx.fillStyle = '#0e1622';
      ctx.fillRect(bx, by, bw, 28);
      ctx.strokeStyle = '#6da7d6';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw, 28);
      ctx.fillStyle = '#f1f6fc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.text, bx + bw / 2, by + 14);
      ctx.restore();
    }
  }

  function updateActorStates(dt, deploying) {
    const rushMult = caffeineRushT > 0 ? 1.7 : 1.0;

    for (const a of ACTORS) {
      const st = actorStates[a.id];
      st.timer -= dt;
      const boost = (actorBoostT[a.id] || 0) > 0;
      const isDeployCeleb = deploying && (a.id === 'toby' || a.id === 'leo' || a.id === 'alex');

      if (st.mode === 'working') {
        const speedMult = (boost ? 1.65 : 1.0) * (isDeployCeleb ? 1.85 : 1.0) * rushMult;
        st.animClock += dt * a.fps * speedMult;

        if (a.typist) {
          st.tokenTimer -= dt * rushMult;
          if (st.tokenTimer <= 0) {
            st.tokenTimer = 4.2 + Math.random() * 5.0;
            spawnGlyph(a.x + a.w / 2 + (Math.random() * 20 - 10), a.y + 4, CODE_TOKENS[Math.floor(Math.random() * CODE_TOKENS.length)], '#4de8ff', 1.35);
          }
        }

        if (st.timer <= 0) {
          if (Math.random() < 0.72) {
            setActorMode(a.id, 'reading', 1.3 + Math.random() * 1.4);
          } else {
            setActorMode(a.id, 'sipping', 1.6);
          }
        }
      } else if (st.mode === 'reading') {
        if (st.timer <= 0) {
          setActorMode(a.id, 'working', 3.4 + Math.random() * 3.4);
        }
      } else if (st.mode === 'sipping') {
        if (st.timer <= 0) {
          actorBoostT[a.id] = Math.max(actorBoostT[a.id] || 0, 3.0);
          setActorMode(a.id, 'working', 3.6 + Math.random() * 3.0);
        }
      } else if (st.mode === 'talking') {
        st.animClock += dt * 3.8 * rushMult;
        if (st.timer <= 0) setActorMode(a.id, 'working', 3.2 + Math.random() * 2.5);
      } else if (st.mode === 'bug_alert') {
        st.animClock += dt * a.fps * 2.1 * rushMult;
        if (st.timer <= 0) setActorMode(a.id, 'working', 3.0 + Math.random() * 2.0);
      } else if (st.mode === 'celebrating') {
        st.animClock += dt * a.fps * 1.9;
        if (st.timer <= 0) setActorMode(a.id, 'working', 3.2 + Math.random() * 2.4);
      }
    }
  }

  function updateWalkers(dt, autoSim) {
    const rushMult = caffeineRushT > 0 ? 1.45 : 1.0;

    Object.values(walkers).forEach((w) => {
      if (w.jumpT > 0) w.jumpT = Math.max(0, w.jumpT - dt);
      if (w.pauseT > 0) {
        w.pauseT = Math.max(0, w.pauseT - dt);
        return;
      }

      if (!w.nextNode) {
        if (w.route.length > 0) {
          w.nextNode = w.route.shift();
        } else if (autoSim && !w.busy) {
          const stop = w.patrol[w.patrolIdx];
          w.patrolIdx = (w.patrolIdx + 1) % w.patrol.length;
          routeWalkerTo(w, [stop.node], { pauseAfter: stop.pause, busy: false });
          if (!w.nextNode) return;
        } else {
          return;
        }
      }

      const target = w.nav.nodes[w.nextNode];
      if (!target) {
        w.nextNode = null;
        return;
      }

      const dx = target.x - w.x;
      const dy = target.y - w.y;
      const isoDist = Math.hypot(dx, dy * 1.75);
      const cellScale = getTargetBodyH(w.y) / BODY_H;
      const isoSpeed = (w.busy ? 172 : 114) * rushMult * (cellScale / 1.35);

      if (Math.abs(dx) > 4) w.facing = dx >= 0 ? 1 : -1;

      const stepIso = isoSpeed * dt;
      if (isoDist <= stepIso + 1.5) {
        w.x = target.x;
        w.y = target.y;
        w.atNode = w.nextNode;
        w.nextNode = null;
        if (w.route.length === 0) {
          w.facing = target.face ?? w.facing;
          if (w.onArrive) {
            const cb = w.onArrive;
            w.onArrive = null;
            cb();
          }
        }
      } else {
        const frac = stepIso / isoDist;
        w.x += dx * frac;
        w.y += dy * frac;
        w.strideDist += stepIso / (cellScale * 25);
      }
    });
  }

  function frame(now) {
    if (destroyed) return;
    const dt = Math.min((now - lastTime) / 1000, 0.08);
    lastTime = now;
    elapsed += dt;

    const state = getState();
    if (coffeeBoostT > 0) coffeeBoostT = Math.max(0, coffeeBoostT - dt);
    if (brewingBarT > 0) brewingBarT = Math.max(0, brewingBarT - dt);
    if (caffeineRushT > 0) caffeineRushT = Math.max(0, caffeineRushT - dt);
    if (serverCascadeT > 0) serverCascadeT = Math.max(0, serverCascadeT - dt);
    if (healthScanT > 0) healthScanT = Math.max(0, healthScanT - dt);
    if (bugAlertT > 0) bugAlertT = Math.max(0, bugAlertT - dt);
    if (catHappyT > 0) catHappyT = Math.max(0, catHappyT - dt);
    if (lightningT > 0) lightningT = Math.max(0, lightningT - dt);
    for (const id of Object.keys(actorBoostT)) {
      if (actorBoostT[id] > 0) actorBoostT[id] = Math.max(0, actorBoostT[id] - dt);
    }

    // Stage 2 -> Stage 3 deploy rollout progression
    if (deployRollout) {
      deployRollout.t += dt;
      const stage = Math.floor((deployRollout.t / deployRollout.dur) * 3);
      if (stage > deployRollout.stagePlayed && stage <= 2) {
        deployRollout.stagePlayed = stage;
        audio?.play('blip');
      }
      if (deployRollout.t >= deployRollout.dur) {
        const finishedLabel = deployRollout.label;
        deployRollout = null;
        serverCascadeT = 2.8;
        celebrateTeam();
        spawnBurst(1495, 610, 'confetti', 52);
        spawnStamp(1485, 545, 'DEPLOYED!', '#34f59a');
        addBubble(1485, 628, `${finishedLabel} // v2.5.0`, 2.5);
        audio?.play('deploy');
      }
    }

    // Update rain
    for (const r of raindrops) {
      const win = WINDOWS[r.wi];
      r.y += r.spd * dt;
      r.x -= r.spd * 0.36 * dt;
      if (r.y > win.y + win.h || r.x < win.x - 16) {
        r.y = win.y - 12 - Math.random() * 20;
        r.x = win.x + 12 + Math.random() * (win.w + 40);
      }
    }

    // Rare ambient lightning flash during Rainy Night
    if (state.weatherId === 'rain' && state.autoSim) {
      ambientLightningCooldown -= dt;
      if (ambientLightningCooldown <= 0) {
        ambientLightningCooldown = 36 + Math.random() * 14;
        triggerLightning();
      }
    }

    // Over-WIP flame icon pulse
    if (state.codingWipOver) {
      wipFlameAccum += dt;
      if (wipFlameAccum >= 3.0) {
        wipFlameAccum = 0;
        spawnIcon(570, 620, 'flame', 'WIP!', '#fb923c', 1.8);
      }
    }

    // Run scheduled Story Director sub-beats
    for (let i = scheduledBeats.length - 1; i >= 0; i--) {
      if (elapsed >= scheduledBeats[i].runAt) {
        const fn = scheduledBeats[i].fn;
        scheduledBeats.splice(i, 1);
        fn();
      }
    }

    // Trigger next autonomous micro-story when AUTO-SIMULATION [ON]
    if (state.autoSim && elapsed >= nextStoryAt && !deployRollout) {
      nextStory(state);
    }

    // Ambient cat Zzz and headphone music notes
    zzzAccum += dt;
    if (zzzAccum >= 2.1 && catHappyT <= 0) {
      zzzAccum = 0;
      spawnGlyph(654, 678, Math.random() > 0.5 ? 'Z' : 'z', '#dbeafe', 2.0);
    }

    musicSpawnAccum += dt;
    if (musicSpawnAccum >= 2.9) {
      musicSpawnAccum = 0;
      const musician = Math.random() > 0.5 ? { x: 422, y: 520 } : { x: 332, y: 646 };
      spawnGlyph(musician.x, musician.y, '♪', Math.random() > 0.5 ? '#4de8ff' : '#f472b6', 1.7);
    }

    // Update character state machine & walkers
    updateActorStates(dt, serverCascadeT > 0 || deployRollout !== null);
    updateWalkers(dt, state.autoSim !== false);

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'confetti') p.vy += 320 * dt;
    }

    // Update bubbles
    for (let i = bubbles.length - 1; i >= 0; i--) {
      bubbles[i].life -= dt;
      if (bubbles[i].life <= 0) bubbles.splice(i, 1);
    }

    const w = canvas.parentElement?.clientWidth || 1;
    const h = canvas.parentElement?.clientHeight || 1;

    ctx.fillStyle = '#0b1019';
    ctx.fillRect(0, 0, w, h);

    if (bgLoaded) {
      ctx.save();
      ctx.translate(offX, offY);
      ctx.scale(scale, scale);

      ctx.drawImage(bg, 0, 0, SCENE_WIDTH, SCENE_HEIGHT);
      drawWindowOverlays(state.weatherId, elapsed);
      drawStringLightGlow(elapsed, state.weatherId);
      drawStationaryActors(elapsed);
      drawWhiteboardAndMonitors(elapsed);
      drawDynamicSignboard(state.prPendingCount);
      drawServerAndCoffeeLife(elapsed, state);
      drawAnimatedCat(elapsed);
      drawWalkers(elapsed);
      drawDustMotes(elapsed);
      drawZoneHighlights(state, elapsed);
      drawHudBadges();
      drawParticlesAndBubbles();

      ctx.restore();
    }

    rafId = requestAnimationFrame(frame);
  }

  function showTooltip(clientX, clientY, title, sub) {
    if (!tooltipEl) return;
    tooltipEl.innerHTML = `<div class="tt-title">${title}</div><div class="tt-sub">${sub}</div>`;
    const left = Math.min(clientX + 14, window.innerWidth - 240);
    const top = Math.min(clientY + 14, window.innerHeight - 76);
    tooltipEl.style.left = `${Math.max(8, left)}px`;
    tooltipEl.style.top = `${Math.max(8, top)}px`;
    tooltipEl.classList.add('visible');
  }

  function hideTooltip() {
    tooltipEl?.classList.remove('visible');
  }

  function hitWalker(x, y) {
    return Object.values(walkers)
      .sort((a, b) => b.y - a.y)
      .find((w) => {
        const bodyH = getTargetBodyH(w.y);
        const halfW = SPRITE_CW * (bodyH / BODY_H) * 0.34;
        return x >= w.x - halfW && x <= w.x + halfW && y >= w.y - bodyH && y <= w.y + 8;
      });
  }

  function hitWindow(x, y) {
    return WINDOWS.find((win) => pointInRect(x, y, win) && !pointInRect(x, y, win.exclude));
  }

  function handlePointerMove(e) {
    const { x, y } = toScene(e.clientX, e.clientY);
    const state = getState();
    hoveredZoneId = null;

    const w = hitWalker(x, y);
    if (w) {
      canvas.style.cursor = 'pointer';
      showTooltip(e.clientX, e.clientY, `${w.name.toUpperCase()} • ${w.role}`, 'Click to chat!');
      return;
    }

    const z = ZONES.find((item) => pointInPoly(x, y, item.poly));
    if (z) {
      hoveredZoneId = z.id;
      canvas.style.cursor = 'pointer';
      const cnt = state.counts[z.id] ?? 0;
      showTooltip(e.clientX, e.clientY, `ZONE: ${z.label}`, `${cnt} ticket(s) • Click to filter or drag card here`);
      return;
    }

    const actor = ACTORS.find((a) => pointInRect(x, y, a));
    if (actor) {
      hoveredZoneId = actor.zone;
      canvas.style.cursor = 'pointer';
      const modeLbl = actorStates[actor.id]?.mode?.toUpperCase() || 'WORKING';
      showTooltip(e.clientX, e.clientY, `${actor.name.toUpperCase()} (${actor.role})`, `Status: ${modeLbl} • Click to say hi`);
      return;
    }

    if (pointInRect(x, y, CAT_HIT)) {
      canvas.style.cursor = 'pointer';
      showTooltip(e.clientX, e.clientY, 'ORANGE TABBY CAT', 'Click to pet (+Studio Morale)');
      return;
    }

    if (pointInRect(x, y, CAT_BOWL_HIT)) {
      canvas.style.cursor = 'pointer';
      showTooltip(e.clientX, e.clientY, 'CAT SNACK BOWL', 'Click to feed the tabby');
      return;
    }

    if (PIZZA_HITS.some((pb) => pointInRect(x, y, pb))) {
      canvas.style.cursor = 'pointer';
      showTooltip(e.clientX, e.clientY, 'TEAM PIZZA BOX', 'Click for Pizza Party (+10% Dev Progress)');
      return;
    }

    if (pointInRect(x, y, COFFEE_HIT)) {
      canvas.style.cursor = 'pointer';
      showTooltip(e.clientX, e.clientY, 'ESPRESSO BAR', 'Click to trigger 8s Caffeine Rush');
      return;
    }

    if (pointInRect(x, y, WHITEBOARD_HIT)) {
      canvas.style.cursor = 'pointer';
      showTooltip(e.clientX, e.clientY, 'BACKLOG WHITEBOARD', 'Click to create a new ticket');
      return;
    }

    if (pointInRect(x, y, SERVER_RACKS_HIT)) {
      canvas.style.cursor = 'pointer';
      showTooltip(e.clientX, e.clientY, 'SERVER RACKS', 'Click to run Health Check scan');
      return;
    }

    if (hitWindow(x, y)) {
      canvas.style.cursor = 'pointer';
      showTooltip(
        e.clientX,
        e.clientY,
        state.weatherId === 'rain' ? 'RAINY NIGHT WINDOW' : 'CITY SKYLINE',
        state.weatherId === 'rain' ? 'Click to trigger lightning!' : 'Click to enjoy the view',
      );
      return;
    }

    canvas.style.cursor = 'default';
    hideTooltip();
  }

  function handleClick(e) {
    const { x, y } = toScene(e.clientX, e.clientY);
    const state = getState();

    const w = hitWalker(x, y);
    if (w) {
      w.jumpT = 0.7;
      audio?.play('blip');
      const quip = w.quips[Math.floor(Math.random() * w.quips.length)];
      addBubble(w.x, w.y - getTargetBodyH(w.y) - 24, quip, 2.2);
      onLog?.(`${w.name}: "${quip}"`);
      return;
    }

    const z = ZONES.find((item) => pointInPoly(x, y, item.poly));
    if (z) {
      audio?.play('blip');
      onZoneClick?.(z.id);
      return;
    }

    const actor = ACTORS.find((a) => pointInRect(x, y, a));
    if (actor) {
      actorBoostT[actor.id] = 2.4;
      setActorMode(actor.id, 'talking', 2.0);
      spawnActorIcon(actor.id, 'bolt', 'HI!', '#4de8ff', 1.6);
      audio?.play('blip');
      if (actor.id === 'leo') {
        healthScanT = 1.8;
        spawnBurst(1495, 620, 'confetti', 18);
      }
      const quip = actor.quips[Math.floor(Math.random() * actor.quips.length)];
      actorBubble(actor.id, quip, 2.3);
      onLog?.(`${actor.name} (${actor.role}): "${quip}"`);
      return;
    }

    if (pointInRect(x, y, CAT_HIT)) {
      catHappyT = 2.4;
      audio?.play('purr');
      spawnBurst(638, 682, 'heart', 10);
      addBubble(638, 636, 'Purr... +10 morale', 2.0);
      onLog?.('You petted the sleeping orange tabby! Purr level 100%.');
      return;
    }

    if (pointInRect(x, y, CAT_BOWL_HIT)) {
      catHappyT = 2.8;
      audio?.play('purr');
      spawnBurst(924, 804, 'kibble', 14);
      spawnIcon(638, 668, 'fish', 'YUM!', '#4de8ff', 2.0);
      spawnBurst(638, 682, 'heart', 7);
      onLog?.('You refilled the cat snack bowl! Orange tabby woke up happy.');
      return;
    }

    if (PIZZA_HITS.some((pb) => pointInRect(x, y, pb))) {
      audio?.play('powerup');
      ['ken', 'may', 'sam', 'rin', 'toby'].forEach((id) => {
        actorBoostT[id] = 4.5;
        spawnActorIcon(id, 'pizza', '+10%', '#ffd052', 2.0);
      });
      setActorMode('toby', 'celebrating', 2.2);
      actorBubble('toby', 'Toby: Pizza buff! +10%!', 2.5);
      onPizzaBoost?.();
      return;
    }

    if (pointInRect(x, y, COFFEE_HIT)) {
      coffeeBoostT = 8.0;
      caffeineRushT = 8.0;
      audio?.play('powerup');
      ['ken', 'may', 'sam'].forEach((id) => {
        actorBoostT[id] = 8.0;
        spawnActorIcon(id, 'coffee', '⚡', '#fde047', 1.9);
      });
      addBubble(456, 336, 'CAFFEINE RUSH · 8s!', 2.4);
      onLog?.('Espresso Bar: Activated 8s Caffeine Rush! Everyone works faster.');
      return;
    }

    if (pointInRect(x, y, WHITEBOARD_HIT)) {
      audio?.play('blip');
      setActorMode('nina', 'talking', 1.8);
      onWhiteboardClick?.();
      return;
    }

    if (pointInRect(x, y, SERVER_RACKS_HIT)) {
      healthScanT = 2.2;
      audio?.play('scan');
      setActorMode('leo', 'talking', 2.2);
      actorBubble('leo', 'All 3 Racks Healthy · 99.9%', 2.5);
      spawnIcon(1290, 560, 'check', 'OK', '#34f59a', 2.0);
      onLog?.('Server Health Check: All 3 racks passed diagnostics (99.9% uptime).');
      return;
    }

    const win = hitWindow(x, y);
    if (win) {
      if (state.weatherId === 'rain') {
        triggerLightning();
        onLog?.('Thunder rolled across the Rainy Night skyline!');
      } else {
        spawnBurst(win.x + win.w / 2, win.y + win.h / 2, 'heart', 5);
        audio?.play('blip');
        onLog?.('Peaceful skyline view outside the loft windows.');
      }
    }
  }

  function handlePointerLeave() {
    hoveredZoneId = null;
    hideTooltip();
  }

  resize();
  window.addEventListener('resize', resize);
  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerleave', handlePointerLeave);
  canvas.addEventListener('click', handleClick);
  rafId = requestAnimationFrame(frame);

  return {
    resize,
    triggerTransition,
    triggerApproveEffect,
    triggerNewStickyNote,
    triggerAmbientBubble,
    setDragTicket,
    updateDragClientPos,
    clearDrag,
    destroy() {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('click', handleClick);
    },
  };
}
