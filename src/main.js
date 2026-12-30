import { indexReviews } from './pr-reviews.js';
import snapshot from './tasks.json';

const API_BASE = import.meta.env.VITE_API_BASE ?? '';
const ASSIGNEE = import.meta.env.VITE_ASSIGNEE ?? 'ต้าต้า';
const CODING_LIMIT = 2;

const GROUPS = [
  { id: 'failed', name: 'เทสไม่ผ่าน รอแก้', statuses: ['UAT Fail', 'smoke test fail'] },
  { id: 'coding', name: 'กำลังเขียนโค้ด', statuses: ['In Progress'] },
  { id: 'closing', name: 'ใกล้เสร็จ', statuses: ['READY TO DEPLOY', 'Smoke Test'] },
  { id: 'waiting', name: 'รอผลทดสอบ UAT', statuses: ['UAT'] },
  { id: 'queue', name: 'คิว ยังไม่เริ่ม', statuses: ['To Do'] },
];

const HIDDEN_STATUSES = ['CLOSED', 'Done'];
const TAB_STORAGE_KEY = 'work-order:tab';

let activeTab = sessionStorage.getItem(TAB_STORAGE_KEY) === 'jira' ? 'jira' : 'order';
let cachedBoard = null;
let reviews = indexReviews(null);

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children.filter((child) => child !== null && child !== undefined && child !== ''));
  return node;
};

const link = (href, className, text) => {
  const a = el('a', className, text);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noreferrer';
  return a;
};

const navItem = (href, className, count, label) => {
  const a = el('a', className, el('span', 'stat-label', label), el('b', 'stat-value', count));
  a.href = href;
  return a;
};

const formatDay = (iso) => new Date(`${iso}T00:00`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
const daysLate = (iso) => Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(`${iso}T00:00`)) / 86400000);
const byDue = (a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || (b.key ?? '').localeCompare(a.key ?? '');

const formatTime = (iso) => new Date(iso).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });

const askText = (pr) => (pr.kind === 'question' ? 'มีคำถามรอตอบ' : 'มีรีวิวต้องแก้');

const prChip = (pr) => {
  const name = `PR ${pr.repoLabel} #${pr.number}`;
  if (pr.state === 'needs_fix') return link(pr.commentUrl ?? pr.url, 'chip pr-fix', `${name} ${askText(pr)}`);
  if (pr.state === 'waiting_review') return link(pr.url, 'chip pr-wait', `${name} รอรีวิวซ้ำ`);
  if (pr.state === 'clear') return link(pr.url, 'chip pr-clear', `${name} รีวิวผ่าน`);
  return link(pr.url, 'chip pr', `${name} → ${pr.base}`);
};

const prChips = (jiraKey) => (reviews.byKey.get(jiraKey) ?? []).map(prChip);

const due = (iso, showNone = false) => {
  if (!iso) return showNone ? el('span', 'due none', 'ไม่มีกำหนด') : null;
  const late = daysLate(iso);
  return el(
    'span',
    late > 0 ? 'due late' : 'due',
    `กำหนด ${formatDay(iso)}`,
    late > 0 ? el('span', 'late-badge', `เลย ${late} วัน`) : null,
  );
};

const api = async (path, options = {}) => {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
    ...options,
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.json();
};

async function loadBoard() {
  try {
    const qs = new URLSearchParams({ assignee: ASSIGNEE });
    const data = await api(`/api/work-order/board?${qs}`);
    return { ...data, live: true };
  } catch {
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
    return { asOf: snapshot.asOf, jira, tasks: [], live: false };
  }
}

const statusRank = (status) => (status === 'doing' ? 0 : 1);

const sortActiveTasks = (tasks) =>
  [...tasks]
    .filter((t) => t.status === 'doing' || t.status === 'queued')
    .sort((a, b) => statusRank(a.status) - statusRank(b.status) || a.position - b.position || Number(a.id) - Number(b.id));

const sortCheckTasks = (tasks) =>
  [...tasks]
    .filter((t) => t.status === 'check')
    .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '') || Number(b.id) - Number(a.id));

const orderCard = (task, index, jiraMap) => {
  const rank = index + 1;
  const isCurrent = rank === 1;
  const jiraIssue = task.jiraKey ? jiraMap.get(task.jiraKey) : null;

  const title = task.title || jiraIssue?.summary || task.jiraKey || '—';
  const dueDate = task.dueDate || jiraIssue?.dueDate || null;
  const isInsert = task.kind === 'insert' && !task.jiraKey;

  const metaBadges = [
    task.jiraKey ? link(snapshot.jiraUrl + task.jiraKey, 'jira-key', task.jiraKey) : null,
    isInsert ? el('span', 'badge insert', 'งานแทรก') : null,
    task.kind === 'follow-up' ? el('span', 'badge followup', 'งานต่อเนื่อง') : null,
    jiraIssue?.status ? el('span', 'status-pill', jiraIssue.status) : null,
  ].filter(Boolean);

  const tags = prChips(task.jiraKey);

  const dueNode = due(dueDate);

  return el(
    'article',
    `card${isCurrent ? ' is-current' : ''}${isInsert ? ' is-insert' : ''}`,
    el(
      'div',
      'card-top',
      el(
        'div',
        'rank-group',
        el('span', 'rank', String(rank)),
        isCurrent ? el('span', 'current-pill', 'กำลังทำอยู่') : null,
      ),
      metaBadges.length ? el('div', 'top-meta', ...metaBadges) : null,
    ),
    el('h2', 'card-title', title),
    task.note ? el('p', 'card-note', task.note) : null,
    tags.length ? el('div', 'card-tags', ...tags) : null,
    dueNode ? el('div', 'card-foot', dueNode) : null,
  );
};

