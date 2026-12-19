import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { filterByDate, isFilterActive, validateFilter } from '../utils/dateFilter.js';
import { findDuplicateGroups, unresolvedGroups } from '../utils/duplicateDetector.js';
import { isMissing } from '../utils/reportExtractor.js';

const SETTINGS_KEY = 'vsrm.settings.v1';
const HISTORY_KEY = 'vsrm.history.v1';

export const DEFAULT_SETTINGS = {
  appName: 'Villa Scouting Report Manager',
  dateFormat: 'DMY',
  filenamePrefix: 'Villa_Scouting_Reports',
  includeTimestamp: false,
  saveHistory: true,
};

const load = (key, fallback) => {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
};

const Ctx = createContext(null);

export function ReportsProvider({ children }) {
  // Report data lives only in memory (never persisted) to keep contact details private.
  const [reports, setReports] = useState([]);
  const [upload, setUpload] = useState(null); // {fileName, chatFile, at, messages, detected, skipped:[], ...}
  const [filter, setFilter] = useState({ mode: 'range', from: '', to: '' });
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...load(SETTINGS_KEY, {}) }));
  const [history, setHistory] = useState(() => load(HISTORY_KEY, []));

  useEffect(() => save(SETTINGS_KEY, settings), [settings]);
  useEffect(() => save(HISTORY_KEY, history), [history]);
  useEffect(() => { document.title = settings.appName || DEFAULT_SETTINGS.appName; }, [settings.appName]);

  const addHistory = useCallback((entry) => {
    setHistory((h) => (settings.saveHistory ? [{ id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), ...entry }, ...h].slice(0, 40) : h));
  }, [settings.saveHistory]);

  const loadReports = useCallback((list, uploadInfo) => {
    setReports(list);
    setUpload({ ...uploadInfo, at: new Date().toISOString() });
    setFilter({ mode: 'range', from: '', to: '' });
  }, []);

  const updateReport = useCallback((id, patch) => {
    setReports((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }, []);
  const editReport = useCallback((id, patch) => updateReport(id, { ...patch, edited: true }), [updateReport]);
  const deleteReport = useCallback((id) => updateReport(id, { deleted: true }), [updateReport]);
  const toggleReviewed = useCallback((id) => {
    setReports((rs) => rs.map((r) => (r.id === id ? { ...r, reviewed: !r.reviewed } : r)));
  }, []);

  // Duplicate resolution: keep one (delete the rest) or keep all (separate submissions).
  const keepOnlyOne = useCallback((keepId, groupIds) => {
    setReports((rs) => rs.map((r) => (groupIds.includes(r.id) && r.id !== keepId ? { ...r, deleted: true } : r)));
  }, []);
  const keepAll = useCallback((groupIds, key) => {
    setReports((rs) => rs.map((r) => (groupIds.includes(r.id) ? { ...r, dupAckKey: key } : r)));
  }, []);

  const clearData = useCallback(() => {
    setReports([]);
    setUpload(null);
    setFilter({ mode: 'range', from: '', to: '' });
  }, []);
  const clearHistory = useCallback(() => setHistory([]), []);
  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    try { localStorage.removeItem(SETTINGS_KEY); } catch { /* ignore */ }
  }, []);

  const activeReports = useMemo(() => reports.filter((r) => !r.deleted), [reports]);
  const dateFiltered = useMemo(() => filterByDate(activeReports, filter), [activeReports, filter]);
  const filterError = useMemo(() => validateFilter(filter), [filter]);
  const dupGroups = useMemo(() => findDuplicateGroups(reports), [reports]);
  const openDupGroups = useMemo(() => unresolvedGroups(dupGroups), [dupGroups]);
  const agents = useMemo(() => {
    const set = new Set();
    activeReports.forEach((r) => { if (!isMissing(r.reportingAgent)) set.add(r.reportingAgent); });
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [activeReports]);

  // Reports that would be exported right now.
  const exportable = useMemo(() => (filterError ? [] : dateFiltered), [dateFiltered, filterError]);

  const value = {
    reports, activeReports, dateFiltered, exportable, upload, filter, setFilter, filterError, filterActive: isFilterActive(filter),
    settings, setSettings, history, addHistory, clearHistory, resetSettings,
    loadReports, updateReport, editReport, deleteReport, toggleReviewed, keepOnlyOne, keepAll, clearData,
    dupGroups, openDupGroups, agents,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useReports() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useReports must be used inside <ReportsProvider>');
  return v;
}
