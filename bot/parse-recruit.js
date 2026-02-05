/**
 * Parse recruitment message format:
 * - "ゲーム名 | 日時 | VCあり" or "ゲーム名 / 日時 / VCあり"
 * - Date: ISO string (YYYY-MM-DDTHH:mm) or "YYYY-MM-DD HH:mm"
 */
const SEP = /[|\/]/;
const VC_YES = /vc|ボイス|あり|yes|true/i;

export function parseRecruitMessage(content) {
  if (!content || typeof content !== "string") return null;
  const trimmed = content.trim();
  if (!trimmed.length) return null;
  const parts = trimmed.split(SEP).map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2) {
    const [gameName] = trimmed.split(/\s+/);
    if (gameName) {
      const startAt = new Date();
      startAt.setMinutes(0, 0, 0);
      return { gameName: trimmed, startAt, hasVc: false, description: null };
    }
    return null;
  }
  const [gameName, datePart, vcPart] = parts;
  let startAt = parseDate(datePart);
  if (!startAt || Number.isNaN(startAt.getTime())) startAt = new Date();
  const hasVc = vcPart ? VC_YES.test(vcPart) : false;
  return { gameName, startAt, hasVc, description: parts.slice(3).join(" ") || null };
}

function parseDate(str) {
  if (!str) return new Date();
  const iso = str.match(/^\d{4}-\d{2}-\d{2}(T|\s)\d{2}:\d{2}/);
  if (iso) return new Date(str.replace(/\s+/, "T"));
  const rel = str.match(/(\d+)\s*時間後/);
  if (rel) {
    const d = new Date();
    d.setHours(d.getHours() + Number(rel[1]));
    return d;
  }
  return new Date(str);
}
