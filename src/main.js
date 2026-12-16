import snapshot from './tasks.json';

const API_BASE = import.meta.env.VITE_API_BASE ?? '';
const ASSIGNEE = import.meta.env.VITE_ASSIGNEE ?? 'ต้าต้า';
const CODING_LIMIT = 2;

// เรียงตามหลักจัดลำดับงาน: ของที่ตีกลับ → ที่ทำอยู่ → ใกล้เสร็จ → รอคนอื่น → คิว
const GROUPS = [
  { id: 'failed', name: 'เทสไม่ผ่าน รอแก้', hint: 'ถูกตีกลับมาที่เรา', statuses: ['UAT Fail', 'smoke test fail'] },
  { id: 'coding', name: 'กำลังเขียนโค้ด', hint: `ไม่เกิน ${CODING_LIMIT} เรื่อง`, statuses: ['In Progress'] },
  { id: 'closing', name: 'ใกล้เสร็จ', hint: 'ปิดให้จบก่อนเปิดเรื่องใหม่', statuses: ['READY TO DEPLOY', 'Smoke Test'] },
  { id: 'waiting', name: 'รอผลทดสอบ UAT', hint: 'รอคนอื่นอยู่ แต่ต้องตามทุกวัน', statuses: ['UAT'] },
  { id: 'queue', name: 'คิว ยังไม่เริ่ม', hint: 'เรียงตามกำหนดส่ง', statuses: ['To Do'] },
  { id: 'closed', name: 'ปิดแล้ว', hint: 'CLOSED / Done — ยังค้างในฐานข้อมูล', statuses: ['CLOSED', 'Done'] },
];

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

const formatDay = (iso) => new Date(`${iso}T00:00`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
const daysLate = (iso) => Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(`${iso}T00:00`)) / 86400000);

const ticket = (key) => (key ? link(snapshot.jiraUrl + key, 'key', key) : el('span', 'key', '—'));

/** PR ที่ค้าง (มาจาก snapshot ที่ดึงด้วย gh) — API ไม่มีข้อมูลนี้ */
const prMap = new Map(
  [...(snapshot.tasks ?? []), ...(snapshot.noCard ?? []), ...(snapshot.closedWithPr ?? [])].map((t) => [t.key, t]),
);

const prList = (prs) => (prs ?? []).map((pr) => link(`${snapshot.githubUrl}${pr.repo}/pull/${pr.number}`, 'pr', `${pr.label} #${pr.number} → ${pr.base}`));

const due = (iso) => {
  if (!iso) return el('span', 'due none', 'ไม่มีกำหนด');
  const late = daysLate(iso);
  return el('span', late > 0 ? 'due late' : 'due', formatDay(iso), late > 0 ? el('small', '', `เลย ${late} วัน`) : null);
};

const row = (lead, title, meta, side) =>
  el('li', '', el('div', 'lead', lead), el('div', 'body', title, meta.length ? el('div', 'meta', ...meta) : null), el('div', 'side', side));

const section = (id, name, hint, count, rows) => {
  const node = el('section', '', el('h2', '', name, el('b', '', String(count)), el('small', '', hint)), el('ul', '', ...rows));
  node.id = id;
  return node;
};

const byDue = (a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || (b.key ?? '').localeCompare(a.key ?? '');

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
  } catch (error) {
    // API ล่ม/ยังไม่ deploy → ใช้ snapshot เดิมไปก่อน (อ่านได้ ไม่มีฟอร์มบันทึก)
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
    return { asOf: snapshot.asOf, jira, tasks: [], live: false, error: String(error.message ?? error) };
  }
}

const taskRow = (task) => {
  const buttons = el(
    'div',
    'actions',
    task.status !== 'done' ? button('ทำเสร็จ', () => patchTask(task.id, { status: 'done' })) : null,
    task.status === 'doing' ? button('พักไว้ก่อน', () => patchTask(task.id, { status: 'queued' })) : null,
    task.status === 'queued' ? button('เริ่มทำเลย', () => patchTask(task.id, { status: 'doing' })) : null,
    button('ลบ', () => removeTask(task.id), 'danger'),
  );
  return row(
    el('span', 'badge', task.kind === 'follow-up' ? 'งานต่อเนื่อง' : 'งานแทรก'),
    el('p', '', task.title),
    [
      el('span', 'status', task.status === 'doing' ? 'กำลังทำ' : task.status === 'queued' ? 'พักไว้' : 'เสร็จแล้ว'),
      task.jiraKey ? el('span', '', 'การ์ด: ', link(snapshot.jiraUrl + task.jiraKey, 'key', task.jiraKey)) : null,
      task.note ? el('span', 'note', task.note) : null,
    ],
    el('div', 'side', due(task.dueDate), buttons),
  );
};

const button = (label, onClick, variant = '') => {
  const b = el('button', `btn ${variant}`.trim(), label);
  b.type = 'button';
  b.addEventListener('click', () => withBusy(b, onClick));
  return b;
};

async function withBusy(node, action) {
  node.disabled = true;
  try {
    await action();
    await render();
  } catch (error) {
    alert(`บันทึกไม่สำเร็จ: ${error.message}`);
  } finally {
    node.disabled = false;
  }
}

