import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Database, Calendar, CheckCircle2, AlertTriangle, Download, RefreshCw, Search, ShieldCheck, User } from 'lucide-react';
import { getScanHistory, isSupabaseConfigured } from '../services/supabase';

const History = () => {
    const [scans, setScans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDiagnosis, setFilterDiagnosis] = useState('ALL');

    const fetchHistory = async () => {
        setLoading(true);
        const { data } = await getScanHistory(50);
        setScans(data || []);
        setLoading(false);
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    const filteredScans = scans.filter(scan => {
        const matchesSearch = (scan.patient_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                              (scan.patient_id || '').toLowerCase().includes(searchTerm.toLowerCase());
        const matchesDiagnosis = filterDiagnosis === 'ALL' ||
                                 (scan.diagnosis || '').toUpperCase() === filterDiagnosis;
        return matchesSearch && matchesDiagnosis;
    });

    return (
        <div className="max-w-6xl mx-auto space-y-8 pb-16">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                        <Database className="text-blue-500" />
                        Clinical Scan Records
                    </h1>
                    <p className="text-slate-600 dark:text-slate-400 mt-1">
                        History of evaluated eye screenings synchronized with Supabase Cloud
                    </p>
                </div>

                <button
                    onClick={fetchHistory}
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition shadow-md shadow-blue-500/20 disabled:opacity-50 self-start md:self-auto"
                >
                    <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                    Refresh Records
                </button>
            </div>

            {/* Supabase Connection Status Banner */}
            {!isSupabaseConfigured && (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex items-start gap-3">
                    <AlertTriangle className="text-amber-500 flex-shrink-0 mt-0.5" size={20} />
                    <div>
                        <h4 className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                            Supabase Cloud Not Connected
                        </h4>
                        <p className="text-xs text-amber-600/90 dark:text-amber-400 mt-1">
                            To persist scans to the cloud across devices, add your <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to your environment variables or Vercel dashboard.
                        </p>
                    </div>
                </div>
            )}

            {/* Search & Filter Bar */}
            <div className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm border border-slate-200 dark:border-slate-700/60 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="relative w-full sm:w-80">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search patient name or ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                    />
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                    <span className="text-xs text-slate-500 font-medium">Filter:</span>
                    <button
                        onClick={() => setFilterDiagnosis('ALL')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                            filterDiagnosis === 'ALL'
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                        }`}
                    >
                        All ({scans.length})
                    </button>
                    <button
                        onClick={() => setFilterDiagnosis('CATARACT')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                            filterDiagnosis === 'CATARACT'
                                ? 'bg-amber-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                        }`}
                    >
                        Cataract
                    </button>
                    <button
                        onClick={() => setFilterDiagnosis('NORMAL')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                            filterDiagnosis === 'NORMAL'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                        }`}
                    >
                        Normal
                    </button>
                </div>
            </div>

            {/* Records List / Table */}
            {loading ? (
                <div className="py-20 text-center text-slate-500">
                    <RefreshCw className="animate-spin mx-auto mb-3 text-blue-500" size={28} />
                    <p className="text-sm">Loading records from Supabase...</p>
                </div>
            ) : filteredScans.length === 0 ? (
                <div className="py-16 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-3xl bg-slate-50/50 dark:bg-slate-800/20">
                    <ShieldCheck className="mx-auto text-slate-400 mb-3" size={40} />
                    <h3 className="text-base font-semibold text-slate-700 dark:text-slate-300">
                        {scans.length === 0 ? "No scan records yet" : "No matching records found"}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                        {scans.length === 0
                            ? "Complete your first eye scan on the Analyze page to automatically log it here."
                            : "Try searching with a different patient name or clear filters."}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredScans.map((scan) => {
                        const isCataract = (scan.diagnosis || '').toLowerCase().includes('cataract');
                        return (
                            <motion.div
                                key={scan.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-5 space-y-4 shadow-sm hover:shadow-md transition"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
                                            <User size={18} />
                                        </div>
                                        <div>
                                            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                                                {scan.patient_name || 'Anonymous Patient'}
                                            </h4>
                                            {scan.patient_id && (
                                                <p className="text-xs text-slate-500 font-mono">ID: {scan.patient_id}</p>
                                            )}
                                        </div>
                                    </div>

                                    <span
                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                                            isCataract
                                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                        }`}
                                    >
                                        {isCataract ? <AlertTriangle size={12} /> : <CheckCircle2 size={12} />}
                                        {scan.diagnosis}
                                    </span>
                                </div>

                                <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl">
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Confidence Score:</span>
                                        <span className="font-semibold">{scan.confidence}%</span>
                                    </div>
                                    {scan.severity && (
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Clinical Stage:</span>
                                            <span className="font-semibold">{scan.severity}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between items-center text-[11px] text-slate-400 pt-1 border-t border-slate-200/50 dark:border-slate-800">
                                        <span className="flex items-center gap-1">
                                            <Calendar size={12} />
                                            {new Date(scan.created_at).toLocaleDateString()}
                                        </span>
                                        <span>{new Date(scan.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    </div>
                                </div>

                                {scan.report_url && (
                                    <a
                                        href={scan.report_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 bg-slate-100 dark:bg-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 transition"
                                    >
                                        <Download size={14} />
                                        Download PDF Report
                                    </a>
                                )}
                            </motion.div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default History;
