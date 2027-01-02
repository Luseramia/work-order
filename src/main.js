import { indexReviews } from './pr-reviews.js';
import { createAudioController, createStudioEngine } from './studio-canvas.js';
import snapshot from './tasks.json';

const API_BASE = import.meta.env.VITE_API_BASE ?? '';
const ASSIGNEE = import.meta.env.VITE_ASSIGNEE ?? 'ต้าต้า';
const CODING_LIMIT = 2;
const STORAGE_KEY = 'work_order_studio_v25_state';
const DEPLOYED_BASE = 128;

const WEATHERS = [
  { id: 'rain', label: 'Rainy Night', sideLabel: 'WEATHER: RAIN / NIGHT' },
  { id: 'dusk', label: 'Golden Dusk', sideLabel: 'WEATHER: GOLDEN DUSK' },
  { id: 'morning', label: 'Morning Mist', sideLabel: 'WEATHER: MORNING MIST' },
];

const TEAM = [
  { id: 'nina', name: 'Nina', role: 'Product Planner', zone: 'backlog', shirt: '#d99b38' },
  { id: 'ken', name: 'Ken', role: 'Backend Dev', zone: 'in_progress', shirt: '#3b82f6' },
  { id: 'may', name: 'May', role: 'Frontend Dev', zone: 'in_progress', shirt: '#8b5cf6' },
  { id: 'toby', name: 'Toby', role: 'Fullstack Dev', zone: 'in_progress', shirt: '#2f9e66' },
  { id: 'sam', name: 'Sam', role: 'API Engineer', zone: 'in_progress', shirt: '#475569' },
  { id: 'alex', name: 'Alex', role: 'Staff Reviewer', zone: 'pr_review', shirt: '#0d9488' },
  { id: 'grace', name: 'Grace', role: 'QA Lead', zone: 'pr_review', shirt: '#e11d48' },
  { id: 'devon', name: 'Devon', role: 'Security Review', zone: 'pr_review', shirt: '#d97706' },
  { id: 'leo', name: 'Leo', role: 'DevOps Engineer', zone: 'deployed', shirt: '#0ea5e9' },
];

const STATUS_LABELS = {
  backlog: 'BACKLOG',
  in_progress: 'IN PROGRESS',
  pr_review: 'PR REVIEW',
  deployed: 'DEPLOYED',
};

const ICONS = {
  flame: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.7 2.3c.3 3.1-1.1 5.1-2.6 6.8-.9 1-1.6 2-1.8 3.2-.6-.6-1-1.5-1.1-2.5C5.5 11.4 4.5 13.7 4.5 16c0 3.9 3.4 6.5 7.5 6.5s7.5-2.6 7.5-6.6c0-4.4-2.8-7.7-4.5-9.8-.6-.8-1.5-2.3-2.3-3.8z"/></svg>`,
  checkSquare: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8.5 12 2.4 2.4 4.8-5"/></svg>`,
  gitPr: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M6 8.5v7M13 6h2.5a2.5 2.5 0 0 1 2.5 2.5v7"/><path d="m14.5 3.8-2.3 2.2 2.3 2.2"/></svg>`,
  rocket: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>`,
  cloudRain: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.5 15h11a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.7 5.8 4.5 4.5 0 0 0 6.5 15zm1.5 3-1 3m5-3-1 3m5-3-1 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  sunDusk: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v3M5 10l2 1.5M19 10l-2 1.5M3 17h18M7 17a5 5 0 0 1 10 0"/></svg>`,
  sunMorning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>`,
  volumeOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14"/></svg>`,
  volumeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`,
  board: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/></svg>`,
  metrics: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5M4 19h16"/><path d="m7 15 4-4 3 2.5L20 7"/></svg>`,
  team: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.2"/><path d="M17.5 14c2.1.4 3.5 2 3.5 4.2"/></svg>`,
  sliders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="#15202e"/><circle cx="15" cy="12" r="2" fill="#15202e"/><circle cx="10" cy="18" r="2" fill="#15202e"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
};

const state = {
  live: false,
  asOf: snapshot.asOf,
  tickets: [],
  reviews: indexReviews(null),
  deployedBonus: 0,
  weatherIdx: 0,
  activeView: 'studio',
  filter: 'all',
  filterOpen: false,
  search: '',
  selectedTicketId: null,
  highlightedZone: null,
  autoSim: true,
  audioEnabled: false,
  nextLocalNum: 260,
  logs: [],
  overrides: {}, // id -> { status, progress, reviewers, assignee }
  customTickets: [],
};

let studioEngine = null;
const audio = createAudioController();
let simTimer = null;

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (typeof saved.weatherIdx === 'number') state.weatherIdx = saved.weatherIdx % WEATHERS.length;
    if (typeof saved.deployedBonus === 'number') state.deployedBonus = saved.deployedBonus;
    if (typeof saved.autoSim === 'boolean') state.autoSim = saved.autoSim;
    if (typeof saved.nextLocalNum === 'number') state.nextLocalNum = saved.nextLocalNum;
    if (saved.overrides && typeof saved.overrides === 'object') state.overrides = saved.overrides;
    if (Array.isArray(saved.customTickets)) state.customTickets = saved.customTickets;
  } catch {
    // Ignore storage errors
  }
}

