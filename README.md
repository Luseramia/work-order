# work-order

หน้าเดียวจบสำหรับตอบคำถาม "ตอนนี้ฉันถืออะไรอยู่ และกำลังทำอะไร" — การ์ด Jira ของฉัน + **งานแทรก** ที่พิมพ์เพิ่มเองได้ระหว่างวัน

## ข้อมูลมาจากไหน

| ส่วน | ที่มา |
|---|---|
| การ์ด Jira | `GET /api/work-order/board?assignee=ต้าต้า` → `jira[]` (จาก `jira-due-backend`, DB `jira_issues` @ `192.168.1.44`) |
| งานแทรก | endpoint เดียวกัน → `tasks[]` (ตาราง `work_order_tasks` ใน DB เดียวกัน) |
| PR ที่เปิดอยู่ + สถานะรีวิว | endpoint เดียวกัน → `prReviews` (`jira-be/docs/PR-REVIEW-STATUS.md`) |

`/api/work-order/board` คืน payload เดียวเพื่อลด round-trip: `{ asOf, assignee, jira: [...], tasks: [...], prReviews }`

### API ที่ใช้

```
GET    /api/work-order/board?assignee=ต้าต้า     # ทุกอย่างที่หน้านี้ต้องใช้
GET    /api/work-order/tasks?assignee=&status=&includeDone=true
POST   /api/work-order/tasks                    # {title, note?, jiraKey?, dueDate?, kind?, status?}
PATCH  /api/work-order/tasks/:id                # ย้ายสถานะ / แก้รายละเอียด / จัดลำดับ
DELETE /api/work-order/tasks/:id
```

- `POST` ไม่ส่ง `status` → default `doing` และได้ `position = min(doing) - 1` แปลว่า **งานใหม่ขึ้นบนสุดเสมอ** (คือความหมายของ "งานแทรก")
- `status`: `doing` | `queued` | `done` · `kind`: `insert` (งานแทรก) | `follow-up` (งานต่อเนื่อง)
- ย้ายเป็น `done` → ระบบเซ็ต `done_at` ให้เอง, ย้ายกลับเป็น `doing` → ล้าง `done_at`

## รัน

```bash
npm install
npm run dev          # vite + proxy /api → https://jira-due.tarchunk.win
```

proxy ตั้งใน `vite.config.js` และเปลี่ยน target ได้ด้วย env:

```bash
API_TARGET=http://127.0.0.1:3000 npm run dev   # ต่อ backend ที่ port-forward เอง
```

`VITE_ASSIGNEE` เปลี่ยนเจ้าของ dashboard (default `ต้าต้า`), `VITE_API_BASE` ใช้เมื่อแยก origin จริง ๆ (ปกติไม่ต้องตั้ง)

```bash
npm run build        # static dist/ — ต้องมี reverse proxy ต่อ /api ให้ด้วย (ไม่ใช่ static host เปล่า ๆ)
```

## พฤติกรรมเมื่อ API ล่ม

ยังเปิดหน้าได้ — ใช้ `src/tasks.json` เป็น snapshot สำรอง แล้วขึ้นป้ายเตือนว่าเป็น snapshot ฟอร์มแทรกงานจะถูกซ่อน (เพราะบันทึกไม่ได้)

## การจัดกลุ่ม

`failed` (UAT Fail / smoke test fail) → `coding` (In Progress, เพดาน 2) → `closing` (READY TO DEPLOY / Smoke Test) → `waiting` (UAT) → `queue` (To Do) → `closed` (CLOSED / Done)

ตัวนับ "กำลังเขียนโค้ด" ในหัวหน้าเว็บ = งานแทรกที่ `doing` + การ์ด `In Progress` เทียบกับเพดาน `CODING_LIMIT = 2` ใน `src/main.js`

## Backend / DB

- API: repo `Luseramia/jira-be` (`src/work-order/*`), deploy manifest อยู่ที่ `k8s-project-helm/jira-due-be/`
- ตาราง: `migrations/004_work_order_tasks.sql` (ใน `jira-be`) — additive, ไม่แตะตารางเดิม
- `note` / `jira_key` / `due_date` เป็น optional หมด: แทรกงานด่วนที่ยังไม่มีการ์ดได้เลย แล้วค่อยเติม `jiraKey` ทีหลัง