const checkCard = (task, jiraMap) => {
  const jiraIssue = task.jiraKey ? jiraMap.get(task.jiraKey) : null;

  const title = task.title || jiraIssue?.summary || task.jiraKey || '—';
  const dueDate = task.dueDate || jiraIssue?.dueDate || null;

  const metaBadges = [
    task.jiraKey ? link(snapshot.jiraUrl + task.jiraKey, 'jira-key', task.jiraKey) : null,
    jiraIssue?.status ? el('span', 'status-pill', jiraIssue.status) : null,
  ].filter(Boolean);

  const tags = prChips(task.jiraKey);

  const dueNode = due(dueDate);

  return el(
    'article',
    'card is-check',
    el(
      'div',
      'card-top',
      el('span', 'check-pill', 'รอตรวจ'),
      metaBadges.length ? el('div', 'top-meta', ...metaBadges) : null,
    ),
    el('h3', 'card-title', title),
    task.note ? el('p', 'card-note', task.note) : null,
    tags.length ? el('div', 'card-tags', ...tags) : null,
    dueNode ? el('div', 'card-foot', dueNode) : null,
  );
};

const jiraCard = (issue, groupId, orderRankMap, checkKeys) => {
  const rank = orderRankMap.get(issue.key);
  const inCheck = !rank && checkKeys.has(issue.key);
  const tags = prChips(issue.key);

  return el(
    'article',
    `card jira-card card-${groupId}`,
    el(
      'div',
      'card-top',
      el(
        'div',
        'rank-group',
        rank ? el('span', `rank small${rank === 1 ? ' active' : ''}`, `#${rank}`) : null,
        inCheck ? el('span', 'check-pill small', 'รอตรวจ') : null,
        link(snapshot.jiraUrl + issue.key, 'jira-key', issue.key),
      ),
      el('span', 'status-pill', issue.status),
    ),
    el('h3', 'card-title', issue.summary),
    tags.length ? el('div', 'card-tags', ...tags) : null,
    el('div', 'card-foot', due(issue.dueDate, true)),
  );
};

const jiraSection = (id, name, count, cards) => {
  const body = cards.length ? el('div', 'card-grid', ...cards) : el('div', 'empty-state compact', 'ไม่มีงานในกลุ่มนี้');
  const node = el(
    'section',
    `group group-${id}`,
    el('h2', 'group-title', el('span', 'dot'), name, el('span', 'count-pill', String(count))),
    body,
  );
  node.id = id;
  return node;
};

const reviewCard = (pr, ordered, checking) => {
  const onCard = (t) => pr.jiraKeys.includes(t.jiraKey);
  const rank = ordered.findIndex(onCard) + 1;
  const place = rank ? `อยู่ในคิว #${rank}` : checking.some(onCard) ? 'อยู่ในรอตรวจ' : 'ไม่อยู่ในคิว';

  return el(
    'article',
    'card is-review',
    el(
      'div',
      'card-top',
      el('span', 'review-pill', askText(pr)),
      el('div', 'top-meta', ...pr.jiraKeys.map((key) => link(snapshot.jiraUrl + key, 'jira-key', key)), el('span', 'status-pill', place)),
    ),
    el('h3', 'card-title', pr.title),
    el(
      'div',
      'card-tags',
      link(pr.url, 'chip pr', `PR ${pr.repoLabel} #${pr.number} → ${pr.base}`),
      pr.commentUrl ? link(pr.commentUrl, 'chip pr-fix', 'อ่านรีวิว') : null,
    ),
    pr.commentedAt ? el('div', 'card-foot', el('span', 'due', `${pr.reviewer ?? 'ผู้รีวิว'} · ${formatTime(pr.commentedAt)}`)) : null,
  );
};

const reviewNotice = () => {
  if (reviews.notice === 'missing') return el('p', 'review-notice', 'ยังไม่มีข้อมูลรีวิว PR');
  if (reviews.notice === 'stale') return el('p', 'review-notice', `ข้อมูลรีวิว PR ค้างตั้งแต่ ${formatTime(reviews.syncedAt)} อาจไม่ตรงกับ GitHub`);
  return null;
};

const reviewSection = (ordered, checking) =>
  reviews.todo.length
    ? el(
        'section',
        'review-section',
        el('h2', 'section-label review-label', el('span', 'dot dot-review'), 'รีวิวให้แก้', el('span', 'count-pill', String(reviews.todo.length))),
        el('div', 'card-grid', ...reviews.todo.map((pr) => reviewCard(pr, ordered, checking))),
      )
    : null;

