// ============================================================
// AdminHome — Admin dashboard for creating/managing matches
// Route: /admin (protected by AdminAuth)
// ============================================================

import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Trash2, Wifi, WifiOff, RefreshCw, LockOpen } from 'lucide-react';
import * as api from '../api';
import useSSE from '../hooks/useSSE';
import AdminAuth from './AdminAuth';
import BrandLogo from '../components/BrandLogo';
import ThemeToggle from '../components/ThemeToggle';

const getFlag = (team) => {
    const flags = {
        IND: '🇮🇳', PAK: '🇵🇰', ENG: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', AUS: '🇦🇺',
        SA: '🇿🇦', NZ: '🇳🇿', WI: '🏝️', SL: '🇱🇰', BAN: '🇧🇩', AFG: '🇦🇫',
    };
    return flags[team?.toUpperCase()] || '🏏';
};

export default function AdminHome() {
    const [isAuthenticated, setIsAuthenticated] = useState(
        localStorage.getItem('isAdminEnabled') === 'true'
    );
    const [matches, setMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isConnected, setIsConnected] = useState(false);
    const [showCreate, setShowCreate] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newTeam1, setNewTeam1] = useState('');
    const [newTeam2, setNewTeam2] = useState('');
    const [newVenue, setNewVenue] = useState('');
    const [newFormat, setNewFormat] = useState('T20');
    const navigate = useNavigate();

    const fetchMatches = useCallback(async () => {
        try {
            const data = await api.getMatches();
            setMatches(data);
            setIsConnected(true);
        } catch (e) {
            console.error('Fetch matches error:', e);
            setIsConnected(false);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isAuthenticated) fetchMatches();
    }, [isAuthenticated, fetchMatches]);

    // Global SSE to auto-refresh match list
    const sseHandlers = {
        match_created: () => fetchMatches(),
        match_updated: () => fetchMatches(),
        match_deleted: () => fetchMatches(),
    };

    useSSE(sseHandlers, isAuthenticated, null, fetchMatches);

    const handleCreateMatch = async () => {
        if (!newTeam1.trim() || !newTeam2.trim()) {
            alert('Please enter both team names.');
            return;
        }
        try {
            const match = await api.createMatch({
                title: newTitle.trim() || `${newTeam1.trim()} vs ${newTeam2.trim()}`,
                team1: newTeam1.trim(),
                team2: newTeam2.trim(),
                venue: newVenue.trim(),
                match_format: newFormat,
            });
            setShowCreate(false);
            setNewTitle('');
            setNewTeam1('');
            setNewTeam2('');
            setNewVenue('');
            setNewFormat('T20');
            navigate(`/admin/match/${match.id}`);
        } catch (e) {
            console.error('Create match error:', e);
            alert('Failed to create match.');
        }
    };

    const handleDeleteMatch = async (matchId, e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!window.confirm('Delete this match and ALL its data? This cannot be undone.')) return;
        try {
            await api.deleteMatch(matchId);
            fetchMatches();
        } catch (err) {
            console.error('Delete match error:', err);
        }
    };

    if (!isAuthenticated) return <AdminAuth onLogin={() => setIsAuthenticated(true)} />;

    return (
        <div className="min-h-screen bg-slate-100 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 transition-colors duration-300">
            {/* Header */}
            <div className="bg-slate-900 text-white shadow-xl" style={{ borderBottom: '4px solid #FACC15' }}>
                <div className="max-w-4xl mx-auto w-full px-4 py-5">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center space-x-3">
                            <BrandLogo className="w-40 sm:w-48 h-auto" />
                            <span className="text-[10px] font-bold bg-rose-600 text-white px-2 py-0.5 rounded-full animate-pulse">
                                ADMIN
                            </span>
                        </div>
                        <div className="flex items-center space-x-3">
                            {isConnected ? (
                                <Wifi size={14} className="text-emerald-400" />
                            ) : (
                                <WifiOff size={14} className="text-red-400" />
                            )}
                            <ThemeToggle />
                            <button
                                onClick={() => {
                                    localStorage.removeItem('isAdminEnabled');
                                    window.location.reload();
                                }}
                                className="text-slate-400 font-bold text-[10px] hover:bg-slate-800 px-2 py-1 rounded transition flex items-center"
                            >
                                <LockOpen size={12} className="mr-0.5" />
                                Out
                            </button>
                        </div>
                    </div>
                    <p className="text-slate-400 text-sm mt-2">
                        Manage all your live matches
                    </p>
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-4 py-6">
                {/* Create Match Button */}
                <button
                    onClick={() => setShowCreate(!showCreate)}
                    className="w-full mb-6 py-4 bg-white dark:bg-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl text-slate-500 dark:text-slate-400 font-bold text-sm uppercase tracking-wider hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:border-blue-400 dark:hover:border-blue-600 transition-all flex items-center justify-center gap-2"
                >
                    <Plus size={18} />
                    {showCreate ? 'Cancel' : 'Create New Match'}
                </button>

                {/* Create Match Form */}
                {showCreate && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg p-6 mb-6 transition-colors duration-300">
                        <h3 className="text-lg font-black text-slate-700 dark:text-slate-200 mb-4">
                            New Match
                        </h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                                    Title (optional)
                                </label>
                                <input
                                    type="text"
                                    value={newTitle}
                                    onChange={(e) => setNewTitle(e.target.value)}
                                    placeholder="e.g. World Cup Final"
                                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-blue-500 outline-none transition-colors"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                                        Team 1
                                    </label>
                                    <input
                                        type="text"
                                        value={newTeam1}
                                        onChange={(e) => setNewTeam1(e.target.value)}
                                        placeholder="e.g. IND"
                                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-blue-500 outline-none transition-colors"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                                        Team 2
                                    </label>
                                    <input
                                        type="text"
                                        value={newTeam2}
                                        onChange={(e) => setNewTeam2(e.target.value)}
                                        placeholder="e.g. PAK"
                                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-blue-500 outline-none transition-colors"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                                    Venue
                                </label>
                                <input
                                    type="text"
                                    value={newVenue}
                                    onChange={(e) => setNewVenue(e.target.value)}
                                    placeholder="e.g. Wankhede Stadium"
                                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-blue-500 outline-none transition-colors"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                                    Format
                                </label>
                                <div className="flex gap-2">
                                    {['T20', 'ODI', 'TEST'].map((f) => (
                                        <button
                                            key={f}
                                            onClick={() => setNewFormat(f)}
                                            className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-colors ${
                                                newFormat === f
                                                    ? 'bg-blue-600 text-white shadow-lg'
                                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                                            }`}
                                        >
                                            {f}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <button
                                onClick={handleCreateMatch}
                                className="w-full py-3.5 text-white font-black text-sm uppercase tracking-widest rounded-xl shadow-lg hover:scale-[1.02] active:scale-95 transition-all"
                                style={{
                                    background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                }}
                            >
                                🏏 Create Match
                            </button>
                        </div>
                    </div>
                )}

                {/* Match List */}
                {loading ? (
                    <div className="text-center py-20">
                        <RefreshCw className="mx-auto mb-3 w-8 h-8 animate-spin text-slate-400" />
                        <p className="text-slate-500 text-sm font-medium">
                            Loading matches...
                        </p>
                    </div>
                ) : matches.length === 0 ? (
                    <div className="text-center py-20">
                        <div className="text-6xl mb-4">🏏</div>
                        <h2 className="text-xl font-black text-slate-400 mb-2">
                            No Matches Created
                        </h2>
                        <p className="text-slate-500 text-sm">
                            Click "Create New Match" to get started.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {matches.map((m) => {
                            const isLive = m.match_status === 'live';
                            const isSetup = m.match_status === 'setup';
                            const isCompleted = m.match_status === 'completed';

                            return (
                                <div key={m.id} className="relative group">
                                    <Link
                                        to={`/admin/match/${m.id}`}
                                        className={`block bg-white dark:bg-slate-900 rounded-2xl border shadow-sm hover:shadow-lg transition-all hover:scale-[1.005] overflow-hidden ${
                                            isLive
                                                ? 'border-red-200 dark:border-red-900/50'
                                                : isCompleted
                                                ? 'border-emerald-200 dark:border-emerald-900/50'
                                                : 'border-slate-200 dark:border-slate-800'
                                        }`}
                                    >
                                        <div className="p-5">
                                            <div className="flex justify-between items-start mb-2">
                                                <div className="flex items-center gap-2">
                                                    {isLive && (
                                                        <span className="text-[10px] font-bold bg-red-500 text-white px-2 py-0.5 rounded-full animate-pulse">
                                                            LIVE
                                                        </span>
                                                    )}
                                                    {isSetup && (
                                                        <span className="text-[10px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded-full uppercase">
                                                            Setup
                                                        </span>
                                                    )}
                                                    {isCompleted && (
                                                        <span className="text-[10px] font-bold bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full uppercase">
                                                            Done
                                                        </span>
                                                    )}
                                                    <span className="text-[10px] text-slate-400 font-bold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                                                        {m.match_format || 'T20'}
                                                    </span>
                                                    {m.title && (
                                                        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                                            {m.title}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-[9px] text-slate-400 font-mono">
                                                    {m.id}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between">
                                                <div className="flex items-baseline gap-2">
                                                    <span className="text-lg font-black">
                                                        {getFlag(m.team1)}{' '}
                                                        {m.team1 || 'TBD'}
                                                    </span>
                                                    <span className="text-slate-400 text-sm">
                                                        vs
                                                    </span>
                                                    <span className="text-lg font-black">
                                                        {getFlag(m.team2)}{' '}
                                                        {m.team2 || 'TBD'}
                                                    </span>
                                                </div>
                                                {!isSetup && (
                                                    <div className="text-right">
                                                        <span className="text-xl font-black tabular-nums">
                                                            {m.score ?? 0}/{m.wickets ?? 0}
                                                        </span>
                                                        <span className="text-sm text-slate-400 ml-1 tabular-nums">
                                                            ({Number(m.overs || 0).toFixed(1)})
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            {m.equation && (
                                                <div className="mt-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                                                    {m.equation}
                                                </div>
                                            )}
                                            {m.venue && (
                                                <div className="mt-1 text-[11px] text-slate-400">
                                                    📍 {m.venue}
                                                </div>
                                            )}
                                        </div>
                                    </Link>

                                    {/* Delete button */}
                                    <button
                                        onClick={(e) => handleDeleteMatch(m.id, e)}
                                        className="absolute top-3 right-3 bg-white/80 dark:bg-slate-800/80 p-2 rounded-full text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
