import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { AlertTriangle, ArrowRight, Check, FileText, MessageSquare, ClipboardList, Users } from 'lucide-react';
import FileUploader from '../components/FileUploader.jsx';
import Loader from '../components/Loader.jsx';
import DateFilter from '../components/DateFilter.jsx';
import { useReports } from '../hooks/useReports.jsx';
import { openZip, readTxtFromZip } from '../utils/zipProcessor.js';
import { parseChat, ChatError } from '../utils/whatsappParser.js';
import { extractReports, isIncomplete } from '../utils/reportExtractor.js';

const STEPS = ['Upload ZIP', 'Select chat file', 'Extract reports', 'Choose dates', 'Review & export'];

const kb = (n) => (n ? `${(n / 1024).toFixed(n > 1048576 ? 0 : 1)} KB` : '');

export default function UploadChat() {
  const { loadReports, addHistory, settings, dateFiltered, activeReports } = useReports();
  const [phase, setPhase] = useState('idle'); // idle | choose | processing | done | error
  const [fileName, setFileName] = useState('');
  const [choices, setChoices] = useState([]);
  const [progress, setProgress] = useState(0);
  const [label, setLabel] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const zipRef = useRef(null);
  const busy = phase === 'processing';

  const stepIndex = { idle: 0, choose: 1, processing: 2, done: 3, error: 0 }[phase];

  const fail = (e) => {
    console.error(e);
    const msg = e instanceof ChatError ? e.message : 'Something went wrong while reading this file. Please re-export the chat from WhatsApp and try again.';
    setError(msg);
    setPhase('error');
    toast.error(msg);
  };

  const process = async (zip, txt, zipName) => {
    setPhase('processing');
    try {
      setLabel('Reading chat file…'); setProgress(10);
      const text = await readTxtFromZip(zip, txt.path);
      setLabel('Parsing WhatsApp messages…'); setProgress(25);
      const chat = await parseChat(text, { onProgress: (p) => setProgress(25 + p * 0.45) });
      setLabel('Detecting villa scouting reports…'); setProgress(75);
      await new Promise((r) => setTimeout(r, 30));
      const { reports, skipped, stats } = extractReports(chat.messages, { dateOrder: chat.dateOrder || settings.dateFormat, sourceFile: txt.name });
      setProgress(100);
      const flagged = reports.filter(isIncomplete).length;
      const agents = new Set(reports.map((r) => r.reportingAgent).filter((a) => a !== 'Not Provided')).size;
      const info = { fileName: zipName, chatFile: txt.name, messages: chat.messages.length, detected: reports.length, flagged, skipped, dateOrder: stats.dateOrder, orderConfident: chat.orderConfident };
      loadReports(reports, info);
      addHistory({ type: 'upload', fileName: zipName, reportsDetected: reports.length, flagged });
      setResult({ ...info, agents });
      setPhase('done');
      if (reports.length) toast.success(`${reports.length} villa scouting report${reports.length === 1 ? '' : 's'} detected.`);
      else toast('No villa scouting reports were detected in this chat.', { icon: '⚠️' });
    } catch (e) { fail(e); }
  };

  const onFile = async (file) => {
    setError(''); setResult(null); setFileName(file.name); setProgress(5); setLabel('Opening ZIP file…'); setPhase('processing');
    try {
      const { zip, txtFiles } = await openZip(file);
      zipRef.current = { zip, name: file.name };
      if (txtFiles.length > 1) { setChoices(txtFiles); setPhase('choose'); toast('Multiple chat files found – please select one.', { icon: '📂' }); return; }
      await process(zip, txtFiles[0], file.name);
    } catch (e) { fail(e); }
  };

  const incompleteCount = activeReports.filter(isIncomplete).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* stepper */}
      <ol className="glass flex flex-wrap items-center gap-x-2 gap-y-2 px-4 py-3 text-xs sm:text-sm">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-2">
            <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${i < stepIndex || (phase === 'done' && i <= 3) ? 'bg-emerald-400/90 text-emerald-950' : i === stepIndex ? 'bg-indigo-500 text-white' : 'bg-white/10 text-slate-400'}`}>
              {i < stepIndex || (phase === 'done' && i <= 3) ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className={i === stepIndex ? 'font-semibold text-white' : 'text-slate-400'}>{s}</span>
            {i < STEPS.length - 1 && <span className="mx-1 hidden text-slate-600 sm:inline">›</span>}
          </li>
        ))}
      </ol>

      {phase !== 'done' && <FileUploader onFile={onFile} disabled={busy} fileName={fileName && phase !== 'idle' ? fileName : ''} />}

      {busy && <div className="glass p-5"><Loader label={label} progress={progress} /></div>}

      {phase === 'choose' && (
        <div className="glass gradient-border p-5">
          <h3 className="mb-1 font-semibold text-white">Select the WhatsApp group chat file</h3>
          <p className="mb-4 text-sm text-slate-400">This ZIP contains more than one text file. Pick the group chat you want to read.</p>
          <div className="space-y-2">
            {choices.map((c) => (
              <button key={c.path} onClick={() => process(zipRef.current.zip, c, zipRef.current.name)} className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-left transition hover:border-indigo-400/50 hover:bg-white/10">
                <FileText className="h-5 w-5 shrink-0 text-cyan-300" />
                <span className="min-w-0 flex-1 truncate text-sm text-white" title={c.path}>{c.path}</span>
                <span className="text-xs text-slate-400">{kb(c.size)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === 'error' && (
        <div className="glass flex items-start gap-3 border-rose-400/30 p-5">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
          <div>
            <h3 className="font-semibold text-white">We couldn’t read that file</h3>
            <p className="mt-1 text-sm text-slate-300">{error}</p>
          </div>
        </div>
      )}

      {phase === 'done' && result && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="glass gradient-border p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-semibold text-white">Extraction complete</h3>
                <p className="truncate text-xs text-slate-400">{result.fileName} → {result.chatFile}</p>
              </div>
              <button className="btn-ghost" onClick={() => { setPhase('idle'); setFileName(''); }}>Upload another ZIP</button>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                [MessageSquare, 'Messages read', result.messages],
                [ClipboardList, 'Reports detected', result.detected],
                [AlertTriangle, 'Need review', result.flagged],
                [Users, 'Agents', result.agents],
              ].map(([Icon, l, v]) => (
                <div key={l} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <Icon className="mb-2 h-4 w-4 text-cyan-300" />
                  <div className="text-2xl font-bold text-white">{v}</div>
                  <div className="text-xs text-slate-400">{l}</div>
                </div>
              ))}
            </div>
            {!result.orderConfident && result.detected > 0 && (
              <p className="mt-3 text-xs text-amber-200">Day/month order could not be confirmed from this chat; dates are read as {settings.dateFormat === 'MDY' ? 'MM/DD/YYYY' : 'DD/MM/YYYY'} (change in Settings if needed).</p>
            )}
            {result.detected === 0 && (
              <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
                <b>No villa scouting reports were detected.</b> Reports must start with a heading such as “VILLA SCOUTING REPORT” followed by labelled fields (Villa Name, Address, Owner Name…). Check that you selected the right group chat.
              </div>
            )}
            {result.skipped.length > 0 && (
              <details className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
                <summary className="cursor-pointer font-semibold">{result.skipped.length} message(s) mention a report heading but had too little information to extract</summary>
                <ul className="mt-2 space-y-1 text-xs">
                  {result.skipped.slice(0, 20).map((s, i) => <li key={i}><b>{s.sender || 'Unknown'}</b> · {s.timestampText}: {s.preview}</li>)}
                </ul>
              </details>
            )}
          </div>

          {result.detected > 0 && (
            <>
              <DateFilter />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-400">{dateFiltered.length} report(s) match your selection{incompleteCount ? ` · ${incompleteCount} have missing information` : ''}.</p>
                <div className="flex gap-2">
                  <Link to="/reports" className="btn-primary">Preview &amp; correct reports <ArrowRight className="h-4 w-4" /></Link>
                </div>
              </div>
            </>
          )}
        </motion.div>
      )}
    </div>
  );
}