function savePrefs() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        weatherIdx: state.weatherIdx,
        deployedBonus: state.deployedBonus,
        autoSim: state.autoSim,
        nextLocalNum: state.nextLocalNum,
        overrides: state.overrides,
        customTickets: state.customTickets,
      }),
    );
  } catch {
    // Ignore storage errors
  }
}

function addLog(msg) {
  const ts = new Date().toTimeString().slice(0, 8);
  state.logs.unshift(`[${ts}] ${msg}`);
  if (state.logs.length > 40) state.logs.pop();
  const el = document.getElementById('sub-status-text');
  if (el) el.textContent = msg;
}

const daysLate = (iso) => {
  if (!iso) return 0;
  return Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(`${iso}T00:00`).getTime()) / 86400000);
};

async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
    ...options,
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.json();
}

function makeSnapshotBoard() {
  const jira = snapshot.tasks
    .filter((t) => !t.parent)
    .map((t) => ({
      key: t.key,
      summary: t.title,
      status: t.status,
      dueDate: t.due,
      url: snapshot.jiraUrl + t.key,
      labels: [],
    }));
  return { asOf: snapshot.asOf, jira, tasks: [], prReviews: null, live: false };
}

async function loadBoard() {
  try {
    const qs = new URLSearchParams({ assignee: ASSIGNEE });
    const data = await api(`/api/work-order/board?${qs}`);
    return { ...data, live: true };
  } catch {
    return makeSnapshotBoard();
  }
}

function mapJiraStatusToZone(jiraStatus) {
  const s = (jiraStatus || '').toLowerCase();
  if (s === 'in progress' || s === 'uat fail' || s === 'smoke test fail') return 'in_progress';
  if (s === 'smoke test' || s === 'uat') return 'pr_review';
  if (s === 'ready to deploy' || s === 'closed' || s === 'done') return 'deployed';
  return 'backlog';
}

function mapTaskStatusToZone(taskStatus) {
  if (taskStatus === 'doing') return 'in_progress';
  if (taskStatus === 'check') return 'pr_review';
  if (taskStatus === 'done') return 'deployed';
  return 'backlog';
}

function pickAssignee(seed, zone) {
  const pool = TEAM.filter((m) => m.zone === zone);
  const src = pool.length ? pool : TEAM;
  let hash = 0;
  const s = String(seed || '');
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  return src[hash % src.length].name;
}

function derivePriority(zone, jiraStatus, dueDate) {
  const s = (jiraStatus || '').toLowerCase();
  if (s.includes('fail') || (dueDate && daysLate(dueDate) > 14)) return 'High';
  if (zone === 'in_progress' || zone === 'pr_review') return 'Medium';
  return 'Low';
}

function buildTickets(board) {
  const jiraMap = new Map((board.jira ?? []).map((issue) => [issue.key, issue]));
  const usedKeys = new Set();
  const items = [];

  // 1. Custom locally created tickets first
  for (const ct of state.customTickets) {
    items.push({ ...ct });
  }

  // 2. Real work-order tasks from /api/work-order/board
  for (const task of board.tasks ?? []) {
    const issue = task.jiraKey ? jiraMap.get(task.jiraKey) : null;
    if (task.jiraKey) usedKeys.add(task.jiraKey);
    const id = `wo-${task.id}`;
    const zone = mapTaskStatusToZone(task.status);
    const dueDate = task.dueDate || issue?.dueDate || null;
    const prs = task.jiraKey ? state.reviews.byKey.get(task.jiraKey) ?? [] : [];
    const base = {
      id,
      key: task.jiraKey || `#WO-${task.id}`,
      jiraKey: task.jiraKey || null,
      jiraUrl: task.jiraKey ? snapshot.jiraUrl + task.jiraKey : null,
      title: task.title || issue?.summary || task.jiraKey || 'Untitled Work Order',
      note: task.note || null,
      jiraStatus: issue?.status || task.status,
      status: zone,
      priority: prs.some((p) => p.state === 'needs_fix') ? 'High' : derivePriority(zone, issue?.status, dueDate),
      assignee: pickAssignee(id, zone),
      progress: zone === 'in_progress' ? 62 : zone === 'backlog' ? 0 : 100,
      reviewers: zone === 'deployed' ? '2/2' : zone === 'pr_review' ? '1/2' : '0/2',
      dueDate,
      prs,
      isCodingWip: task.status === 'doing',
    };
    items.push(applyOverride(base));
  }

  // 3. Remaining Jira cards from /board or snapshot
  for (const issue of board.jira ?? []) {
    if (usedKeys.has(issue.key)) continue;
    const zone = mapJiraStatusToZone(issue.status);
    const prs = state.reviews.byKey.get(issue.key) ?? [];
    const id = `jira-${issue.key}`;
    const effectiveZone = prs.some((p) => p.state === 'needs_fix') && zone === 'backlog' ? 'pr_review' : zone;
    const base = {
      id,
      key: issue.key,
      jiraKey: issue.key,
      jiraUrl: issue.url || snapshot.jiraUrl + issue.key,
      title: issue.summary,
      note: null,
      jiraStatus: issue.status,
      status: effectiveZone,
      priority: prs.some((p) => p.state === 'needs_fix') ? 'High' : derivePriority(effectiveZone, issue.status, issue.dueDate),
      assignee: pickAssignee(issue.key, effectiveZone),
      progress: effectiveZone === 'in_progress' ? 58 + ((issue.key.charCodeAt(issue.key.length - 1) * 7) % 28) : effectiveZone === 'backlog' ? 0 : 100,
      reviewers: effectiveZone === 'deployed' ? '2/2' : effectiveZone === 'pr_review' ? '1/2' : '0/2',
      dueDate: issue.dueDate || null,
      prs,
      isCodingWip: issue.status === 'In Progress',
    };
    items.push(applyOverride(base));
  }

  return sortForStudioDisplay(items);
}

