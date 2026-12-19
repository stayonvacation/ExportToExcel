import { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/Sidebar.jsx';
import Header from './components/Header.jsx';
import Dashboard from './pages/Dashboard.jsx';
import UploadChat from './pages/UploadChat.jsx';
import ScoutingReports from './pages/ScoutingReports.jsx';
import ExportExcel from './pages/ExportExcel.jsx';
import Settings from './pages/Settings.jsx';
import { ReportsProvider } from './hooks/useReports.jsx';

function Shell() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('vsrm.sidebar') === '1');
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => { try { localStorage.setItem('vsrm.sidebar', collapsed ? '1' : '0'); } catch { /* ignore */ } }, [collapsed]);
  useEffect(() => setMobileOpen(false), [location.pathname]);

  return (
    <div className="min-h-screen">
      <Sidebar collapsed={collapsed} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className={`transition-all duration-300 lg:pr-3 ${collapsed ? 'lg:pl-[108px]' : 'lg:pl-[280px]'}`}>
        <Header collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} onOpenMobile={() => setMobileOpen(true)} />
        <main className="p-3 pb-10 lg:px-0">
          <AnimatePresence mode="wait">
            <motion.div key={location.pathname} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
              <Routes location={location}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/upload" element={<UploadChat />} />
                <Route path="/reports" element={<ScoutingReports />} />
                <Route path="/export" element={<ExportExcel />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Dashboard />} />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <Toaster position="top-right" toastOptions={{ style: { background: '#111a46', color: '#e2e8f0', border: '1px solid rgba(255,255,255,.12)' }, duration: 4500 }} />
    </div>
  );
}

export default function App() {
  return (
    <ReportsProvider>
      <Shell />
    </ReportsProvider>
  );
}
