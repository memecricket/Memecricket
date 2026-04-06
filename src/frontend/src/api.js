// ============================================================
// Frontend API Layer — Multi-Match
// All calls scoped by matchId; uses Vite proxy (/api prefix)
// ============================================================

const API_BASE = '';  // uses Vite proxy in dev, Nginx proxy in prod

// ── MATCHES ──────────────────────────────────────────────────

export async function getMatches() {
    const res = await fetch(`${API_BASE}/api/matches`);
    if (!res.ok) throw new Error('Failed to fetch matches');
    return res.json();
}

export async function createMatch(data) {
    const res = await fetch(`${API_BASE}/api/matches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create match');
    return res.json();
}

export async function deleteMatch(matchId) {
    const res = await fetch(`${API_BASE}/api/matches/${matchId}`, {
        method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete match');
    return res.json();
}

// ── MATCH STATE ──────────────────────────────────────────────

export async function getMatchState(matchId) {
    const res = await fetch(`${API_BASE}/api/match-state/${matchId}`);
    if (!res.ok) throw new Error('Failed to fetch match state');
    return res.json();
}

export async function updateMatchState(matchId, data) {
    const res = await fetch(`${API_BASE}/api/match-state/${matchId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update match state');
    return res.json();
}

// ── COMMENTARY ───────────────────────────────────────────────

export async function getCommentary(matchId) {
    const res = await fetch(`${API_BASE}/api/commentary/${matchId}`);
    if (!res.ok) throw new Error('Failed to fetch commentary');
    return res.json();
}

export async function insertCommentary(matchId, data) {
    const res = await fetch(`${API_BASE}/api/commentary/${matchId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to insert commentary');
    return res.json();
}

export async function insertCommentaryBulk(matchId, items) {
    const res = await fetch(`${API_BASE}/api/commentary/${matchId}/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(items),
    });
    if (!res.ok) throw new Error('Failed to insert bulk commentary');
    return res.json();
}

export async function updateCommentary(matchId, id, data) {
    const res = await fetch(`${API_BASE}/api/commentary/${matchId}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update commentary');
    return res.json();
}

export async function deleteCommentary(matchId, id) {
    const res = await fetch(`${API_BASE}/api/commentary/${matchId}/${id}`, {
        method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete commentary');
    return res.json();
}

export async function deleteAllCommentary(matchId) {
    const res = await fetch(`${API_BASE}/api/commentary/${matchId}`, {
        method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete all commentary');
    return res.json();
}

// ── ROSTER ───────────────────────────────────────────────────

export async function getRoster(matchId) {
    const res = await fetch(`${API_BASE}/api/roster/${matchId}`);
    if (!res.ok) throw new Error('Failed to fetch roster');
    return res.json();
}

export async function insertRoster(matchId, data) {
    const res = await fetch(`${API_BASE}/api/roster/${matchId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to insert roster');
    return res.json();
}

export async function updateRosterEntry(matchId, data) {
    const res = await fetch(`${API_BASE}/api/roster/${matchId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update roster entry');
    return res.json();
}

export async function bulkUpdateRoster(matchId, items) {
    const res = await fetch(`${API_BASE}/api/roster/${matchId}/bulk`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(items),
    });
    if (!res.ok) throw new Error('Failed to bulk update roster');
    return res.json();
}

export async function deleteAllRoster(matchId) {
    const res = await fetch(`${API_BASE}/api/roster/${matchId}`, {
        method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete roster');
    return res.json();
}

export async function resetAllRosterStats(matchId) {
    const res = await fetch(`${API_BASE}/api/roster/${matchId}/reset-all`, {
        method: 'PUT',
    });
    if (!res.ok) throw new Error('Failed to reset roster stats');
    return res.json();
}

export async function queryRoster(matchId, params) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/api/roster/${matchId}/query?${query}`);
    if (!res.ok) throw new Error('Failed to query roster');
    return res.json();
}

// ── AUTH ──────────────────────────────────────────────────────

export async function verifyAuth(password) {
    const res = await fetch(`${API_BASE}/api/auth/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
    });
    return res.json();
}

// ── ANIMATIONS ───────────────────────────────────────────────

export async function triggerAnimation(matchId, animationType) {
    const res = await fetch(`${API_BASE}/api/animation/${matchId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ animation_type: animationType }),
    });
    if (!res.ok) throw new Error('Failed to trigger animation');
    return res.json();
}

// ── SSE URL helpers ──────────────────────────────────────────

export function getSSEUrl(matchId) {
    return `${API_BASE}/api/events/${matchId}`;
}

export function getGlobalSSEUrl() {
    return `${API_BASE}/api/events`;
}
