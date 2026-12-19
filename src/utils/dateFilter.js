// Dates are kept as ISO strings (YYYY-MM-DD) so comparisons never suffer timezone issues.

const MONTHS = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5,
  jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9,
  oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};
const MON_RE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const pad = (n) => String(n).padStart(2, '0');

export function isRealDate(y, m, d) {
  if (!(y >= 1900 && y <= 2200) || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
export const toISO = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;

const fullYear = (s) => {
  const n = +s;
  return s.length <= 2 ? 2000 + n : n;
};

/** Find the first numeric date in free text. Returns {a,b,year,yearLen} or null. */
export function findNumericDate(text) {
  const iso = text.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  if (iso) return { iso: [+iso[1], +iso[2], +iso[3]], index: iso.index };
  const m = text.match(/(?<!\d)(\d{1,2})\s*[/.\-]\s*(\d{1,2})\s*[/.\-]\s*(\d{4}|\d{2})(?!\d)/);
  if (m) return { a: +m[1], b: +m[2], year: fullYear(m[3]), index: m.index };
  return null;
}

/**
 * Parse a scouting-date string.
 * @param order 'DMY' | 'MDY'  — used only when numeric day/month are ambiguous.
 * @param fallbackYear year used when the text has no year (flagged via yearAssumed)
 * @returns {{iso:string, yearAssumed:boolean} | null}
 */
export function parseDateText(text, order = 'DMY', fallbackYear = null) {
  if (!text) return null;
  const t = String(text).replace(/\s+/g, ' ').trim();

  const num = findNumericDate(t);
  if (num) {
    if (num.iso) {
      const [y, mo, d] = num.iso;
      return isRealDate(y, mo, d) ? { iso: toISO(y, mo, d), yearAssumed: false } : null;
    }
    let { a, b, year } = num;
    let d, mo;
    if (a > 12 && b <= 12) { d = a; mo = b; }
    else if (b > 12 && a <= 12) { d = b; mo = a; }
    else if (order === 'MDY') { mo = a; d = b; }
    else { d = a; mo = b; }
    return isRealDate(year, mo, d) ? { iso: toISO(year, mo, d), yearAssumed: false } : null;
  }

  // 15 Dec 2026 / 15th December / 15-Dec-26
  let m = t.match(new RegExp(`(?<!\\d)(\\d{1,2})(?:st|nd|rd|th)?[\\s\\-/.,]*(?:of\\s+)?${MON_RE}\\b[\\s\\-/.,]*(\\d{4}|\\d{2})?(?!\\d)`, 'i'));
  if (m) {
    const d = +m[1], mo = MONTHS[m[2].toLowerCase()];
    const yearAssumed = !m[3];
    const y = m[3] ? fullYear(m[3]) : fallbackYear;
    return y && isRealDate(y, mo, d) ? { iso: toISO(y, mo, d), yearAssumed } : null;
  }
  // Dec 15, 2026
  m = t.match(new RegExp(`\\b${MON_RE}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(\\d{4}|\\d{2}))?(?!\\d)`, 'i'));
  if (m) {
    const mo = MONTHS[m[1].toLowerCase()], d = +m[2];
    const yearAssumed = !m[3];
    const y = m[3] ? fullYear(m[3]) : fallbackYear;
    return y && isRealDate(y, mo, d) ? { iso: toISO(y, mo, d), yearAssumed } : null;
  }
  return null;
}

/** ISO -> display string using user preference. */
export function formatISO(iso, pref = 'DMY', sep = '/') {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-');
  return pref === 'MDY' ? `${m}${sep}${d}${sep}${y}` : `${d}${sep}${m}${sep}${y}`;
}

/** Normalise filter state to {from,to} (ISO strings, '' = open). */
export function effectiveRange(filter) {
  if (!filter) return { from: '', to: '' };
  if (filter.mode === 'single') return { from: filter.from || '', to: filter.from || '' };
  return { from: filter.from || '', to: filter.to || '' };
}
export const isFilterActive = (filter) => {
  const { from, to } = effectiveRange(filter);
  return Boolean(from || to);
};

/** Returns an error message, or '' when valid. */
export function validateFilter(filter) {
  const { from, to } = effectiveRange(filter);
  if (from && !/^\d{4}-\d{2}-\d{2}$/.test(from)) return 'The start date is not valid.';
  if (to && !/^\d{4}-\d{2}-\d{2}$/.test(to)) return 'The end date is not valid.';
  if (from && to && from > to) return 'The start date must be on or before the end date.';
  return '';
}

/** Filter by the report's own Scouting Date (never the WhatsApp/ZIP date). */
export function filterByDate(reports, filter) {
  if (!isFilterActive(filter)) return reports;
  const { from, to } = effectiveRange(filter);
  return reports.filter((r) => {
    if (!r.scoutingDate) return false;
    if (from && r.scoutingDate < from) return false;
    if (to && r.scoutingDate > to) return false;
    return true;
  });
}

export function describeRange(filter, pref = 'DMY') {
  const { from, to } = effectiveRange(filter);
  if (!from && !to) return 'All dates';
  if (from && from === to) return formatISO(from, pref);
  if (from && to) return `${formatISO(from, pref)} to ${formatISO(to, pref)}`;
  return from ? `From ${formatISO(from, pref)}` : `Until ${formatISO(to, pref)}`;
}

/** Excel filename, e.g. Villa_Scouting_Reports_15-12-2026_to_19-12-2026.xlsx */
export function buildFilename(filter, { pref = 'DMY', prefix = 'Villa_Scouting_Reports', includeTimestamp = false } = {}) {
  const { from, to } = effectiveRange(filter);
  const f = (iso) => formatISO(iso, pref, '-');
  let part;
  if (from && to && from === to) part = f(from);
  else if (from && to) part = `${f(from)}_to_${f(to)}`;
  else if (from) part = `from_${f(from)}`;
  else if (to) part = `until_${f(to)}`;
  else part = 'All_Dates';
  const safePrefix = (prefix || 'Villa_Scouting_Reports').replace(/[^A-Za-z0-9 _.-]/g, '').trim().replace(/\s+/g, '_') || 'Villa_Scouting_Reports';
  let name = `${safePrefix}_${part}`;
  if (includeTimestamp) {
    const n = new Date();
    name += `_${n.getFullYear()}${pad(n.getMonth() + 1)}${pad(n.getDate())}-${pad(n.getHours())}${pad(n.getMinutes())}`;
  }
  return `${name}.xlsx`;
}
