# Work Order API Spec (`Luseramia/jira-be`)

สเปกสำหรับขยาย `/api/work-order/*` ใน `jira-due-backend` เพื่อรองรับการจัดลำดับงาน (`1, 2, 3, ...`), สถานะ **รอตรวจ (`check`)**, Auto-sync กับสถานะ Jira และการสั่งงานจาก Discord Bot โดยยังเข้ากันได้กับหน้าเว็บเดิม 100%

---

## 1. Authentication

| เส้นทาง | Auth |
|---|---|
| `GET /api/work-order/board` | ไม่ต้องใช้ (หน้าเว็บอ่านตรง) |
| `GET /api/work-order/tasks` | ไม่ต้องใช้ |
| `POST /api/work-order/tasks` | `X-API-Key: <WORK_ORDER_API_KEY>` |
| `POST /api/work-order/tasks/reorder` | `X-API-Key: <WORK_ORDER_API_KEY>` |
| `PATCH /api/work-order/tasks/:id` | `X-API-Key: <WORK_ORDER_API_KEY>` |
| `DELETE /api/work-order/tasks/:id` | `X-API-Key: <WORK_ORDER_API_KEY>` |

- เพิ่ม env `WORK_ORDER_API_KEY` ใน `jira-due-be`
- ถ้าตั้งค่า `WORK_ORDER_API_KEY` ไว้และ header ไม่ตรง → คืน `401 { "error": "Unauthorized" }`

---

## 2. สถานะและกฎการจัดลำดับ (Status & Ranking Invariant)

ค่า `status` ของตาราง `work_order_tasks` มี 4 ค่า:
- `doing` — งานที่กำลังทำอยู่ตอนนี้ (**ลำดับ `#1`** ในคิวหลัก)
- `queued` — งานถัดไปในคิวหลัก (**ลำดับ `#2..N`**)
- `check` — ส่งต่อ / **รอตรวจ** (ออกจากคิวหลักแล้ว แต่ยังแสดงในหมวดรอตรวจเพื่อตามผล)
- `done` — ปิดจบถาวร (ไม่แสดงในคิวหลักและไม่แสดงในรอตรวจ)

> หมายเหตุ DB: ถ้าตาราง `work_order_tasks` มี `CHECK (status IN ('doing','queued','done'))` ให้เพิ่ม `'check'` เข้าไปใน constraint

### กฎการ Re-pack คิวหลัก
สำหรับงานในคิวหลัก (`status IN ('doing', 'queued')`) ของ `assignee_name` เดียวกัน:
- จัดลำดับด้วย `position` เป็นเลขเต็มต่อเนื่อง `1, 2, 3, ..., N`
- **ลำดับที่ `1`** จะมี `status = 'doing'` เสมอ
- **ลำดับที่ `2..N`** จะมี `status = 'queued'` เสมอ
- ทุกการเพิ่ม / ย้าย / ส่งตรวจ (`check`) / ดึงกลับ (`back`) / ปิดงาน (`done`) / ลบ ให้ทำใน **DB Transaction เดียว** แล้ว re-pack `position` เป็น `1..N` และ sync `status` ของคิวหลักทันที

---

## 3. Auto-sync ตามสถานะ Jira (แนวทางที่ 2)

ทุกครั้งที่ Jira sync อัปเดตตาราง `jira_issues` หรือก่อนคืนข้อมูลใน `GET /api/work-order/board` ให้ตรวจงานใน `work_order_tasks` ที่ผูก `jira_key` ไว้ (`jira_key IS NOT NULL` และ `status != 'done'`):

| สถานะใน `jira_issues` | สถานะเดิมใน `work_order_tasks` | การเปลี่ยนอัตโนมัติ |
|---|---|---|
| `READY TO DEPLOY`, `Smoke Test`, `UAT` | `doing` หรือ `queued` | ย้ายเป็น `status = 'check'` แล้ว re-pack คิวหลัก `1..N` |
| `UAT Fail`, `smoke test fail` | `check` | ดึงกลับคิวหลักที่ `rank = 1` (`doing`) แล้ว re-pack คิวหลัก `1..N` |
| `CLOSED`, `Done` | `doing`, `queued`, หรือ `check` | ปิดเป็น `status = 'done'`, `done_at = NOW()` แล้ว re-pack คิวหลัก `1..N` |

- งานแทรกที่ไม่มี `jira_key` จะไม่ถูก auto-sync และควบคุมผ่าน Discord `/wo` ตามปกติ

---

## 4. Endpoints

### 4.1 `GET /api/work-order/board?assignee=ต้าต้า`
คืน payload เดียวครบทั้งการ์ด Jira และรายการงาน (`doing`, `queued`, `check`):

```json
{
  "asOf": "2026-12-20T21:15:00+07:00",
  "assignee": "ต้าต้า",
  "jira": [
    {
      "key": "SE-2369",
      "summary": "ตัวอย่างการ์ด Jira",
      "status": "In Progress",
      "dueDate": "2026-12-25",
      "url": "https://.../browse/SE-2369",
      "labels": []
    }
  ],
  "tasks": [
    {
      "id": 12,
      "assigneeName": "ต้าต้า",
      "title": "ตัวอย่างการ์ด Jira",
      "note": null,
      "jiraKey": "SE-2369",
      "dueDate": "2026-12-25",
      "kind": "insert",
      "status": "doing",
      "position": 1,
      "doneAt": null,
      "updatedAt": "2026-12-20T21:10:00+07:00"
    }
  ]
}
```

