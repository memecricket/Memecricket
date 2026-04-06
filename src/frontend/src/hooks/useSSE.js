// ============================================================
// useSSE — React hook for Server-Sent Events (Multi-Match)
// Supports per-match channels and global channel
// Includes auto-reconnect, online/offline detection, and
// heartbeat watchdog for robust connectivity behind ALB
// ============================================================

import { useEffect, useRef, useCallback } from 'react';

/**
 * useSSE — connects to a match-specific or global SSE stream
 * @param {Object} handlers - { event_type: (data) => void }
 * @param {boolean} active - whether to connect
 * @param {string|null} matchId - if provided → /api/events/:matchId; if null → /api/events (global)
 * @param {Function|null} onReconnect - called after reconnection so the page can re-fetch full state
 */
export default function useSSE(handlers, active = true, matchId = null, onReconnect = null) {
    const handlersRef = useRef(handlers);
    handlersRef.current = handlers;

    const onReconnectRef = useRef(onReconnect);
    onReconnectRef.current = onReconnect;

    useEffect(() => {
        if (!active) return;

        const url = matchId
            ? `/api/events/${matchId}`
            : `/api/events`;

        let es;
        let retryTimeout;
        let retryDelay = 1000;
        let wasConnected = false;
        let watchdogTimer;

        // Watchdog: if no message (including pings) for 65s, assume dead
        const WATCHDOG_TIMEOUT = 65000;

        function resetWatchdog() {
            if (watchdogTimer) clearTimeout(watchdogTimer);
            watchdogTimer = setTimeout(() => {
                console.log('[SSE] Watchdog: No message for 65s — forcing reconnect');
                if (es) es.close();
                retryDelay = 1000;
                connect();
            }, WATCHDOG_TIMEOUT);
        }

        function connect() {
            if (es) {
                try { es.close(); } catch { /* ignore */ }
            }

            es = new EventSource(url);

            es.onopen = () => {
                retryDelay = 1000; // reset backoff on success
                resetWatchdog();

                // If this is a RECONNECTION (not initial), trigger full re-fetch
                if (wasConnected && onReconnectRef.current) {
                    console.log('[SSE] Reconnected — triggering full state re-fetch');
                    onReconnectRef.current();
                }
                wasConnected = true;
            };

            es.onmessage = (event) => {
                resetWatchdog(); // Any message resets the watchdog

                try {
                    const parsed = JSON.parse(event.data);
                    const { type, data } = parsed;

                    // Silently ignore ping messages (just reset watchdog)
                    if (type === 'ping') return;

                    if (type && handlersRef.current[type]) {
                        handlersRef.current[type](data);
                    }
                } catch (err) {
                    console.error('SSE parse error:', err);
                }
            };

            es.onerror = () => {
                es.close();
                if (watchdogTimer) clearTimeout(watchdogTimer);
                // Exponential backoff: 1s → 2s → 4s → max 8s
                retryTimeout = setTimeout(() => {
                    retryDelay = Math.min(retryDelay * 2, 8000);
                    connect();
                }, retryDelay);
            };
        }

        // Force-reconnect helper (called by online event)
        function forceReconnect() {
            console.log('[SSE] Network online detected — forcing reconnect');
            if (retryTimeout) clearTimeout(retryTimeout);
            if (watchdogTimer) clearTimeout(watchdogTimer);
            if (es) {
                try { es.close(); } catch { /* ignore */ }
            }
            retryDelay = 1000;
            // Small delay to let network stabilize
            setTimeout(() => connect(), 500);
        }

        // Browser online/offline event listeners
        function handleOnline() {
            forceReconnect();
        }

        function handleOffline() {
            console.log('[SSE] Network offline detected');
            // The handlers can check navigator.onLine for UI updates
        }

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        connect();

        return () => {
            if (es) es.close();
            if (retryTimeout) clearTimeout(retryTimeout);
            if (watchdogTimer) clearTimeout(watchdogTimer);
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, [active, matchId]);
}