const patchTask = (id, patch) => api(`/api/work-order/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
const removeTask = (id) => api(`/api/work-order/tasks/${id}`, { method: 'DELETE' });

const jiraRow = (issue) => {
  const extra = prMap.get(issue.key);
  return row(
    ticket(issue.key),
    el('p', '', issue.summary),
    [el('span', 'status', issue.status), ...prList(extra?.prs), extra?.uncommitted ? el('span', 'warn', `ยังไม่ commit ${extra.uncommitted} ไฟล์`) : null],
    due(issue.dueDate),
  );
};

const form = () => {
  const title = el('input', 'title-input');
  title.placeholder = 'งานที่แทรกเข้ามา (เช่น "แก้ bug ด่วนจาก UAT")';
  title.required = true;

  const note = el('input', 'note-input');
  note.placeholder = 'หมายเหตุ (ไม่บังคับ)';

  const jiraKey = el('input', 'jira-input');
  jiraKey.placeholder = 'การ์ด Jira เช่น SE-2369 (ไม่บังคับ)';
  jiraKey.setAttribute('list', 'jira-keys');

  const dueDate = el('input', 'due-input');
  dueDate.type = 'date';

  const kind = el('select', 'kind-input');
  const option = (value, text) => {
    const o = el('option', '', text);
    o.value = value;
    return o;
  };
  kind.append(option('insert', 'งานแทรก'), option('follow-up', 'งานต่อเนื่อง'));

  const submit = el('button', 'btn primary', 'แทรกงาน');
  submit.type = 'submit';

  const node = el('form', 'task-form', title, note, jiraKey, dueDate, kind, submit);
  node.addEventListener('submit', async (event) => {
    event.preventDefault();
    submit.disabled = true;
    try {
      await api('/api/work-order/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title: title.value,
          note: note.value,
          jiraKey: jiraKey.value,
          dueDate: dueDate.value,
          kind: kind.value,
          assigneeName: ASSIGNEE,
          status: 'doing',
        }),
      });
      node.reset();
      await render();
    } catch (error) {
      alert(`แทรกงานไม่สำเร็จ: ${error.message}`);
    } finally {
      submit.disabled = false;
    }
  });
  return node;
};

const render = async () => {
  const board = await loadBoard();
  const tasks = [...board.tasks].sort((a, b) => a.position - b.position || Number(a.id) - Number(b.id));
  const doing = tasks.filter((t) => t.status === 'doing');
  const queued = tasks.filter((t) => t.status === 'queued');

  const jira = board.jira ?? [];
  const known = GROUPS.flatMap((g) => g.statuses);
  const groups = [...GROUPS, { id: 'other', name: 'สถานะอื่น', hint: '', statuses: null }]
    .map((g) => ({
      ...g,
      issues: jira
        .filter((i) => (g.statuses ? g.statuses.includes(i.status) : !known.includes(i.status)))
        .sort(byDue),
    }))
    .filter((g) => g.statuses || g.issues.length);

  const codingCount = doing.length + (groups.find((g) => g.id === 'coding')?.issues.length ?? 0);

  document.querySelector('#app').replaceChildren(
    el(
      'header',
      '',
      el('h1', '', `ถืออยู่ ${jira.length} การ์ด`, doing.length ? el('small', '', ` + ${doing.length} งานแทรก`) : null),
      el(
        'p',
        '',
        `ข้อมูลเมื่อ ${new Date(board.asOf).toLocaleString('th-TH', { dateStyle: 'long', timeStyle: 'short' })}`,
        board.live ? null : el('span', 'warn', ` — ใช้ snapshot สำรอง (API: ${board.error ?? 'ไม่ตอบ'})`),
      ),
      el(
        'nav',
        '',
        el('a', 'coding', el('b', '', `${codingCount}/${CODING_LIMIT}`), 'กำลังเขียนโค้ด'),
        el('a', 'failed', el('b', '', String(groups.find((g) => g.id === 'failed')?.issues.length ?? 0)), 'เทสไม่ผ่าน'),
        el('a', 'closing', el('b', '', String(groups.find((g) => g.id === 'closing')?.issues.length ?? 0)), 'ใกล้เสร็จ'),
        el('a', 'waiting', el('b', '', String(groups.find((g) => g.id === 'waiting')?.issues.length ?? 0)), 'รอ UAT'),
        el('a', 'queue', el('b', '', String(groups.find((g) => g.id === 'queue')?.issues.length ?? 0)), 'คิว'),
        el('a', 'insert', el('b', '', String(doing.length + queued.length)), 'งานแทรก'),
      ),
    ),
    el(
      'main',
      '',
      section('insert', 'งานแทรกของฉัน', 'แทรกเข้ามาได้ตลอด — งานใหม่จะขึ้นบนสุด', tasks.length, tasks.map(taskRow)),
      board.live ? el('div', 'form-wrap', el('h3', '', 'แทรกงานใหม่'), form(), datalist(jira)) : el('p', 'warn', 'API ไม่พร้อม — เพิ่ม/แก้งานแทรกไม่ได้'),
      ...groups.map((g) => section(g.id, g.name, g.hint, g.issues.length, g.issues.map(jiraRow))),
    ),
  );
};

const datalist = (jira) => {
  const list = el('datalist');
  list.id = 'jira-keys';
  jira.forEach((i) => {
    const option = el('option');
    option.value = i.key;
    option.label = i.summary;
    list.append(option);
  });
  return list;
};

render();
