import { parseDateText, findNumericDate } from './dateFilter.js';

export const NOT_PROVIDED = 'Not Provided';

// The 11 report fields, in report order.
export const FIELD_DEFS = [
  { key: 'villaName', label: 'Villa Name', multi: false, aliases: ['villa name', 'name of villa', 'name of the villa', 'villa', 'property name', 'name of property', 'villa names'] },
  { key: 'address', label: 'Address', multi: true, aliases: ['address', 'villa address', 'location', 'villa location', 'full address', 'property address', 'adress', 'addr'] },
  { key: 'description', label: 'Villa Description', multi: true, aliases: ['villa description', 'description', 'villa details', 'property description', 'about the villa', 'about villa', 'villa desc', 'desc', 'details of villa', 'villa detail'] },
  { key: 'ownerName', label: 'Owner Name', multi: false, aliases: ['owner name', 'name of owner', 'owner', 'owners name', 'name of the owner', 'villa owner', 'villa owner name'] },
  { key: 'ownerContact', label: 'Owner Contact Number', multi: false, aliases: ['owner contact number', 'owner contact', 'owner number', 'owner phone', 'owner mobile', 'owner no', 'owner contact no', 'owner phone number', 'owner mobile number', 'owner mob', 'owner mobile no', 'contact number of owner', 'contact of owner', 'contact number owner', 'owner contact details', 'owners contact number'] },
  { key: 'managerName', label: 'Manager Name', multi: false, aliases: ['manager name', 'name of manager', 'manager', 'villa manager', 'villa manager name', 'caretaker name', 'name of the manager', 'managers name'] },
  { key: 'managerContact', label: 'Manager Contact Number', multi: false, aliases: ['manager contact number', 'manager contact', 'manager number', 'manager phone', 'manager mobile', 'manager no', 'manager contact no', 'manager phone number', 'manager mobile number', 'manager mob', 'manager mobile no', 'contact number of manager', 'contact of manager', 'contact number manager', 'manager contact details', 'managers contact number', 'caretaker contact number', 'caretaker number'] },
  { key: 'meetingScheduled', label: 'Meeting Scheduled', multi: false, aliases: ['meeting scheduled', 'meeting schedule', 'meeting', 'meeting fixed', 'meeting status', 'is meeting scheduled', 'meeting scheduled yes no', 'meeting schedule yes no'] },
  { key: 'meetingDetails', label: 'Meeting Details', multi: true, aliases: ['meeting details', 'meeting detail', 'meeting date and time', 'meeting date time', 'meeting info', 'details of meeting', 'meeting information', 'meeting date', 'meeting time', 'meeting schedule details'] },
  { key: 'executiveName', label: 'Executive Name', multi: false, aliases: ['executive name', 'executive', 'name of executive', 'scouting executive', 'scout name', 'executives name', 'name of the executive', 'exec name', 'scouted by', 'executive name scouting'] },
  { key: 'scoutingDate', label: 'Scouting Date', multi: false, aliases: ['scouting date', 'date of scouting', 'date', 'scouted on', 'scouting dt', 'scout date', 'date scouted', 'date of scout', 'date of visit', 'visit date'] },
];
export const FIELD_KEYS = FIELD_DEFS.map((f) => f.key);
export const FIELD_BY_KEY = Object.fromEntries(FIELD_DEFS.map((f) => [f.key, f]));
const REQUIRED_FOR_COMPLETE = FIELD_KEYS;

const letters = (s) => s.toLowerCase().replace(/[^a-z]/g, '');

const ALIAS_MAP = new Map();
for (const f of FIELD_DEFS) for (const a of f.aliases) ALIAS_MAP.set(letters(a), f.key);
const ALIAS_KEYS = [...ALIAS_MAP.keys()];

export function levenshtein(a, b, max = 4) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let last = prev[0];
    prev[0] = i;
    let rowMin = prev[0];
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1));
      last = tmp;
      if (prev[j] < rowMin) rowMin = prev[j];
    }
    if (rowMin > max) return max + 1;
  }
  return prev[b.length];
}

