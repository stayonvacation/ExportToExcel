# Villa Scouting Report Manager

Upload an exported WhatsApp group chat ZIP → villa scouting reports are detected and extracted → filter by the report's **Scouting Date** → preview/edit → resolve duplicates → **EXPORT AS EXCEL**.

Everything runs in the browser. No server, no API keys, nothing is uploaded.

## Run
```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/ (serve with any static server)
npm test          # parser / date filter / duplicate / Excel tests on generated WhatsApp ZIPs
```
Try `samples/sample-whatsapp-export.zip` to see the flow.

## How extraction works
- Chat formats: Android (`19/12/2026, 4:18 pm - Name: …`) and iPhone (`[12/19/26, 4:18:05 PM] Name: …`), 12/24-hour clocks, multi-line messages. Day/month order is inferred from the chat (and the reports' own dates); the Settings date format is the fallback.
- A report starts at a heading (VILLA SCOUTING REPORT / Villa Report / Scouting Report, any case/spacing) and needs at least 2 recognised labelled fields. Messages that only mention the phrase are listed as "skipped", never turned into reports.
- Labels tolerate numbering, `:` `-` `=`, bold markers, emoji and typos ("Adress", "Descripton"). Several reports in one message are split.
- Missing fields → `Not Provided`; a literal `None` is preserved. Anything incomplete is flagged for review.
- Date filtering uses the report's Scouting Date field, never the message or upload date.
- Duplicates = same normalised Villa Name + Address + Scouting Date + Executive. Admin chooses "keep one" or "keep all". Export is blocked until resolved.
- Report data is kept only in memory; localStorage holds preferences and file-name/count history only.

## Source layout
`src/utils` (zipProcessor, whatsappParser, reportExtractor, duplicateDetector, dateFilter, excelGenerator) · `src/hooks/useReports.jsx` (shared state) · `src/components` · `src/pages`.

Excel styling uses `xlsx-js-style` (a SheetJS fork, same API) because stock SheetJS can't write cell styles.
