// WhatsApp exported chat (.txt) parser.
// Supports Android ("19/12/2026, 4:18 PM - Name: text") and iPhone
// ("[19/12/2026, 16:18:05] Name: text") exports, 12/24h clocks, different
// date separators, 2/4-digit years, and multi-line messages.

export class ChatError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const INVISIBLE = /[\u200e\u200f\u202a-\u202e\ufeff]/g;
export const cleanLine = (l) => l.replace(INVISIBLE, '').replace(/[\u202f\u00a0]/g, ' ');

const HEADER_RE =
  /^(\[)?(\d{1,4})[/.\-](\d{1,2})[/.\-](\d{1,4}),?\s+(?:at\s+)?(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*([AaPp]\.?\s?[Mm]\.?)?\s*(\])?\s*([-–—])?\s*(.*)$/;

const pad = (n) => String(n).padStart(2, '0');

function splitSender(rest) {
  const m = rest.match(/^([^:]{1,70}?):\s([\s\S]*)$/) || rest.match(/^([^:]{1,70}?):$/);
  if (!m) return { sender: null, text: rest };
  const sender = m[1].replace(/^~\s*/, '').trim();
  return { sender: sender || null, text: m[2] ?? '' };
}

const yieldToUi = () => new Promise((r) => setTimeout(r, 0));

/**
 * Parse chat text into messages.
 * @returns {{messages, dateOrder:'DMY'|'MDY'|'YMD'|null, orderConfident:boolean, totalLines:number}}
 */
export async function parseChat(rawText, { onProgress } = {}) {
  const text = (rawText || '').replace(/^\ufeff/, '');
  if (!text.trim()) throw new ChatError('EMPTY_CHAT', 'The selected chat file is empty.');

  const lines = text.split(/\r\n|\r|\n/);
  const raw = [];
  let current = null;
  const CHUNK = 20000;

  for (let i = 0; i < lines.length; i++) {
    const line = cleanLine(lines[i]);
    const m = line.match(HEADER_RE);
    const valid = m && ((m[1] && m[9]) || m[10]);
    if (valid) {
      current = {
        g: { a: +m[2], alen: m[2].length, b: +m[3], c: +m[4], clen: m[4].length },
        time: { h: +m[5], mi: +m[6], s: m[7] ? +m[7] : 0, ampm: m[8] ? m[8].replace(/[.\s]/g, '').toLowerCase() : null },
        tsText: line.slice(0, line.length - m[11].length).replace(/[\[\]\-–—]/g, '').trim().replace(/\s+/g, ' ').replace(/,$/, ''),
        rest: m[11],
        extra: [],
      };
      raw.push(current);
    } else if (current) {
      current.extra.push(line);
    }
    if (onProgress && i % CHUNK === 0 && i > 0) {
      onProgress(Math.round((i / lines.length) * 100));
      await yieldToUi();
    }
  }

  if (!raw.length) {
    throw new ChatError('UNSUPPORTED_FORMAT', 'This file does not look like a WhatsApp chat export (no timestamped messages found).');
  }

  // Decide date order.
  let dmy = 0, mdy = 0, ymd = 0;
  for (const r of raw) {
    if (r.g.alen === 4) { ymd++; continue; }
    if (r.g.a > 12) dmy++;
    if (r.g.b > 12) mdy++;
  }
  let dateOrder, orderConfident = true;
  if (ymd > raw.length / 2) dateOrder = 'YMD';
  else if (dmy > 0 && mdy === 0) dateOrder = 'DMY';
  else if (mdy > 0 && dmy === 0) dateOrder = 'MDY';
  else if (dmy === 0 && mdy === 0) { dateOrder = null; orderConfident = false; }
  else dateOrder = dmy >= mdy ? 'DMY' : 'MDY';

  const useOrder = dateOrder || 'DMY';
  const messages = [];
  for (let i = 0; i < raw.length; i++) {
    const r = raw[i];
    let y, mo, d;
    if (useOrder === 'YMD' || r.g.alen === 4) { y = r.g.a; mo = r.g.b; d = r.g.c; }
    else {
      y = r.g.c;
      if (r.g.clen === 2) y += 2000;
      if (useOrder === 'MDY') { mo = r.g.a; d = r.g.b; } else { d = r.g.a; mo = r.g.b; }
    }
    let h = r.time.h;
    if (r.time.ampm) {
      const pm = r.time.ampm.startsWith('p');
      if (pm && h < 12) h += 12;
      if (!pm && h === 12) h = 0;
    }
    const { sender, text: first } = splitSender(r.rest);
    const body = [first, ...r.extra].join('\n').replace(/\s+$/, '');
    messages.push({
      id: i,
      sender,
      text: body,
      timestampISO: `${y}-${pad(mo)}-${pad(d)}T${pad(h)}:${pad(r.time.mi)}:${pad(r.time.s)}`,
      timestampText: r.tsText,
      year: y,
    });
    if (onProgress && i % CHUNK === 0 && i > 0) await yieldToUi();
  }
  return { messages, dateOrder, orderConfident, totalLines: lines.length };
}
