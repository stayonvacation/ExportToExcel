import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FileSpreadsheet } from 'lucide-react';
import { useReports } from '../hooks/useReports.jsx';
import { buildFilename, describeRange } from '../utils/dateFilter.js';
import { Spinner } from './Loader.jsx';

export default function ExportButton({ className = '' }) {
  const { exportable, filter, filterError, openDupGroups, settings, addHistory, upload } = useReports();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const disabled = busy || exportable.length === 0 || Boolean(filterError);
  const ids = new Set(exportable.map((r) => r.id));
  const blocking = openDupGroups.filter((g) => g.reports.some((r) => ids.has(r.id)));

  const run = async () => {
    if (filterError) return toast.error(filterError);
    if (!exportable.length) return toast.error('No villa scouting reports found for the selected dates.');
    if (blocking.length) {
      toast.error(`Resolve ${blocking.length} duplicate warning(s) before exporting.`);
      navigate('/reports');
      return;
    }
    setBusy(true);
    try {
      const filename = buildFilename(filter, { pref: settings.dateFormat, prefix: settings.filenamePrefix, includeTimestamp: settings.includeTimestamp });
      const { downloadExcel } = await import('../utils/excelGenerator.js');
      await downloadExcel(exportable, filename, { datePref: settings.dateFormat });
      toast.success(`Excel file generated successfully. ${exportable.length} villa report${exportable.length === 1 ? '' : 's'} exported.`);
      addHistory({ type: 'export', fileName: filename, exportedCount: exportable.length, dateRange: describeRange(filter, settings.dateFormat), source: upload?.fileName || '' });
    } catch (e) {
      console.error(e);
      toast.error('Excel generation failed. Please try again; if it persists, reduce the date range and retry.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button onClick={run} disabled={disabled} className={`btn-primary !px-6 !py-3.5 text-base tracking-wide ${className}`}>
      {busy ? <Spinner /> : <FileSpreadsheet className="h-5 w-5" />} EXPORT AS EXCEL
    </button>
  );
}