function applyOverride(ticket) {
  const ov = state.overrides[ticket.id];
  if (!ov) return ticket;
  return { ...ticket, ...ov };
}

function sortForStudioDisplay(items) {
  // Put one item from each status at the top so the resting sidebar immediately mirrors all 4 workflow stages
  const buckets = {
    in_progress: items.filter((t) => t.status === 'in_progress'),
    pr_review: items.filter((t) => t.status === 'pr_review'),
    backlog: items.filter((t) => t.status === 'backlog'),
    deployed: items.filter((t) => t.status === 'deployed'),
  };
  const order = ['in_progress', 'pr_review', 'backlog', 'deployed'];
  const result = [];
  let added = true;
  let round = 0;
  while (added) {
    added = false;
    for (const z of order) {
      if (round < buckets[z].length) {
        result.push(buckets[z][round]);
        added = true;
      }
    }
    round++;
  }
  return result;
}

function getZoneCounts() {
  const counts = { backlog: 0, in_progress: 0, pr_review: 0, deployed: 0 };
  for (const t of state.tickets) {
    if (counts[t.status] !== undefined) counts[t.status]++;
  }
  return counts;
}

function getPendingPrCount() {
  const counts = getZoneCounts();
  return Math.max(counts.pr_review, state.reviews.todo.length);
}

function getDeployedTotal() {
  return DEPLOYED_BASE + state.deployedBonus;
}

function getTeamMember(name) {
  return TEAM.find((m) => m.name === name) ?? TEAM[1];
}

function renderPrChipsHtml(prs) {
  if (!prs || !prs.length) return '';
  return `<div class="pr-chips-row">${prs
    .map((pr) => {
      const label = `PR ${pr.repoLabel} #${pr.number}`;
      if (pr.state === 'needs_fix') return `<a class="pr-chip pr-fix" href="${esc(pr.commentUrl ?? pr.url)}" target="_blank" rel="noreferrer">${esc(label)} fix</a>`;
      if (pr.state === 'waiting_review') return `<a class="pr-chip pr-wait" href="${esc(pr.url)}" target="_blank" rel="noreferrer">${esc(label)} wait</a>`;
      if (pr.state === 'clear') return `<a class="pr-chip pr-clear" href="${esc(pr.url)}" target="_blank" rel="noreferrer">${esc(label)} ok</a>`;
      return `<a class="pr-chip pr" href="${esc(pr.url)}" target="_blank" rel="noreferrer">${esc(label)}</a>`;
    })
    .join('')}</div>`;
}

function ticketCardHtml(t, compact = false) {
  const member = getTeamMember(t.assignee);
  const prioClass = (t.priority || 'Low').toLowerCase();
  const keyHtml = t.jiraUrl
    ? `<a href="${esc(t.jiraUrl)}" target="_blank" rel="noreferrer" data-stop-select="1">${esc(t.key)}</a>`
    : esc(t.key);

  let bodyHtml = '';
  if (t.status === 'in_progress') {
    bodyHtml = `
      <div class="t-row">
        <div class="t-assignee">
          <span>Assignee:</span>
          <span class="mini-avatar" style="background:${member.shirt}" title="${esc(member.name)}">${esc(member.name[0])}</span>
        </div>
        <span class="prio-badge ${prioClass}">${esc(t.priority)}</span>
      </div>
      <div class="t-progress-row">
        <span>Code Progress:</span>
        <div class="progress-track"><div class="progress-fill" style="width:${Math.round(t.progress)}%"></div></div>
      </div>
      ${compact ? '' : `<div class="t-actions"><button type="button" class="card-action-btn subtle" data-action="move" data-id="${esc(t.id)}" data-target="pr_review">Send to PR</button></div>`}
    `;
  } else if (t.status === 'pr_review') {
    bodyHtml = `
      <div class="t-actions">
        <button type="button" class="card-action-btn" data-action="move" data-id="${esc(t.id)}" data-target="deployed">Approve PR</button>
        ${compact ? '' : `<button type="button" class="card-action-btn subtle" data-action="move" data-id="${esc(t.id)}" data-target="in_progress">Changes</button>`}
      </div>
      <div class="t-foot-note">Reviewers: ${esc(t.reviewers)}</div>
    `;
  } else if (t.status === 'backlog') {
    bodyHtml = `
      <div class="t-row">
        <span>Priority:</span>
        <span class="prio-badge ${prioClass}">${esc(t.priority)}</span>
      </div>
      ${compact ? '' : `<div class="t-actions"><button type="button" class="card-action-btn subtle" data-action="move" data-id="${esc(t.id)}" data-target="in_progress">Start Dev</button></div>`}
    `;
  } else {
    bodyHtml = `<div class="t-deployed-ok">Successful // v2.5.0</div>`;
  }

  return `
    <article class="ticket-card${t.id === state.selectedTicketId ? ' selected' : ''}" draggable="${compact ? 'false' : 'true'}" data-drag-id="${esc(t.id)}" data-select-id="${esc(t.id)}" data-zone="${esc(t.status)}">
      <div class="t-top">
        <span class="t-key">${keyHtml}</span>
        <span class="status-badge ${esc(t.status)}">${STATUS_LABELS[t.status] ?? t.status}</span>
      </div>
      <h3 class="t-title" title="${esc(t.title)}">${esc(t.title)}</h3>
      ${renderPrChipsHtml(t.prs)}
      ${bodyHtml}
    </article>
  `;
}

