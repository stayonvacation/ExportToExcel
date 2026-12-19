// End-to-end parser test: builds WhatsApp-style ZIPs in memory and runs the real pipeline.
import JSZip from 'jszip';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { openZip, readTxtFromZip } from '../src/utils/zipProcessor.js';
import { parseChat } from '../src/utils/whatsappParser.js';
import { extractReports, getMissingFields } from '../src/utils/reportExtractor.js';
import { filterByDate, buildFilename } from '../src/utils/dateFilter.js';
import { findDuplicateGroups } from '../src/utils/duplicateDetector.js';
import { buildExcelBytes } from '../src/utils/excelGenerator.js';

const android = `19/12/2026, 9:01 am - Messages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them.
19/12/2026, 9:05 am - Rahul Mehta: Good morning team
19/12/2026, 4:10 pm - Rahul Mehta: VILLA SCOUTING REPORT

1. Villa Name: Sunset Paradise
2. Address: Plot 12, Candolim Road,
Near Fort Aguada, Goa 403515
3. Villa Description: 4 BHK, private pool,
fully furnished, 2 caretakers
4. Owner Name: Mr. Sharma
5. Owner Contact Number: +91 98765 43210
6. Manager Name: None
7. Manager Contact Number: None
8. Meeting Scheduled: Yes
9. Meeting Details: Tomorrow 11:00 AM at villa
10. Executive Name: Rahul Mehta
11. Scouting Date: 15/12/2026
19/12/2026, 4:12 pm - Priya Nair: ok thanks
19/12/2026, 5:30 pm - Priya Nair: *Villa Scouting Report*
*Villa Name* - Blue Lagoon
*Adress* - Anjuna, Goa
*Villa Descripton* - 3 BHK
*Owner Name* - Ms. D'Souza
*Owner Contact* - 9822011111
*Manager Name* - Joseph
*Manager Contact* - 9822022222
*Meeting Scheduled* - No
*Executive* - Priya Nair
*Scouting Date* - 16-12-26
19/12/2026, 6:00 pm - ~ Amit K: Scouting report please send by tonight everyone
19/12/2026, 6:05 pm - Amit K: Villa Report
Villa Name : Palm Grove
Location : Vagator
Owner : Mr Rao
Executive Name : Amit K
Date : 19th December 2026
19/12/2026, 6:30 pm - Priya Nair: VILLA SCOUTING REPORT
Villa Name: Blue Lagoon
Address: Anjuna, Goa
Owner Name: Ms. D'Souza
Executive Name: Priya Nair
Scouting Date: 16/12/2026
19/12/2026, 7:00 pm - Sam: <Media omitted>
`;

const iphone = `[12/19/26, 4:10:22 PM] Rahul Mehta: VILLA SCOUTING REPORT
Villa Name: Iphone Villa
Address: Siolim
Villa Description: 2 BHK
Owner Name: X
Owner Contact Number: 111
Manager Name: Y
Manager Contact Number: 222
Meeting Scheduled: No
Executive Name: Rahul
Scouting Date: 12/17/26
[12/19/26, 4:11:00 PM] Rahul Mehta: thanks
`;

async function run(name, txt, extra = {}) {
  const z = new JSZip();
  z.file(name, txt);
  z.file('IMG-0001.jpg', 'x');
  z.file('__MACOSX/._chat.txt', 'x');
  const buf = await z.generateAsync({ type: 'nodebuffer' });
  const file = Object.assign(buf, { name: 'WhatsApp Chat - Villa Group.zip' });
  const { zip, txtFiles } = await openZip(buf.constructor === Buffer ? Object.assign(new Blob([buf]), { name: file.name }) : file);
  assert.equal(txtFiles.length, 1, 'only one txt considered');
  const text = await readTxtFromZip(zip, txtFiles[0].path);
  const chat = await parseChat(text);
  const res = extractReports(chat.messages, { dateOrder: chat.dateOrder || 'DMY', sourceFile: name });
  return { chat, ...res };
}

const a = await run('WhatsApp Chat with Villa Group.txt', android);
console.log('android: messages', a.chat.messages.length, 'order', a.chat.dateOrder, 'reports', a.reports.length, 'skipped', a.skipped.length);
for (const r of a.reports) console.log(' -', r.villaName, '|', r.address.replace(/\n/g, ' / '), '|', r.scoutingDate, '|', r.reportingAgent, '| missing:', getMissingFields(r).join(',') || '—', '| notes:', r.notes.join(';'));
assert.equal(a.reports.length, 4);
assert.equal(a.reports[0].villaName, 'Sunset Paradise');
assert.equal(a.reports[0].address, 'Plot 12, Candolim Road,\nNear Fort Aguada, Goa 403515');
assert.equal(a.reports[0].managerName, 'None');
assert.equal(a.reports[0].scoutingDate, '2026-12-15');
assert.equal(a.reports[0].reportingAgent, 'Rahul Mehta');
assert.equal(a.reports[1].address, 'Anjuna, Goa');
assert.equal(a.reports[1].scoutingDate, '2026-12-16');
assert.equal(a.reports[2].scoutingDate, '2026-12-19');
assert.equal(a.reports[2].reportingAgent, 'Amit K');
assert.equal(a.reports[2].description, 'Not Provided');
assert.equal(a.skipped.length, 0);
assert.equal(a.stats.candidates, 4);

const groups = findDuplicateGroups(a.reports);
assert.equal(groups.length, 1, 'Blue Lagoon duplicate');

const ip = await run('_chat.txt', iphone);
console.log('iphone order', ip.chat.dateOrder, ip.reports.map((r) => r.scoutingDate));
assert.equal(ip.chat.dateOrder, 'MDY');
assert.equal(ip.reports[0].scoutingDate, '2026-12-17');

const filtered = filterByDate(a.reports, { mode: 'range', from: '2026-12-15', to: '2026-12-16' });
assert.equal(filtered.length, 3);
assert.equal(buildFilename({ mode: 'range', from: '2026-12-15', to: '2026-12-19' }), 'Villa_Scouting_Reports_15-12-2026_to_19-12-2026.xlsx');

const buf = Buffer.from(await buildExcelBytes(filtered));
const chk = await JSZip.loadAsync(buf);
const sheetXml = await chk.file('xl/worksheets/sheet1.xml').async('string');
assert.match(sheetXml, /<pane ySplit="1"[^>]*state="frozen"/);
assert.match(sheetXml, /<autoFilter/);
fs.writeFileSync('/tmp/test-export.xlsx', buf);
console.log('wrote /tmp/test-export.xlsx', buf.length, 'bytes');

// error cases
await assert.rejects(() => parseChat('hello world\nnot a chat'), { code: 'UNSUPPORTED_FORMAT' });
await assert.rejects(() => parseChat('   '), { code: 'EMPTY_CHAT' });
console.log('ALL TESTS PASSED');
