import data from './tasks.json';

const CODING_LIMIT = 2;

// เรียงตามหลักจัดลำดับงาน: ของที่ตีกลับ → ที่ทำอยู่ → ใกล้เสร็จ → รอคนอื่น → คิว
const GROUPS = [
  { id: 'failed', name: 'เทสไม่ผ่าน รอแก้', hint: 'ถูกตีกลับมาที่เรา', statuses: ['UAT Fail', 'smoke test fail'] },
  { id: 'coding', name: 'กำลังเขียนโค้ด', hint: `ไม่เกิน ${CODING_LIMIT} เรื่อง`, statuses: ['In Progress'] },
  { id: 'closing', name: 'ใกล้เสร็จ', hint: 'ปิดให้จบก่อนเปิดเรื่องใหม่', statuses: ['READY TO DEPLOY', 'Smoke Test'] },
  { id: 'waiting', name: 'รอผลทดสอบ UAT', hint: 'รอคนอื่นอยู่ แต่ต้องตามทุกวัน', statuses: ['UAT'] },
  { id: 'queue', name: 'คิว ยังไม่เริ่ม', hint: 'เรียงตามกำหนดส่ง', statuses: ['To Do'] },
];

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children.filter((child) => child !== null));
  return node;
};

const link = (href, className, text) => {
  const a = el('a', className, text);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noreferrer';
  return a;
};

const formatDay = (iso) => new Date(`${iso}T00:00`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });

const daysLate = (iso) => Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(`${iso}T00:00`)) / 86400000);

const ticket = (key) => link(data.jiraUrl + key, 'key', key);

const prList = (prs) =>
  prs.map((pr) => link(`${data.githubUrl}${pr.repo}/pull/${pr.number}`, 'pr', `${pr.label} #${pr.number} → ${pr.base}`));

const uncommitted = (count) => (count ? el('span', 'warn', `ยังไม่ commit ${count} ไฟล์`) : null);

const due = (iso) => {
  if (!iso) return el('span', 'due none', 'ไม่มีกำหนด');
  const late = daysLate(iso);
  return el('span', late > 0 ? 'due late' : 'due', formatDay(iso), late > 0 ? el('small', '', `เลย ${late} วัน`) : null);
};

const row = (lead, title, meta, side) =>
  el('li', '', el('div', 'lead', lead), el('div', 'body', title, meta.length ? el('div', 'meta', ...meta) : null), el('div', 'side', side));

const taskRow = (task) => {
  const children = data.tasks.filter((t) => t.parent === task.key);
  return row(
    ticket(task.key),
    el('p', '', task.title),
    [
      el('span', 'status', task.status),
      ...prList(task.prs),
      uncommitted(task.uncommitted),
      ...children.map((t) => el('span', 'child', ticket(t.key), ` ${t.title} (${t.status})`)),
    ],
    due(task.due),
  );
};

const section = (id, name, hint, count, rows) => {
  const node = el('section', '', el('h2', '', name, el('b', '', String(count)), el('small', '', hint)), el('ul', '', ...rows));
  node.id = id;
  return node;
};

const byDue = (a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999') || b.updated.localeCompare(a.updated);

const parents = data.tasks.filter((t) => !t.parent);
const known = GROUPS.flatMap((g) => g.statuses);
const groups = [...GROUPS, { id: 'other', name: 'สถานะอื่น', hint: '', statuses: null }]
  .map((g) => ({ ...g, tasks: parents.filter((t) => (g.statuses ? g.statuses.includes(t.status) : !known.includes(t.status))).sort(byDue) }))
  .filter((g) => g.statuses || g.tasks.length);

const summary = [
  ...groups.map((g) => ({ id: g.id, name: g.name, value: g.id === 'coding' ? `${g.tasks.length}/${CODING_LIMIT}` : g.tasks.length })),
  { id: 'nocard', name: 'ไม่มีการ์ด Jira', value: data.noCard.length },
  { id: 'closed', name: 'PR ค้างของการ์ดที่ปิดแล้ว', value: data.closedWithPr.length },
];

document.querySelector('#app').append(
  el(
    'header',
    '',
    el('h1', '', `ถืออยู่ ${parents.length} การ์ด`),
    el('p', '', `ข้อมูลเมื่อ ${new Date(data.asOf).toLocaleString('th-TH', { dateStyle: 'long', timeStyle: 'short' })}`),
    el(
      'nav',
      '',
      ...summary.map((s) => {
        const a = el('a', s.id, el('b', '', String(s.value)), s.name);
        a.href = `#${s.id}`;
        return a;
      }),
    ),
  ),
  el(
    'main',
    '',
    ...groups.map((g) => section(g.id, g.name, g.hint, g.tasks.length, g.tasks.map(taskRow))),
    section(
      'nocard',
      'งานที่ไม่มีการ์ด Jira',
      'ถ้าใช้เวลาเกิน 1 ชั่วโมง ควรเปิดการ์ดไว้',
      data.noCard.length,
      data.noCard.map((w) =>
        row(
          '—',
          el('p', '', w.title ?? w.branch),
          [w.title ? el('span', 'branch', w.branch) : null, ...prList(w.prs), uncommitted(w.uncommitted)],
          w.opened ? el('span', 'due none', `เปิด PR ${formatDay(w.opened)}`) : '',
        ),
      ),
    ),
    section(
      'closed',
      'PR ค้างของการ์ดที่ปิดแล้ว',
      'การ์ดจบแล้วแต่ PR ยังเปิดอยู่ ควร merge หรือปิด',
      data.closedWithPr.length,
      data.closedWithPr.map((t) => row(ticket(t.key), el('p', '', t.title), prList(t.prs), el('span', 'due none', `เปิด PR ${formatDay(t.opened)}`))),
    ),
  ),
);