const labelCache = new Map();
/** Map a free-text label to one of the 11 field keys (tolerates spelling errors). */
export function matchLabel(raw) {
  const variants = [raw.replace(/\([^)]*\)/g, ' '), raw];
  for (const v of variants) {
    const k = letters(v);
    if (k.length < 3 || k.length > 40) continue;
    if (labelCache.has(k)) {
      const hit = labelCache.get(k);
      if (hit) return hit;
      continue;
    }
    let found = ALIAS_MAP.get(k) || null;
    if (!found && k.length >= 6) {
      const limit = Math.min(2, Math.floor(k.length * 0.18));
      let best = Infinity;
      for (const ak of ALIAS_KEYS) {
        if (ak.length < 6) continue;
        const dist = levenshtein(k, ak, limit);
        if (dist <= limit && dist < best) { best = dist; found = ALIAS_MAP.get(ak); }
      }
    }
    labelCache.set(k, found);
    if (found) return found;
  }
  return null;
}

// ---------- heading detection ----------
const EMOJI_LEAD = /^(?:[\s>•·●◦▪■□*_~#\-–—=.|\u200d\uFE0F]|\p{Extended_Pictographic})+/u;
const HEADING_RE = /^(?:vill?as?\s*(?:scout\w*)?\s*rep\w*|scout\w*\s*rep\w*)(.*)$/i;

function stripMarkup(line) {
  return line.replace(/[*~]/g, '').replace(/(^|\s)_+|_+(?=\s|$)/g, '$1');
}

export function isHeadingLine(line) {
  const s = stripMarkup(line).replace(EMOJI_LEAD, '').trim();
  const m = s.match(HEADING_RE);
  if (!m) return false;
  const tail = m[1].replace(/[\s:\-–—=*_~|.!#]|\p{Extended_Pictographic}|\uFE0F/gu, '');
  // Heading may carry a short suffix (a date, "(Day 2)") but not a whole sentence.
  return tail.length <= 25 && s.length <= 70;
}

// ---------- label line parsing ----------
function stripLead(s) {
  let num = null;
  for (let i = 0; i < 6; i++) {
    const before = s;
    s = s.replace(EMOJI_LEAD, '');
    const n = s.match(/^\(?\s*(\d{1,2})\s*[.)\]:\-–]\s+/) || s.match(/^#\s*(\d{1,2})\s*[.)\]:\-–]?\s*/) || s.match(/^\(?\s*(\d{1,2})\s*[.)\]]\s*/);
    if (n && num === null) { num = +n[1]; s = s.slice(n[0].length); }
    if (s === before) break;
  }
  return { s, num };
}

const SEP_RE = /[:：=?]|\s[-–—]+\s|[-–—]{1,2}(?=\s*\S)/;

function parseLabelLine(line) {
  const cleaned = stripMarkup(line);
  const { s, num } = stripLead(cleaned);
  if (!s) return { num, key: null };
  // Try each separator position (earliest first) until a label matches.
  const seps = [...s.matchAll(/[:：=?]|[-–—]+/g)];
  for (const sep of seps.slice(0, 3)) {
    const label = s.slice(0, sep.index).trim();
    if (!label || label.length > 48 || !/^[A-Za-z]/.test(label)) continue;
    const key = matchLabel(label);
    if (key) {
      const value = s.slice(sep.index + sep[0].length).trim();
      return { key, value, num };
    }
  }
  return { num, key: null, text: s };
}

function cleanValue(v) {
  return v.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
}

/** Parse the lines of a single report (after its heading). */
export function parseReportLines(lines) {
  const fields = {};
  const notes = [];
  let current = null;
  let pendingBlank = false;
  const positional = {};

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (current && !FIELD_BY_KEY[current].multi) current = null;
      else pendingBlank = true;
      continue;
    }
    const p = parseLabelLine(line);
    if (p.key) {
      if (fields[p.key] !== undefined) {
        notes.push(`Duplicate "${FIELD_BY_KEY[p.key].label}" line ignored`);
        current = null;
        continue;
      }
      fields[p.key] = p.value;
      current = p.key;
      pendingBlank = false;
      continue;
    }
    if (p.num && p.num >= 1 && p.num <= 11 && p.text && positional[p.num] === undefined) {
      positional[p.num] = p.text.trim();
    }
    if (current) {
      fields[current] += (fields[current] ? (pendingBlank ? '\n\n' : '\n') : '') + trimmed;
      pendingBlank = false;
    }
  }

  const labelled = Object.keys(fields).length;
  if (labelled < 2 && Object.keys(positional).length >= 6) {
    // Agent used numbers without labels: map by position and flag it.
    FIELD_KEYS.forEach((k, i) => {
      if (fields[k] === undefined && positional[i + 1] !== undefined) fields[k] = positional[i + 1];
    });
    notes.push('Fields were mapped by their numbers (no labels) – please verify');
  }
  for (const k of Object.keys(fields)) fields[k] = cleanValue(fields[k]);
  return { fields, notes };
}

// ---------- missing / incompleteness helpers ----------
export const isMissing = (v) => !v || !String(v).trim() || String(v).trim().toLowerCase() === 'not provided';

const NO_MEETING = /^(no|none|nil|n\/?a|not|nope|-+)\b/i;

export function getMissingFields(r) {
  const missing = [];
  for (const k of REQUIRED_FOR_COMPLETE) {
    if (k === 'scoutingDate') {
      if (!r.scoutingDate) missing.push(FIELD_BY_KEY[k].label);
      continue;
    }
    if (k === 'meetingDetails' && NO_MEETING.test(String(r.meetingScheduled || '').trim())) continue;
    if (isMissing(r[k])) missing.push(FIELD_BY_KEY[k].label);
  }
  return missing;
}
export const hasInvalidDate = (r) => Boolean(!r.scoutingDate && r.scoutingDateRaw && !isMissing(r.scoutingDateRaw));
export const isIncomplete = (r) => getMissingFields(r).length > 0;
export const needsAttention = (r) => isIncomplete(r) || (r.notes && r.notes.length > 0 && !r.reviewed);

/**
 * Detect and extract reports from parsed messages.
 * @param {Array} messages from parseChat
 * @param {{dateOrder?:'DMY'|'MDY', sourceFile?:string}} opts
 */
export function extractReports(messages, { dateOrder = 'DMY', sourceFile = '' } = {}) {
  const found = [];   // {message, fields, notes}
  const skipped = []; // messages mentioning a heading but with <2 recognisable fields
  let candidates = 0;

  for (const msg of messages) {
    const t = msg.text;
    if (!t || t.length < 12 || !/rep/i.test(t) || !/(villa|vila|scout)/i.test(t)) continue;
    const lines = t.split('\n');
    const headIdx = [];
    for (let i = 0; i < lines.length; i++) if (isHeadingLine(lines[i])) headIdx.push(i);
    if (!headIdx.length) continue;
    candidates++;
    headIdx.forEach((start, n) => {
      const end = n + 1 < headIdx.length ? headIdx[n + 1] : lines.length;
      const { fields, notes } = parseReportLines(lines.slice(start + 1, end));
      if (Object.keys(fields).length >= 2) {
        found.push({ msg, fields, notes });
      } else {
        skipped.push({
          sender: msg.sender,
          timestampText: msg.timestampText,
          preview: lines.slice(start, Math.min(end, start + 3)).join(' ').slice(0, 140),
        });
      }
    });
  }

  // Work out day/month order from the reports' own scouting dates when possible.
  let dmy = 0, mdy = 0;
  for (const f of found) {
    const raw = f.fields.scoutingDate;
    const n = raw && findNumericDate(raw);
    if (n && n.a !== undefined) { if (n.a > 12) dmy++; if (n.b > 12) mdy++; }
  }
  const order = dmy > 0 && mdy === 0 ? 'DMY' : mdy > 0 && dmy === 0 ? 'MDY' : dateOrder;

  const stamp = Date.now().toString(36);
  const reports = found.map(({ msg, fields, notes }, i) => {
    const r = {
      id: `r-${stamp}-${i}`,
      reportingAgent: msg.sender || NOT_PROVIDED,
      messageTimestamp: msg.timestampISO,
      messageTimestampText: msg.timestampText,
      sourceFile,
      reviewed: false,
      deleted: false,
      dupAckKey: null,
      edited: false,
      notes: [...notes],
    };
    for (const k of FIELD_KEYS) {
      if (k === 'scoutingDate') continue;
      const v = fields[k];
      r[k] = v === undefined || v === '' ? NOT_PROVIDED : v;
    }
    const raw = fields.scoutingDate && fields.scoutingDate.trim() ? fields.scoutingDate.trim() : '';
    r.scoutingDateRaw = raw;
    const parsed = raw ? parseDateText(raw, order, msg.year) : null;
    r.scoutingDate = parsed ? parsed.iso : '';
    if (parsed?.yearAssumed) r.notes.push(`Year missing in scouting date – assumed ${msg.year} from the message date`);
    if (raw && !parsed) r.notes.push(`Scouting date "${raw.slice(0, 40)}" could not be read`);
    return r;
  });

  return { reports, skipped, stats: { candidates, detected: reports.length, skipped: skipped.length, dateOrder: order } };
}