function getFilteredTickets() {
  const q = state.search.trim().toLowerCase();
  return state.tickets.filter((t) => {
    if (state.filter !== 'all' && t.status !== state.filter) return false;
    if (q) {
      const hay = `${t.key} ${t.title} ${t.assignee} ${t.jiraStatus || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function weatherIconSvg(id) {
  if (id === 'dusk') return ICONS.sunDusk;
  if (id === 'morning') return ICONS.sunMorning;
  return ICONS.cloudRain;
}

function renderShell() {
  const app = document.querySelector('#app');
  app.innerHTML = `
    <div class="studio-app">
      <header class="top-header">
        <div class="brand-group">
          <h1 class="brand-title">WORK ORDER STUDIO</h1>
          <span class="version-pill">v2.5.0</span>
          <span id="source-dot" class="data-source-dot" title="Data source status"></span>
        </div>

        <div class="header-right">
          <div class="stats-strip">
            <span class="stat-item is-sprint">${ICONS.flame} Sprint 14</span>
            <span class="stat-item">${ICONS.checkSquare} Tasks: <strong id="hdr-tasks">0</strong></span>
            <span class="stat-item">${ICONS.gitPr} PRs: <strong id="hdr-prs">0 Pending</strong></span>
            <span class="stat-item">${ICONS.rocket} Deployed: <strong id="hdr-deployed">128</strong></span>
            <span class="stat-item">${ICONS.clock} Uptime: <strong>99.9%</strong></span>
          </div>

          <button id="hdr-weather-btn" type="button" class="hdr-btn" title="Cycle studio weather">
            <span id="hdr-weather-icon">${ICONS.cloudRain}</span>
            <span id="hdr-weather-label">Rainy Night</span>
          </button>

          <button id="hdr-audio-btn" type="button" class="hdr-btn audio-btn" title="Toggle rain ambience & 16-bit SFX" aria-label="Toggle audio">
            <span id="hdr-audio-icon">${ICONS.volumeOff}</span>
          </button>
        </div>
      </header>

      <nav class="sub-nav">
        <div class="nav-tabs" role="tablist">
          <button type="button" class="nav-tab active" data-view="studio">${ICONS.menu}<span>Studio View</span></button>
          <button type="button" class="nav-tab" data-view="board">${ICONS.board}<span>Board</span></button>
          <button type="button" class="nav-tab" data-view="metrics">${ICONS.metrics}<span>Metrics</span></button>
          <button type="button" class="nav-tab" data-view="team">${ICONS.team}<span>Team</span></button>
        </div>
        <div class="sub-status">
          <span id="sub-status-text">Loft Studio Online • Click signs, espresso bar, or cat</span>
        </div>
      </nav>

      <div class="workspace">
        <main class="stage">
          <section id="view-studio" class="stage-view active">
            <canvas id="studio-canvas"></canvas>
            <div id="canvas-tooltip" class="canvas-tooltip"></div>
          </section>

          <section id="view-board" class="stage-view">
            <div class="view-scroll px-scroll">
              <div id="board-grid" class="board-grid"></div>
            </div>
          </section>

          <section id="view-metrics" class="stage-view">
            <div class="view-scroll px-scroll">
              <div id="metrics-wrap" class="metrics-wrap"></div>
            </div>
          </section>

          <section id="view-team" class="stage-view">
            <div class="view-scroll px-scroll">
              <div id="team-wrap" class="team-wrap"></div>
            </div>
          </section>
        </main>

        <aside class="sidebar">
          <div class="sidebar-top">
            <div class="sidebar-head">
              <h2 class="sidebar-title">Work Order Tickets</h2>
              <button id="toggle-filters-btn" type="button" class="icon-btn" title="Filter tickets" aria-label="Toggle ticket filters">
                ${ICONS.sliders}
              </button>
            </div>

            <div class="search-wrap">
              ${ICONS.search}
              <input id="search-tickets" type="text" class="search-input" placeholder="Search tickets..." />
            </div>

            <div id="filter-drawer" class="filter-drawer">
              <div class="filter-pills">
                <button type="button" class="filter-pill active" data-filter="all">All</button>
                <button type="button" class="filter-pill" data-filter="backlog">Backlog</button>
                <button type="button" class="filter-pill" data-filter="in_progress">In Progress</button>
                <button type="button" class="filter-pill" data-filter="pr_review">PR Review</button>
                <button type="button" class="filter-pill" data-filter="deployed">Deployed</button>
              </div>
              <div class="filter-meta-row">
                <span id="filter-count-text">0 shown</span>
                <button id="open-reset-btn" type="button" class="reset-link">↺ Reset Demo Overrides</button>
              </div>
            </div>
          </div>

          <div id="ticket-list" class="ticket-list px-scroll"></div>

          <div class="sidebar-footer">
            <button id="new-ticket-btn" type="button" class="side-btn">${ICONS.plus}<span>New Ticket</span></button>
            <button id="autosim-btn" type="button" class="side-btn">
              <span>Auto-Simulation <span id="autosim-state" class="sim-state is-on">[ON]</span></span>
            </button>
            <button id="side-weather-btn" type="button" class="side-btn">
              <span id="side-weather-icon">${ICONS.cloudRain}</span>
              <span id="side-weather-label">WEATHER: RAIN / NIGHT</span>
            </button>
          </div>
        </aside>
      </div>
    </div>

    <!-- Create Ticket Modal -->
    <div id="create-modal" class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal-box">
        <div class="modal-head">
          <h3 class="modal-title">+ New Work Order Ticket</h3>
          <button type="button" class="modal-close" data-close="create-modal">&times;</button>
        </div>
        <form id="create-form" class="modal-form">
          <div class="field">
            <label for="in-title">Ticket Title</label>
            <input id="in-title" type="text" required placeholder="e.g. Implement Rate Limiter Middleware" />
          </div>
          <div class="field-row">
            <div class="field">
              <label for="in-priority">Priority</label>
              <select id="in-priority">
                <option value="High">High</option>
                <option value="Medium" selected>Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div class="field">
              <label for="in-assignee">Assignee</label>
              <select id="in-assignee">
                ${TEAM.map((m) => `<option value="${esc(m.name)}">${esc(m.name)} (${esc(m.role)})</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="side-btn" data-close="create-modal">Cancel</button>
            <button type="submit" class="side-btn primary">Create Ticket</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Reset Modal -->
    <div id="reset-modal" class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal-box">
        <div class="modal-head">
          <h3 class="modal-title" style="color:var(--red)">Reset Local Changes?</h3>
          <button type="button" class="modal-close" data-close="reset-modal">&times;</button>
        </div>
        <p class="modal-text">This clears locally approved PR overrides, custom tickets, deployed counter bonus, and weather preference.</p>
        <div class="modal-actions">
          <button type="button" class="side-btn" data-close="reset-modal">Cancel</button>
          <button id="confirm-reset-btn" type="button" class="side-btn danger">Reset</button>
        </div>
      </div>
    </div>
  `;
}

function renderHeaderStats() {
  const prPending = getPendingPrCount();
  document.getElementById('hdr-tasks').textContent = String(state.tickets.length);
  document.getElementById('hdr-prs').textContent = `${prPending} Pending`;
  document.getElementById('hdr-deployed').textContent = String(getDeployedTotal());

  const dot = document.getElementById('source-dot');
  dot.classList.toggle('is-snapshot', !state.live);
  dot.title = state.live
    ? `Live API connected (${state.asOf})`
    : `Snapshot fallback (${state.asOf})`;

  const w = WEATHERS[state.weatherIdx];
  document.getElementById('hdr-weather-icon').innerHTML = weatherIconSvg(w.id);
  document.getElementById('hdr-weather-label').textContent = w.label;
  document.getElementById('side-weather-icon').innerHTML = weatherIconSvg(w.id);
  document.getElementById('side-weather-label').textContent = w.sideLabel;

  const simEl = document.getElementById('autosim-state');
  simEl.textContent = state.autoSim ? '[ON]' : '[OFF]';
  simEl.classList.toggle('is-on', state.autoSim);
  simEl.classList.toggle('is-off', !state.autoSim);

  const audioBtn = document.getElementById('hdr-audio-btn');
  audioBtn.classList.toggle('is-on', state.audioEnabled);
  document.getElementById('hdr-audio-icon').innerHTML = state.audioEnabled ? ICONS.volumeOn : ICONS.volumeOff;
}

function renderSidebar() {
  const filtered = getFilteredTickets();
  document.getElementById('filter-count-text').textContent = `${filtered.length} / ${state.tickets.length} shown`;

  document.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === state.filter);
  });

  const listEl = document.getElementById('ticket-list');
  listEl.innerHTML = filtered.length
    ? filtered.map((t) => ticketCardHtml(t, false)).join('')
    : `<div class="empty-msg">No matching tickets</div>`;
}

function renderBoard() {
  const grid = document.getElementById('board-grid');
  const cols = [
    { id: 'backlog', title: 'BACKLOG' },
    { id: 'in_progress', title: 'IN PROGRESS' },
    { id: 'pr_review', title: 'PR REVIEW' },
    { id: 'deployed', title: 'DEPLOYED' },
  ];
  grid.innerHTML = cols
    .map((col) => {
      const items = state.tickets.filter((t) => t.status === col.id);
      return `
        <div class="board-col">
          <div class="board-col-head">
            <span class="board-col-title ${col.id}">${col.title}</span>
            <span class="board-col-count">${items.length}</span>
          </div>
          <div class="board-col-body">
            ${items.length ? items.map((t) => ticketCardHtml(t, true)).join('') : `<div class="empty-msg">Empty</div>`}
          </div>
        </div>
      `;
    })
    .join('');
}

function renderMetrics() {
  const counts = getZoneCounts();
  const total = Math.max(1, state.tickets.length);
  const codingCount = state.tickets.filter((t) => t.isCodingWip && t.status === 'in_progress').length;
  const wrap = document.getElementById('metrics-wrap');

  const rows = [
    ['backlog', 'BACKLOG', counts.backlog],
    ['in_progress', 'IN PROGRESS', counts.in_progress],
    ['pr_review', 'PR REVIEW', counts.pr_review],
    ['deployed', 'DEPLOYED', counts.deployed],
  ];

  wrap.innerHTML = `
    <div class="kpi-grid">
      <div class="panel-box">
        <div class="kpi-label">Total Tickets</div>
        <div class="kpi-value">${state.tickets.length}</div>
      </div>
      <div class="panel-box">
        <div class="kpi-label">Coding WIP (Limit ${CODING_LIMIT})</div>
        <div class="kpi-value ${codingCount > CODING_LIMIT ? 'red' : 'cyan'}">${codingCount}/${CODING_LIMIT}</div>
      </div>
      <div class="panel-box">
        <div class="kpi-label">PR Pending</div>
        <div class="kpi-value amber">${getPendingPrCount()}</div>
      </div>
      <div class="panel-box">
        <div class="kpi-label">Total Deployed</div>
        <div class="kpi-value green">${getDeployedTotal()}</div>
      </div>
    </div>

    <div class="panel-box">
      <div class="panel-head">
        <h3 class="panel-title">Workflow Stage Distribution</h3>
        <span class="version-pill">${state.live ? 'LIVE API' : 'SNAPSHOT'}</span>
      </div>
      <div class="bar-list">
        ${rows
          .map(([cls, label, n]) => {
            const pct = Math.round((n / total) * 100);
            return `
              <div class="bar-row">
                <div class="bar-meta"><span>${label}</span><span>${n} (${pct}%)</span></div>
                <div class="bar-track"><div class="bar-fill ${cls}" style="width:${pct}%"></div></div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>

    <div class="panel-box">
      <div class="panel-head">
        <h3 class="panel-title">Studio Activity Log</h3>
      </div>
      <div class="log-list px-scroll">
        ${state.logs.map((line) => `<div>${esc(line)}</div>`).join('')}
      </div>
    </div>
  `;
}

function renderTeam() {
  const wrap = document.getElementById('team-wrap');
  wrap.innerHTML = `
    <div class="panel-head">
      <h3 class="panel-title">Loft Studio Team Roster (${TEAM.length} Members)</h3>
      <span class="t-deployed-ok">ALL ONLINE</span>
    </div>
    <div class="team-grid">
      ${TEAM.map((m) => {
        const assigned = state.tickets.find((t) => t.assignee === m.name && t.status !== 'deployed');
        return `
          <div class="team-card">
            <div class="team-avatar" style="background:${m.shirt}">${esc(m.name[0])}</div>
            <div class="team-info">
              <div class="team-name-row">
                <span class="team-name">${esc(m.name)}</span>
                <span class="team-role">${esc(m.role)}</span>
              </div>
              <div class="team-task">${assigned ? `Working on ${esc(assigned.key)}` : `Zone: ${esc(STATUS_LABELS[m.zone])}`}</div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderAll() {
  renderHeaderStats();
  renderSidebar();
  if (state.activeView === 'board') renderBoard();
  if (state.activeView === 'metrics') renderMetrics();
  if (state.activeView === 'team') renderTeam();
}

function switchView(view) {
  state.activeView = view;
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
  document.querySelectorAll('.stage-view').forEach((el) => {
    el.classList.toggle('active', el.id === `view-${view}`);
  });
  if (view === 'studio') studioEngine?.resize();
  renderAll();
}

function cycleWeather() {
  state.weatherIdx = (state.weatherIdx + 1) % WEATHERS.length;
  const w = WEATHERS[state.weatherIdx];
  audio.setWeather(w.id);
  audio.play('blip');
  addLog(`Weather changed to ${w.label}.`);
  savePrefs();
  renderHeaderStats();
}

function toggleAudio() {
  state.audioEnabled = !state.audioEnabled;
  audio.setEnabled(state.audioEnabled);
  audio.setWeather(WEATHERS[state.weatherIdx].id);
  renderHeaderStats();
}

function toggleAutoSim() {
  state.autoSim = !state.autoSim;
  audio.play('blip');
  addLog(`Auto-simulation turned ${state.autoSim ? 'ON' : 'OFF'}.`);
  savePrefs();
  renderHeaderStats();
}

function moveTicket(id, targetStatus) {
  const t = state.tickets.find((item) => item.id === id);
  if (!t || t.status === targetStatus) return;

  const from = t.status;
  t.status = targetStatus;
  t.progress = targetStatus === 'in_progress' ? Math.max(25, Math.min(85, t.progress || 35)) : targetStatus === 'backlog' ? 0 : 100;
  t.reviewers = targetStatus === 'deployed' ? '2/2' : targetStatus === 'pr_review' ? '1/2' : '0/2';

  if (from === 'pr_review' && targetStatus === 'deployed') {
    state.deployedBonus++;
    studioEngine?.triggerApproveEffect(t.key);
    addLog(`Approved PR & deployed ${t.key} to Production! (Total: ${getDeployedTotal()})`);
  } else {
    studioEngine?.triggerTransition(from, targetStatus, t.key);
    addLog(`Moved ${t.key} from ${STATUS_LABELS[from]} to ${STATUS_LABELS[targetStatus]}.`);
  }

  if (t.id.startsWith('custom-')) {
    const ct = state.customTickets.find((item) => item.id === t.id);
    if (ct) {
      ct.status = t.status;
      ct.progress = t.progress;
      ct.reviewers = t.reviewers;
    }
  } else {
    state.overrides[t.id] = {
      status: t.status,
      progress: t.progress,
      reviewers: t.reviewers,
    };
  }

  state.highlightedZone = targetStatus;
  state.selectedTicketId = t.id;
  savePrefs();
  renderAll();
}

function startAutoSimLoop() {
  if (simTimer) clearInterval(simTimer);
  simTimer = setInterval(() => {
    if (!state.autoSim) return;
    let changed = false;
    for (const t of state.tickets) {
      if (t.status === 'in_progress') {
        t.progress = t.progress >= 94 ? 32 : t.progress + 3;
        changed = true;
      }
    }
    if (changed && state.activeView === 'studio') {
      renderSidebar();
    }
  }, 2400);
}

function openModal(id) {
  document.getElementById(id)?.classList.add('open');
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
}

function bindEvents() {
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('hdr-weather-btn').addEventListener('click', cycleWeather);
  document.getElementById('side-weather-btn').addEventListener('click', cycleWeather);
  document.getElementById('hdr-audio-btn').addEventListener('click', toggleAudio);
  document.getElementById('autosim-btn').addEventListener('click', toggleAutoSim);

  document.getElementById('toggle-filters-btn').addEventListener('click', (e) => {
    state.filterOpen = !state.filterOpen;
    e.currentTarget.classList.toggle('active', state.filterOpen);
    document.getElementById('filter-drawer').classList.toggle('open', state.filterOpen);
  });

  document.getElementById('search-tickets').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderSidebar();
  });

  document.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filter = btn.dataset.filter;
      renderSidebar();
    });
  });

  document.getElementById('new-ticket-btn').addEventListener('click', () => {
    document.getElementById('in-title').value = '';
    openModal('create-modal');
    setTimeout(() => document.getElementById('in-title').focus(), 20);
  });

  document.getElementById('open-reset-btn').addEventListener('click', () => openModal('reset-modal'));

  document.getElementById('confirm-reset-btn').addEventListener('click', async () => {
    closeModal('reset-modal');
    localStorage.removeItem(STORAGE_KEY);
    state.overrides = {};
    state.customTickets = [];
    state.deployedBonus = 0;
    state.weatherIdx = 0;
    state.autoSim = true;
    state.filter = 'all';
    state.search = '';
    document.getElementById('search-tickets').value = '';
    const board = await loadBoard();
    state.live = board.live;
    state.asOf = board.asOf;
    state.reviews = indexReviews(board.prReviews);
    state.tickets = buildTickets(board);
    state.selectedTicketId = state.tickets[0]?.id ?? null;
    addLog('Local studio overrides reset.');
    renderAll();
  });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  document.querySelectorAll('.modal-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) bd.classList.remove('open');
    });
  });

  document.getElementById('create-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById('in-title').value.trim();
    const priority = document.getElementById('in-priority').value;
    const assignee = document.getElementById('in-assignee').value;
    if (!title) return;

    const key = `#WO-${state.nextLocalNum++}`;
    const ticket = {
      id: `custom-${Date.now()}`,
      key,
      jiraKey: null,
      jiraUrl: null,
      title,
      note: null,
      jiraStatus: 'Backlog',
      status: 'backlog',
      priority,
      assignee,
      progress: 0,
      reviewers: '0/2',
      dueDate: null,
      prs: [],
      isCodingWip: false,
    };

    state.customTickets.unshift(ticket);
    state.tickets.unshift(ticket);
    state.selectedTicketId = ticket.id;
    state.highlightedZone = 'backlog';
    closeModal('create-modal');
    audio.play('blip');
    studioEngine?.triggerNewStickyNote(key, priority);
    addLog(`Created ${key} (${priority}) in Backlog.`);
    savePrefs();
    renderAll();
  });

  // Drag-and-drop sidebar tickets directly onto studio zones
  let draggedTicketId = null;
  document.addEventListener('dragstart', (e) => {
    const card = e.target.closest('[data-drag-id]');
    if (!card) return;
    const t = state.tickets.find((item) => item.id === card.dataset.dragId);
    if (!t) return;
    draggedTicketId = t.id;
    card.classList.add('is-dragging');
    e.dataTransfer?.setData('text/plain', t.id);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
    studioEngine?.setDragTicket({ id: t.id, key: t.key, fromStatus: t.status });
  });

  document.addEventListener('dragend', () => {
    document.querySelectorAll('.ticket-card.is-dragging').forEach((el) => el.classList.remove('is-dragging'));
    draggedTicketId = null;
    studioEngine?.clearDrag();
  });

  const canvasEl = document.getElementById('studio-canvas');
  canvasEl.addEventListener('dragover', (e) => {
    if (!draggedTicketId) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    studioEngine?.updateDragClientPos(e.clientX, e.clientY);
  });

  canvasEl.addEventListener('dragleave', () => {
    studioEngine?.updateDragClientPos(-9999, -9999);
  });

  canvasEl.addEventListener('drop', (e) => {
    if (!draggedTicketId) return;
    e.preventDefault();
    const targetZone = studioEngine?.updateDragClientPos(e.clientX, e.clientY);
    const id = draggedTicketId;
    draggedTicketId = null;
    studioEngine?.clearDrag();
    if (targetZone) {
      moveTicket(id, targetZone);
    }
  });

  // Delegated click handler for ticket cards & actions in sidebar + board
  document.addEventListener('click', (e) => {
    const stop = e.target.closest('[data-stop-select]');
    if (stop) return;

    const actionBtn = e.target.closest('[data-action="move"]');
    if (actionBtn) {
      e.stopPropagation();
      moveTicket(actionBtn.dataset.id, actionBtn.dataset.target);
      return;
    }

    const card = e.target.closest('[data-select-id]');
    if (card) {
      state.selectedTicketId = card.dataset.selectId;
      state.highlightedZone = card.dataset.zone;
      renderSidebar();
    }
  });
}

async function init() {
  loadPrefs();
  renderShell();
  bindEvents();

  // Render snapshot immediately so there is zero blank/zero-count flash on first paint
  const initialBoard = makeSnapshotBoard();
  state.live = false;
  state.asOf = initialBoard.asOf;
  state.reviews = indexReviews(initialBoard.prReviews);
  state.tickets = buildTickets(initialBoard);
  state.selectedTicketId = null;

  studioEngine = createStudioEngine({
    canvas: document.getElementById('studio-canvas'),
    tooltipEl: document.getElementById('canvas-tooltip'),
    audio,
    getState: () => {
      const counts = getZoneCounts();
      const sampleTickets = {};
      for (const z of ['backlog', 'in_progress', 'pr_review', 'deployed']) {
        const hit = state.tickets.find((t) => t.status === z);
        if (hit) sampleTickets[z] = hit.key;
      }
      const codingCount = state.tickets.filter((t) => t.isCodingWip && t.status === 'in_progress').length;
      const failCount = state.tickets.filter(
        (t) =>
          t.status === 'in_progress' &&
          ((t.jiraStatus || '').toLowerCase().includes('fail') || t.prs?.some((p) => p.state === 'needs_fix')),
      ).length;
      return {
        weatherId: WEATHERS[state.weatherIdx].id,
        autoSim: state.autoSim,
        prPendingCount: getPendingPrCount(),
        deployedTotal: getDeployedTotal(),
        codingWipOver: codingCount > CODING_LIMIT,
        failCount,
        highlightedZone: state.highlightedZone,
        filter: state.filter,
        counts,
        sampleTickets,
      };
    },
    onZoneClick: (zoneId) => {
      state.filter = state.filter === zoneId ? 'all' : zoneId;
      state.highlightedZone = state.filter === 'all' ? null : zoneId;
      if (!state.filterOpen && state.filter !== 'all') {
        state.filterOpen = true;
        document.getElementById('toggle-filters-btn').classList.add('active');
        document.getElementById('filter-drawer').classList.add('open');
      }
      addLog(state.filter === 'all' ? 'Cleared zone filter.' : `Filtered tickets to ${STATUS_LABELS[zoneId]}.`);
      renderSidebar();
    },
    onWhiteboardClick: () => {
      document.getElementById('in-title').value = '';
      openModal('create-modal');
      setTimeout(() => document.getElementById('in-title').focus(), 20);
    },
    onPizzaBoost: () => {
      let boosted = 0;
      for (const t of state.tickets) {
        if (t.status === 'in_progress') {
          t.progress = Math.min(99, t.progress + 10);
          boosted++;
          if (!t.id.startsWith('custom-')) {
            state.overrides[t.id] = { ...(state.overrides[t.id] || {}), status: t.status, progress: t.progress, reviewers: t.reviewers };
          }
        }
      }
      if (boosted > 0) {
        savePrefs();
        renderSidebar();
      }
      addLog(`Pizza party! Boosted ${boosted} active coding ticket(s) by +10%.`);
    },
    onLog: addLog,
  });

  audio.setWeather(WEATHERS[state.weatherIdx].id);
  addLog(`Loaded snapshot data (${state.tickets.length} tickets) • Rainy Night Loft.`);
  renderAll();
  startAutoSimLoop();

  // Upgrade seamlessly when the live backend responds
  const board = await loadBoard();
  if (board.live) {
    state.live = true;
    state.asOf = board.asOf;
    state.reviews = indexReviews(board.prReviews);
    state.tickets = buildTickets(board);
    addLog(`Connected to live Work Order API (${state.tickets.length} tickets).`);
    renderAll();
  }
}

init();
