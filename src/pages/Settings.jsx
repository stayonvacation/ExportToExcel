import toast from 'react-hot-toast';
import { History, RotateCcw, Trash2 } from 'lucide-react';
import { useReports } from '../hooks/useReports.jsx';
import { buildFilename } from '../utils/dateFilter.js';

export default function Settings() {
  const { settings, setSettings, clearHistory, resetSettings, clearData, history } = useReports();
  const set = (patch) => setSettings((s) => ({ ...s, ...patch }));
  const example = buildFilename({ mode: 'range', from: '2026-12-15', to: '2026-12-19' }, { pref: settings.dateFormat, prefix: settings.filenamePrefix, includeTimestamp: settings.includeTimestamp });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="glass gradient-border space-y-5 p-6">
        <div>
          <label className="label" htmlFor="s-name">Application name</label>
          <input id="s-name" className="input" value={settings.appName} onChange={(e) => set({ appName: e.target.value })} placeholder="Villa Scouting Report Manager" />
        </div>
        <div>
          <label className="label" htmlFor="s-date">Date format preference</label>
          <select id="s-date" className="input" value={settings.dateFormat} onChange={(e) => set({ dateFormat: e.target.value })}>
            <option value="DMY">DD/MM/YYYY (e.g. 15/12/2026)</option>
            <option value="MDY">MM/DD/YYYY (e.g. 12/15/2026)</option>
          </select>
          <p className="mt-1 text-xs text-slate-500">Used to display dates, in the Excel file, and to read ambiguous dates like 05/06/2026 when the chat gives no clue.</p>
        </div>
        <div>
          <label className="label" htmlFor="s-prefix">Default Excel filename</label>
          <input id="s-prefix" className="input" value={settings.filenamePrefix} onChange={(e) => set({ filenamePrefix: e.target.value })} />
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" className="h-4 w-4 accent-indigo-500" checked={settings.includeTimestamp} onChange={(e) => set({ includeTimestamp: e.target.checked })} />
            Add the export date &amp; time to the filename
          </label>
          <p className="mt-2 truncate text-xs text-slate-400">Example: <span className="font-mono text-cyan-200">{example}</span></p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" className="h-4 w-4 accent-indigo-500" checked={settings.saveHistory} onChange={(e) => set({ saveHistory: e.target.checked })} />
          Remember recent uploads &amp; exports (file names and counts only)
        </label>
      </div>

      <div className="glass space-y-4 p-6">
        <h3 className="font-semibold text-white">Data &amp; privacy</h3>
        <p className="text-sm text-slate-400">Chats are processed only in this browser tab. Report contents (including phone numbers) are never saved or sent anywhere, and disappear when you close or refresh the page.</p>
        <div className="flex flex-wrap gap-3">
          <button className="btn-ghost" onClick={() => { clearHistory(); toast.success('Processing history cleared.'); }} disabled={!history.length}><History className="h-4 w-4" /> Clear local processing history</button>
          <button className="btn-ghost" onClick={() => { resetSettings(); toast.success('Preferences reset to defaults.'); }}><RotateCcw className="h-4 w-4" /> Clear saved preferences</button>
          <button className="btn-danger" onClick={() => { clearData(); toast.success('Loaded reports removed from memory.'); }}><Trash2 className="h-4 w-4" /> Remove loaded reports</button>
        </div>
      </div>
    </div>
  );
}
