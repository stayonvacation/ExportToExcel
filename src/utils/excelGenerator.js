import XLSX from 'xlsx-js-style';
import JSZip from 'jszip';
import { isRealDate } from './dateFilter.js';
import { NOT_PROVIDED } from './reportExtractor.js';

export const EXCEL_COLUMNS = [
  { header: 'Sr. No.', key: 'sr', width: 8, align: 'center' },
  { header: 'Villa Name', key: 'villaName', width: 28 },
  { header: 'Address', key: 'address', width: 40, wrap: true },
  { header: 'Villa Description', key: 'description', width: 55, wrap: true },
  { header: 'Owner Name', key: 'ownerName', width: 22 },
  { header: 'Owner Contact Number', key: 'ownerContact', width: 22 },
  { header: 'Manager Name', key: 'managerName', width: 22 },
  { header: 'Manager Contact Number', key: 'managerContact', width: 24 },
  { header: 'Meeting Scheduled', key: 'meetingScheduled', width: 18, align: 'center' },
  { header: 'Meeting Details', key: 'meetingDetails', width: 40, wrap: true },
  { header: 'Executive Name', key: 'executiveName', width: 22 },
  { header: 'Scouting Date', key: 'scoutingDate', width: 16, align: 'center' },
  { header: 'Reporting Agent', key: 'reportingAgent', width: 24 },
];

const thin = { style: 'thin', color: { rgb: 'B8C2D9' } };
const border = { top: thin, bottom: thin, left: thin, right: thin };

function excelSerial(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  if (!isRealDate(y, m, d)) return null;
  return Date.UTC(y, m - 1, d) / 86400000 + 25569;
}

/** Build the workbook object (also used by tests). */
export function buildWorkbook(reports, { datePref = 'DMY' } = {}) {
  const dateFmt = datePref === 'MDY' ? 'mm/dd/yyyy' : 'dd/mm/yyyy';
  const headerStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 11, name: 'Calibri' },
    fill: { patternType: 'solid', fgColor: { rgb: '1E3A8A' } },
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    border,
  };
  const ws = {};
  EXCEL_COLUMNS.forEach((c, ci) => {
    ws[XLSX.utils.encode_cell({ r: 0, c: ci })] = { t: 's', v: c.header, s: headerStyle };
  });

  reports.forEach((r, ri) => {
    const row = ri + 1;
    const fill = ri % 2 === 1 ? { patternType: 'solid', fgColor: { rgb: 'EEF2FF' } } : { patternType: 'solid', fgColor: { rgb: 'FFFFFF' } };
    EXCEL_COLUMNS.forEach((c, ci) => {
      const style = {
        font: { name: 'Calibri', sz: 11, color: { rgb: '1F2937' } },
        fill,
        border,
        alignment: { vertical: 'top', horizontal: c.align || 'left', wrapText: Boolean(c.wrap) },
      };
      let cell;
      if (c.key === 'sr') cell = { t: 'n', v: ri + 1, s: style };
      else if (c.key === 'scoutingDate') {
        const serial = r.scoutingDate ? excelSerial(r.scoutingDate) : null;
        if (serial !== null) cell = { t: 'n', v: serial, z: dateFmt, s: style };
        else cell = { t: 's', v: r.scoutingDateRaw || NOT_PROVIDED, s: style };
      } else {
        const v = r[c.key];
        cell = { t: 's', v: v === undefined || v === null || v === '' ? NOT_PROVIDED : String(v), s: style };
      }
      ws[XLSX.utils.encode_cell({ r: row, c: ci })] = cell;
    });
  });

  const lastRow = Math.max(reports.length, 0);
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: lastRow, c: EXCEL_COLUMNS.length - 1 } });
  ws['!cols'] = EXCEL_COLUMNS.map((c) => ({ wch: c.width }));
  ws['!rows'] = [{ hpt: 30 }];
  ws['!autofilter'] = { ref: ws['!ref'] };
  ws['!freeze'] = { xSplit: '0', ySplit: '1', topLeftCell: 'A2', activePane: 'bottomLeft', state: 'frozen' };
  ws['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 1, topLeftCell: 'A2', activePane: 'bottomLeft' }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Villa Scouting Reports');
  return wb;
}

const PANE_XML =
  '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>';

/** Build the .xlsx bytes. SheetJS cannot write freeze panes, so the sheet XML is patched. */
export async function buildExcelBytes(reports, opts) {
  const wb = buildWorkbook(reports, opts);
  const raw = XLSX.write(wb, { type: 'array', bookType: 'xlsx', compression: true });
  const zip = await JSZip.loadAsync(raw);
  const path = 'xl/worksheets/sheet1.xml';
  const xml = await zip.file(path).async('string');
  const patched = xml.replace(/<sheetViews>[\s\S]*?<\/sheetViews>/, PANE_XML);
  zip.file(path, patched);
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

/** Generates the file and triggers a browser download. */
export async function downloadExcel(reports, filename, opts) {
  const bytes = await buildExcelBytes(reports, opts);
  const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
