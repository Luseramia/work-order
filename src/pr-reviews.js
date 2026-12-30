const STALE_MS = 2 * 60 * 60 * 1000; // ตัวส่งรันทุก 30 นาที
const RANK = { needs_fix: 0, waiting_review: 1, clear: 2, none: 3 };
const byNewestComment = (a, b) => (b.commentedAt ?? '').localeCompare(a.commentedAt ?? '') || b.number - a.number;

/** จัดสถานะรีวิว PR จาก /board · notice: missing = ยังไม่มีข้อมูล, stale = ข้อมูลค้าง, null = ปกติ */
export function indexReviews(prReviews, now = new Date()) {
  const items = [...(prReviews?.items ?? [])].sort((a, b) => RANK[a.state] - RANK[b.state] || byNewestComment(a, b));
  const byKey = new Map();
  for (const pr of items) {
    for (const key of pr.jiraKeys) byKey.set(key, [...(byKey.get(key) ?? []), pr]);
  }
  const notice = !prReviews ? 'missing' : now - new Date(prReviews.syncedAt) > STALE_MS ? 'stale' : null;
  return { todo: items.filter((p) => p.state === 'needs_fix'), byKey, notice, syncedAt: prReviews?.syncedAt ?? null };
}