- `tasks` คืนเฉพาะงานที่ `status != 'done'` (`doing`, `queued`, `check`) เรียงตาม `position ASC, id ASC`

---

### 4.2 `POST /api/work-order/tasks`
เพิ่มงานเข้าคิวหลัก (ทั้งการ์ด Jira และงานแทรก) พร้อมระบุตำแหน่งที่ต้องการได้

**Request Body:**
```json
{
  "assigneeName": "ต้าต้า",
  "title": "แก้ bug หน้า login ด่วน",
  "jiraKey": "SE-2369",
  "note": "ลูกค้าแจ้งมาช่วงบ่าย",
  "dueDate": "2026-12-21",
  "kind": "insert",
  "rank": 1
}
```

| Field | Type | Required | รายละเอียด |
|---|---|---|---|
| `assigneeName` | string | ไม่บังคับ | default `'ต้าต้า'` |
| `title` | string | บังคับถ้าไม่ส่ง `jiraKey` | ถ้าส่ง `jiraKey` แต่ไม่ส่ง `title` ให้ดึง `summary` จาก `jira_issues` มาเติม (fallback เป็น `jiraKey`) |
| `jiraKey` | string \| null | ไม่บังคับ | เช่น `"SE-2369"` (trim + uppercase, `""` → `null`) |
| `note` | string \| null | ไม่บังคับ | หมายเหตุสั้นๆ |
| `dueDate` | string \| null | ไม่บังคับ | รูปแบบ `YYYY-MM-DD` (`""` → `null`) |
| `kind` | `'insert' \| 'follow-up'` | ไม่บังคับ | default `'insert'` |
| `rank` | integer (1-based) | ไม่บังคับ | ไม่ส่ง → ต่อท้ายคิว (`N + 1`); ส่ง → clamp ในช่วง `[1, N + 1]` แล้วขยับงานตั้งแต่ `rank` ลง `+1` |

**Response (`201 Created`):**
```json
{
  "task": { "id": 15, "position": 1, "status": "doing", "...": "..." },
  "tasks": [ /* งานที่ status != 'done' ทั้งหมดหลังอัปเดต */ ]
}
```

---

### 4.3 `POST /api/work-order/tasks/reorder`
ย้ายงานในคิวหลักจากตำแหน่งหนึ่งไปยังอีกตำแหน่งหนึ่งใน transaction เดียว

**Request Body:**
```json
{
  "assigneeName": "ต้าต้า",
  "fromRank": 3,
  "toRank": 1
}
```
*(หรือส่ง `"id": 12` แทน `"fromRank"` ก็ได้)*

**Response (`200 OK`):** `{ "tasks": [ ... ] }`

---

### 4.4 `PATCH /api/work-order/tasks/:id`
แก้ไขรายละเอียด, ส่งต่อรอตรวจ (`check`), ดึงกลับเข้าคิว (`doing`/`queued` + `rank`), หรือปิดจบ (`done`)

**กรณีใช้งานหลัก:**
1. **ส่งต่อรอตรวจ (`/wo check`)**:
   ```json
   { "status": "check", "note": "ส่ง QA ตรวจแล้ว" }
   ```
   - ตั้ง `status = 'check'`, อัปเดต `note` (ถ้าส่งมา), `updated_at = NOW()`
   - re-pack คิวหลักที่เหลือให้เป็น `1..N` (ลำดับ 2 เดิมจะเลื่อนเป็นลำดับ 1 `doing` ทันที)
2. **ดึงกลับจากรอตรวจเข้าคิวหลัก (`/wo back`)**:
   ```json
   { "status": "doing", "rank": 1 }
   ```
   - แทรกกลับเข้าคิวหลักที่ตำแหน่ง `rank` (default `1`) แล้ว re-pack คิวหลัก `1..N`
3. **ปิดงานถาวร (`/wo done`)**:
   ```json
   { "status": "done" }
   ```
   - ตั้ง `status = 'done'`, `done_at = NOW()` แล้ว re-pack คิวหลักที่เหลือ `1..N`

**Response (`200 OK`):**
```json
{
  "task": { "...": "..." },
  "tasks": [ /* งานที่ status != 'done' ทั้งหมดหลังอัปเดต */ ]
}
```

---

### 4.5 `DELETE /api/work-order/tasks/:id`
ลบงานออกจากระบบ แล้ว re-pack คิวหลักที่เหลือเป็น `1..N`

**Response (`200 OK`):** `{ "deletedId": 12, "tasks": [ ... ] }`

---

## 5. SQL ตัวอย่างสำหรับ Re-pack คิวหลัก (PostgreSQL)

```sql
UPDATE work_order_tasks AS t
SET
  position = v.pos,
  status = CASE WHEN v.pos = 1 THEN 'doing' ELSE 'queued' END,
  updated_at = NOW()
FROM (
  SELECT unnest($1::int[]) AS id, generate_series(1, array_length($1::int[], 1)) AS pos
) AS v
WHERE t.id = v.id;
```
