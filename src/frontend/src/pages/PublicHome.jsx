// ============================================================
// PublicHome — Home page listing all matches for spectators
// Route: /
// ============================================================

import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import * as api from '../api';
import useSSE from '../hooks/useSSE';
import BrandLogo from '../components/BrandLogo';
import ThemeToggle from '../components/ThemeToggle';

const getFlag = (team) => {
    const flags = {
        IND: '🇮🇳', PAK: '🇵🇰', ENG: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', AUS: '🇦🇺',
        SA: '🇿🇦', NZ: '🇳🇿', WI: '🏝️', SL: '🇱🇰', BAN: '🇧🇩', AFG: '🇦🇫',
    };
    return flags[team?.toUpperCase()] || '🏏';
};

export default function PublicHome() {
    const [matches, setMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isConnected, setIsConnected] = useState(false);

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
        fetchMatches();
    }, [fetchMatches]);

    // Global SSE to auto-refresh match list
    const sseHandlers = {
        match_created: () => fetchMatches(),
        match_updated: () => fetchMatches(),
        match_deleted: () => fetchMatches(),
    };

    useSSE(sseHandlers, true, null, fetchMatches);

    const liveMatches = matches.filter((m) => m.match_status === 'live');
    const completedMatches = matches.filter((m) => m.match_status === 'completed');
    const setupMatches = matches.filter((m) => m.match_status === 'setup');

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 transition-colors duration-300">
            {/* Header */}
            <div className="bg-slate-900 text-white shadow-xl" style={{ borderBottom: '4px solid #FACC15' }}>
                <div className="max-w-4xl mx-auto w-full px-4 py-6">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center space-x-3">
                            <BrandLogo className="w-48 h-auto" />
                        </div>
                        <div className="flex items-center space-x-3">
                            {isConnected ? (
                                <Wifi size={14} className="text-emerald-400" />
                            ) : (
                                <WifiOff size={14} className="text-red-400" />
                            )}
                            <ThemeToggle />
                        </div>
                    </div>
                    <p className="text-slate-400 text-sm mt-2">
                        Live Cricket Scoring Dashboard
                    </p>
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-4 py-8">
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
                            No Matches Yet
                        </h2>
                        <p className="text-slate-500 text-sm">
                            Check back soon for live coverage.
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Live Matches */}
                        {liveMatches.length > 0 && (
                            <section className="mb-10">
                                <div className="flex items-center gap-2 mb-4">
                                    <span className="text-[10px] font-bold bg-red-500 text-white px-2 py-0.5 rounded-full animate-pulse">
                                        LIVE
                                    </span>
                                    <h2 className="text-lg font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                                        Live Matches
                                    </h2>
                                </div>
                                <div className="grid gap-4">
                                    {liveMatches.map((m) => (
                                        <Link
                                            key={m.id}
                                            to={`/match/${m.id}`}
                                            className="block bg-white dark:bg-slate-900 rounded-2xl border-2 border-red-200 dark:border-red-900/50 shadow-lg hover:shadow-xl transition-all hover:scale-[1.01] overflow-hidden"
                                        >
                                            <div className="p-5">
                                                <div className="flex justify-between items-start mb-3">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs font-bold bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-full">
                                                            🔴 LIVE
                                                        </span>
                                                        <span className="text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                                                            {m.match_format || 'T20'}
                                                        </span>
                                                    </div>
                                                    <span className="text-xs text-slate-400">
                                                        INN {m.inning || 1}
                                                    </span>
                                                </div>

                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-baseline gap-3">
                                                        <span className="text-xl font-black">
                                                            {getFlag(m.team1)}{' '}
                                                            {m.team1 || '???'}
                                                        </span>
                                                        <span className="text-slate-400 text-sm">
                                                            vs
                                                        </span>
                                                        <span className="text-xl font-black">
                                                            {getFlag(m.team2)}{' '}
                                                            {m.team2 || '???'}
                                                        </span>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="text-2xl font-black tabular-nums">
                                                            {m.score ?? 0}/{m.wickets ?? 0}
                                                        </div>
                                                        <div className="text-sm text-slate-400 tabular-nums">
                                                            ({Number(m.overs || 0).toFixed(1)})
                                                        </div>
                                                    </div>
                                                </div>

                                                {m.equation && (
                                                    <div className="mt-3 text-xs font-bold text-amber-600 dark:text-amber-500 bg-amber-50 dark:bg-amber-900/20 px-3 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800/50 text-center">
                                                        {m.equation}
                                                    </div>
                                                )}

                                                {m.venue && (
                                                    <div className="mt-2 text-[11px] text-slate-400">
                                                        📍 {m.venue}
                                                    </div>
                                                )}
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Upcoming / Setup */}
                        {setupMatches.length > 0 && (
                            <section className="mb-10">
                                <h2 className="text-lg font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
                                    Upcoming
                                </h2>
                                <div className="grid gap-3">
                                    {setupMatches.map((m) => (
                                        <div
                                            key={m.id}
                                            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 opacity-70"
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-baseline gap-2">
                                                    <span className="font-bold text-slate-700 dark:text-slate-300">
                                                        {getFlag(m.team1)}{' '}
                                                        {m.team1 || 'TBD'}
                                                    </span>
                                                    <span className="text-slate-400 text-xs">
                                                        vs
                                                    </span>
                                                    <span className="font-bold text-slate-700 dark:text-slate-300">
                                                        {getFlag(m.team2)}{' '}
                                                        {m.team2 || 'TBD'}
                                                    </span>
                                                </div>
                                                <span className="text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full uppercase">
                                                    Setting Up
                                                </span>
                                            </div>
                                            {m.title && (
                                                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-medium">
                                                    {m.title}
                                                </div>
                                            )}
                                            {m.venue && (
                                                <div className="mt-1 text-[11px] text-slate-400">
                                                    📍 {m.venue}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Completed */}
                        {completedMatches.length > 0 && (
                            <section>
                                <h2 className="text-lg font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
                                    Completed
                                </h2>
                                <div className="grid gap-3">
                                    {completedMatches.map((m) => (
                                        <Link
                                            key={m.id}
                                            to={`/match/${m.id}`}
                                            className="block bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-baseline gap-2">
                                                    <span className="font-bold text-slate-700 dark:text-slate-300">
                                                        {getFlag(m.team1)}{' '}
                                                        {m.team1}
                                                    </span>
                                                    <span className="text-slate-400 text-xs">
                                                        vs
                                                    </span>
                                                    <span className="font-bold text-slate-700 dark:text-slate-300">
                                                        {getFlag(m.team2)}{' '}
                                                        {m.team2}
                                                    </span>
                                                    <span className="text-sm font-bold text-slate-500 ml-2">
                                                        {m.score ?? 0}/{m.wickets ?? 0}
                                                    </span>
                                                </div>
                                                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full uppercase">
                                                    Completed
                                                </span>
                                            </div>
                                            {m.equation && (
                                                <div className="mt-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                                    {m.equation}
                                                </div>
                                            )}
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