const renderOrderTab = (ordered, checking, jiraMap) => {
  const review = [reviewNotice(), reviewSection(ordered, checking)];
  if (!ordered.length && !checking.length) {
    return [...review, el('div', 'empty-state', 'ยังไม่มีลำดับงาน')];
  }
  const [current, ...upcoming] = ordered;
  return [
    ...review,
    current ? el('section', 'current-section', orderCard(current, 0, jiraMap)) : null,
    upcoming.length
      ? el(
          'section',
          'next-section',
          el('h3', 'section-label', 'ถัดไป', el('span', 'count-pill', String(upcoming.length))),
          el('div', 'card-grid', ...upcoming.map((task, i) => orderCard(task, i + 1, jiraMap))),
        )
      : null,
    checking.length
      ? el(
          'section',
          'check-section',
          el('h3', 'section-label check-label', el('span', 'dot dot-check'), 'รอตรวจ', el('span', 'count-pill', String(checking.length))),
          el('div', 'card-grid', ...checking.map((task) => checkCard(task, jiraMap))),
        )
      : null,
  ];
};

const renderJiraTab = (jira, ordered, checking) => {
  const known = GROUPS.flatMap((g) => g.statuses);
  const groups = [...GROUPS, { id: 'other', name: 'สถานะอื่น', statuses: null }]
    .map((g) => ({
      ...g,
      issues: jira
        .filter((i) => (g.statuses ? g.statuses.includes(i.status) : !known.includes(i.status)))
        .sort(byDue),
    }))
    .filter((g) => g.statuses || g.issues.length);

  const orderRankMap = new Map();
  ordered.forEach((task, i) => {
    if (task.jiraKey && !orderRankMap.has(task.jiraKey)) {
      orderRankMap.set(task.jiraKey, i + 1);
    }
  });
  const checkKeys = new Set(checking.map((t) => t.jiraKey).filter(Boolean));

  const codingCount = groups.find((g) => g.id === 'coding')?.issues.length ?? 0;
  const overLimit = codingCount > CODING_LIMIT;

  return [
    el(
      'nav',
      'stats-grid',
      navItem('#failed', 'stat failed', String(groups.find((g) => g.id === 'failed')?.issues.length ?? 0), 'เทสไม่ผ่าน'),
      navItem('#coding', `stat coding${overLimit ? ' over' : ''}`, `${codingCount}/${CODING_LIMIT}`, 'กำลังเขียนโค้ด'),
      navItem('#closing', 'stat closing', String(groups.find((g) => g.id === 'closing')?.issues.length ?? 0), 'ใกล้เสร็จ'),
      navItem('#waiting', 'stat waiting', String(groups.find((g) => g.id === 'waiting')?.issues.length ?? 0), 'รอ UAT'),
      navItem('#queue', 'stat queue', String(groups.find((g) => g.id === 'queue')?.issues.length ?? 0), 'คิว'),
    ),
    ...groups.map((g) =>
      jiraSection(
        g.id,
        g.name,
        g.issues.length,
        g.issues.map((issue) => jiraCard(issue, g.id, orderRankMap, checkKeys)),
      ),
    ),
  ];
};

const tabButton = (id, label, count) => {
  const b = el('button', `tab-btn${activeTab === id ? ' active' : ''}`, label, el('span', 'tab-count', String(count)));
  b.type = 'button';
  b.setAttribute('role', 'tab');
  b.setAttribute('aria-selected', String(activeTab === id));
  b.addEventListener('click', () => {
    if (activeTab === id) return;
    activeTab = id;
    sessionStorage.setItem(TAB_STORAGE_KEY, id);
    draw(cachedBoard);
  });
  return b;
};

const draw = (board) => {
  reviews = indexReviews(board.prReviews);
  const allJira = board.jira ?? [];
  const jira = allJira.filter((i) => !HIDDEN_STATUSES.includes(i.status));
  const jiraMap = new Map(allJira.map((issue) => [issue.key, issue]));
  const ordered = sortActiveTasks(board.tasks ?? []);
  const checking = sortCheckTasks(board.tasks ?? []);

  const tabs = el(
    'div',
    'tabs',
    tabButton('order', 'ลำดับงาน', ordered.length),
    tabButton('jira', 'งานใน Jira', jira.length),
  );
  tabs.setAttribute('role', 'tablist');

  const mainContent = activeTab === 'order' ? renderOrderTab(ordered, checking, jiraMap) : renderJiraTab(jira, ordered, checking);

  document.querySelector('#app').replaceChildren(
    el(
      'header',
      'page-header',
      el(
        'div',
        'title-row',
        el('h1', '', 'งานของฉัน'),
        el(
          'p',
          'updated-at',
          `อัปเดต ${formatTime(board.asOf)}`,
        ),
      ),
      tabs,
    ),
    el('main', '', ...mainContent.filter(Boolean)),
  );
};

const render = async () => {
  cachedBoard = await loadBoard();
  draw(cachedBoard);
};

render();
