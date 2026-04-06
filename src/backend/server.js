// ============================================================
// Cricket Scoring API — Express Backend Server (Multi-Match)
// Provides REST API + SSE for the 4-container architecture
// ============================================================

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const redis = require('redis');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ── PostgreSQL Connection ────────────────────────────────────
const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgres://cricket:cricket123@localhost:5432/cricket_db',
});

// ── Redis Connection ─────────────────────────────────────────
let redisClient;
let redisReady = false;

async function initRedis() {
    try {
        redisClient = redis.createClient({
            url: process.env.REDIS_URL || 'redis://localhost:6379',
        });
        redisClient.on('error', (err) => console.error('Redis error:', err));
        redisClient.on('ready', () => { redisReady = true; console.log('Redis connected'); });
        await redisClient.connect();
    } catch (err) {
        console.error('Redis connection failed, running without cache:', err.message);
    }
}

// Cache helpers
async function cacheGet(key) {
    if (!redisReady) return null;
    try {
        const val = await redisClient.get(key);
        return val ? JSON.parse(val) : null;
    } catch { return null; }
}

async function cacheSet(key, data, ttlSeconds = 2) {
    if (!redisReady) return;
    try {
        await redisClient.set(key, JSON.stringify(data), { EX: ttlSeconds });
    } catch { /* ignore cache errors */ }
}

async function cacheInvalidate(...keys) {
    if (!redisReady) return;
    try {
        await redisClient.del(keys);
    } catch { /* ignore */ }
}


// ── SSE — Per-Match Channels ─────────────────────────────────
// Map<matchId, Set<Response>>
const sseChannels = new Map();

function addSSEClient(matchId, res) {
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
    });
    res.write('data: {"type":"connected"}\n\n');

    if (!sseChannels.has(matchId)) {
        sseChannels.set(matchId, new Set());
    }
    sseChannels.get(matchId).add(res);

    res.on('close', () => {
        const ch = sseChannels.get(matchId);
        if (ch) {
            ch.delete(res);
            if (ch.size === 0) sseChannels.delete(matchId);
        }
    });
}

function broadcastSSE(matchId, eventType, data) {
    const payload = JSON.stringify({ type: eventType, data });
    const ch = sseChannels.get(matchId);
    if (!ch) return;
    for (const client of ch) {
        client.write(`data: ${payload}\n\n`);
    }
}

// ── SSE — Global Channel (for home pages) ────────────────────
const globalSSEClients = new Set();

function addGlobalSSEClient(res) {
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
    });
    res.write('data: {"type":"connected"}\n\n');
    globalSSEClients.add(res);
    res.on('close', () => globalSSEClients.delete(res));
}

function broadcastGlobalSSE(eventType, data) {
    const payload = JSON.stringify({ type: eventType, data });
    for (const client of globalSSEClients) {
        client.write(`data: ${payload}\n\n`);
    }
}

// SSE endpoints
app.get('/api/events/:matchId', (req, res) => {
    addSSEClient(req.params.matchId, res);
});

app.get('/api/events', (req, res) => {
    addGlobalSSEClient(res);
});

// SSE Heartbeat — prevents AWS ALB from killing idle connections (60s timeout)
setInterval(() => {
    const ping = JSON.stringify({ type: 'ping' });
    // Ping all match-specific channels
    for (const [, clients] of sseChannels) {
        for (const client of clients) {
            try { client.write(`data: ${ping}\n\n`); } catch { /* client gone */ }
        }
    }
    // Ping global channel
    for (const client of globalSSEClients) {
        try { client.write(`data: ${ping}\n\n`); } catch { /* client gone */ }
    }
}, 45000);

// Animation broadcast endpoint (admin-triggered, SSE to public viewers)
app.post('/api/animation/:matchId', (req, res) => {
    const { matchId } = req.params;
    const { animation_type } = req.body;
    if (!animation_type) return res.status(400).json({ error: 'animation_type required' });
    broadcastSSE(matchId, 'animation_trigger', { animation_type });
    res.json({ success: true, animation_type });
});


// ══════════════════════════════════════════════════════════════
// MATCHES ROUTES
// ══════════════════════════════════════════════════════════════

// GET all matches (with summary scores from match_state)
app.get('/api/matches', async (req, res) => {
    try {
        const cached = await cacheGet('matches_list');
        if (cached) return res.json(cached);

        const { rows } = await pool.query(
            `SELECT m.*, ms.score, ms.wickets, ms.overs, ms.inning,
                    ms.target_score, ms.equation
             FROM matches m
             LEFT JOIN match_state ms ON ms.match_id = m.id
             ORDER BY m.created_at DESC`
        );
        await cacheSet('matches_list', rows, 5);
        res.json(rows);
    } catch (err) {
        console.error('GET /api/matches error:', err);
        res.status(500).json({ error: err.message });
    }
});

// POST create a new match
app.post('/api/matches', async (req, res) => {
    try {
        const { title, team1, team2, venue, match_format } = req.body;
        const id = crypto.randomBytes(6).toString('hex'); // 12-char id

        await pool.query(
            `INSERT INTO matches (id, title, team1, team2, venue, match_format)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [id, title || '', team1 || '', team2 || '', venue || '', match_format || 'T20']
        );

        // Create corresponding match_state row
        await pool.query(
            `INSERT INTO match_state (id, match_id, team1, team2, venue, match_format)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [id, id, team1 || '', team2 || '', venue || '', match_format || 'T20']
        );

        const { rows } = await pool.query(
            'SELECT * FROM matches WHERE id = $1',
            [id]
        );

        await cacheInvalidate('matches_list');
        broadcastGlobalSSE('match_created', rows[0]);
        res.status(201).json(rows[0]);
    } catch (err) {
        console.error('POST /api/matches error:', err);
        res.status(500).json({ error: err.message });
    }
});

// DELETE a match (cascade deletes match_state, commentary, roster)
app.delete('/api/matches/:matchId', async (req, res) => {
    try {
        const { matchId } = req.params;
        await pool.query('DELETE FROM matches WHERE id = $1', [matchId]);
        await cacheInvalidate('matches_list', `match_state:${matchId}`,
            `commentary:${matchId}`, `roster:${matchId}`);
        broadcastGlobalSSE('match_deleted', { id: matchId });
        res.json({ success: true });
    } catch (err) {
        console.error('DELETE /api/matches/:matchId error:', err);
        res.status(500).json({ error: err.message });
    }
});


// ══════════════════════════════════════════════════════════════
// MATCH STATE ROUTES (scoped by matchId)
// ══════════════════════════════════════════════════════════════

// GET match state by matchId
app.get('/api/match-state/:matchId', async (req, res) => {
    try {
        const { matchId } = req.params;
        const cached = await cacheGet(`match_state:${matchId}`);
        if (cached) return res.json(cached);

        const { rows } = await pool.query(
            'SELECT * FROM match_state WHERE match_id = $1',
            [matchId]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Match state not found' });

        await cacheSet(`match_state:${matchId}`, rows[0]);
        res.json(rows[0]);
    } catch (err) {
        console.error('GET /api/match-state/:matchId error:', err);
        res.status(500).json({ error: err.message });
    }
});

// PUT update match state by matchId
app.put('/api/match-state/:matchId', async (req, res) => {
    try {
        const { matchId } = req.params;
        const updates = req.body;
        if (!updates || Object.keys(updates).length === 0) {
            return res.status(400).json({ error: 'No update data provided' });
        }

        // Build dynamic SET clause
        const keys = Object.keys(updates);
        const values = Object.values(updates);
        const setClauses = keys.map((key, i) => `${key} = $${i + 1}`).join(', ');

        const { rows } = await pool.query(
            `UPDATE match_state SET ${setClauses} WHERE match_id = $${keys.length + 1} RETURNING *`,
            [...values, matchId]
        );

        if (rows.length === 0) return res.status(404).json({ error: 'Match state not found' });

        // Sync key fields back to matches table
        const syncFields = {};
        if (updates.team1 !== undefined) syncFields.team1 = updates.team1;
        if (updates.team2 !== undefined) syncFields.team2 = updates.team2;
        if (updates.venue !== undefined) syncFields.venue = updates.venue;
        if (updates.match_format !== undefined) syncFields.match_format = updates.match_format;
        if (updates.match_status !== undefined) syncFields.match_status = updates.match_status;

        if (Object.keys(syncFields).length > 0) {
            const sKeys = Object.keys(syncFields);
            const sVals = Object.values(syncFields);
            const sSet = sKeys.map((k, i) => `${k} = $${i + 1}`).join(', ');
            await pool.query(
                `UPDATE matches SET ${sSet}, updated_at = NOW() WHERE id = $${sKeys.length + 1}`,
                [...sVals, matchId]
            );
            await cacheInvalidate('matches_list');
            broadcastGlobalSSE('match_updated', { id: matchId, ...syncFields });
        }

        await cacheInvalidate(`match_state:${matchId}`);
        broadcastSSE(matchId, 'match_state_update', rows[0]);
        res.json(rows[0]);
    } catch (err) {
        console.error('PUT /api/match-state/:matchId error:', err);
        res.status(500).json({ error: err.message });
    }
});


// ══════════════════════════════════════════════════════════════
// COMMENTARY ROUTES (scoped by matchId)
// ══════════════════════════════════════════════════════════════

// GET commentary for a match
app.get('/api/commentary/:matchId', async (req, res) => {
    try {
        const { matchId } = req.params;
        const limit = parseInt(req.query.limit) || 50;

        const cached = await cacheGet(`commentary:${matchId}`);
        if (cached) return res.json(cached);

        const { rows } = await pool.query(
            'SELECT * FROM commentary WHERE match_id = $1 ORDER BY created_at DESC LIMIT $2',
            [matchId, limit]
        );

        await cacheSet(`commentary:${matchId}`, rows);
        res.json(rows);
    } catch (err) {
        console.error('GET /api/commentary/:matchId error:', err);
        res.status(500).json({ error: err.message });
    }
});

// POST new commentary for a match
app.post('/api/commentary/:matchId', async (req, res) => {
    try {
        const { matchId } = req.params;
        const { type, text, overs, event_badge, bowler_batter_title } = req.body;

        const { rows } = await pool.query(
            `INSERT INTO commentary (match_id, type, text, overs, event_badge, bowler_batter_title)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
            [matchId, type || 'text', text || '', overs || null, event_badge || null, bowler_batter_title || null]
        );

        await cacheInvalidate(`commentary:${matchId}`);
        broadcastSSE(matchId, 'commentary_insert', rows[0]);
        res.status(201).json(rows[0]);
    } catch (err) {
        console.error('POST /api/commentary/:matchId error:', err);
        res.status(500).json({ error: err.message });
    }
});

// POST bulk commentary for a match
app.post('/api/commentary/:matchId/bulk', async (req, res) => {
    try {
        const { matchId } = req.params;
        const items = req.body;
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: 'Expected array of commentary items' });
        }

        const results = [];
        for (const item of items) {
            const { rows } = await pool.query(
                `INSERT INTO commentary (match_id, type, text, overs, event_badge, bowler_batter_title)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
                [matchId, item.type || 'text', item.text || '', item.overs || null, item.event_badge || null, item.bowler_batter_title || null]
            );
            results.push(rows[0]);
        }

        await cacheInvalidate(`commentary:${matchId}`);
        for (const row of results) {
            broadcastSSE(matchId, 'commentary_insert', row);
        }
        res.status(201).json(results);
    } catch (err) {
        console.error('POST /api/commentary/:matchId/bulk error:', err);
        res.status(500).json({ error: err.message });
    }
});

// PUT update commentary item
app.put('/api/commentary/:matchId/:id', async (req, res) => {
    try {
        const { matchId, id } = req.params;
        const { text, event_badge } = req.body;

        const { rows } = await pool.query(
            'UPDATE commentary SET text = $1, event_badge = $2 WHERE id = $3 AND match_id = $4 RETURNING *',
            [text, event_badge || null, id, matchId]
        );

        if (rows.length === 0) return res.status(404).json({ error: 'Commentary not found' });

        await cacheInvalidate(`commentary:${matchId}`);
        broadcastSSE(matchId, 'commentary_update', rows[0]);
        res.json(rows[0]);
    } catch (err) {
        console.error('PUT /api/commentary/:matchId/:id error:', err);
        res.status(500).json({ error: err.message });
    }
});

// DELETE commentary item
app.delete('/api/commentary/:matchId/:id', async (req, res) => {
    try {
        const { matchId, id } = req.params;
        const { rows } = await pool.query(
            'DELETE FROM commentary WHERE id = $1 AND match_id = $2 RETURNING *',
            [id, matchId]
        );

        if (rows.length === 0) return res.status(404).json({ error: 'Commentary not found' });

        await cacheInvalidate(`commentary:${matchId}`);
        broadcastSSE(matchId, 'commentary_delete', { id: parseInt(id) });
        res.json({ success: true, deleted: rows[0] });
    } catch (err) {
        console.error('DELETE /api/commentary/:matchId/:id error:', err);
        res.status(500).json({ error: err.message });
    }
});

// DELETE all commentary for a match
app.delete('/api/commentary/:matchId', async (req, res) => {
    try {
        const { matchId } = req.params;
        await pool.query('DELETE FROM commentary WHERE match_id = $1', [matchId]);
        await cacheInvalidate(`commentary:${matchId}`);
        broadcastSSE(matchId, 'commentary_clear', {});
        res.json({ success: true });
    } catch (err) {
        console.error('DELETE /api/commentary/:matchId error:', err);
        res.status(500).json({ error: err.message });
    }
});


// ══════════════════════════════════════════════════════════════
// ROSTER ROUTES (scoped by matchId)
// ══════════════════════════════════════════════════════════════

// GET all roster entries for a match
app.get('/api/roster/:matchId', async (req, res) => {
    try {
        const { matchId } = req.params;
        const cached = await cacheGet(`roster:${matchId}`);
        if (cached) return res.json(cached);

        const { rows } = await pool.query(
            'SELECT * FROM roster WHERE match_id = $1 ORDER BY id',
            [matchId]
        );
        await cacheSet(`roster:${matchId}`, rows);
        res.json(rows);
    } catch (err) {
        console.error('GET /api/roster/:matchId error:', err);
        res.status(500).json({ error: err.message });
    }
});

// POST bulk insert roster entries for a match
app.post('/api/roster/:matchId', async (req, res) => {
    try {
        const { matchId } = req.params;
        const items = req.body;
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: 'Expected array of roster items' });
        }

        const results = [];
        for (const item of items) {
            const { rows } = await pool.query(
                `INSERT INTO roster (match_id, team, player_name, inning, status, runs_scored, balls_faced, fours_count, sixes_count, runs_conceded, balls_bowled, wickets_taken, dismissal_text)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`,
                [
                    matchId,
                    item.team, item.player_name, item.inning || 1, item.status || 'dugout',
                    item.runs_scored || 0, item.balls_faced || 0, item.fours_count || 0, item.sixes_count || 0,
                    item.runs_conceded || 0, item.balls_bowled || 0, item.wickets_taken || 0, item.dismissal_text || ''
                ]
            );
            results.push(rows[0]);
        }

        await cacheInvalidate(`roster:${matchId}`);
        broadcastSSE(matchId, 'roster_update', results);
        res.status(201).json(results);
    } catch (err) {
        console.error('POST /api/roster/:matchId error:', err);
        res.status(500).json({ error: err.message });
    }
});

// PUT update roster entry (by player_name + team + inning + match_id)
app.put('/api/roster/:matchId', async (req, res) => {
    try {
        const { matchId } = req.params;
        const { player_name, team, inning, ...updates } = req.body;

        if (!player_name || !team) {
            return res.status(400).json({ error: 'player_name and team are required' });
        }

        const updateKeys = Object.keys(updates);
        if (updateKeys.length === 0) {
            return res.status(400).json({ error: 'No update fields provided' });
        }

        const setClause = updateKeys.map((key, i) => `${key} = $${i + 1}`).join(', ');
        const values = [...Object.values(updates), player_name, team, inning || 1, matchId];

        const { rows } = await pool.query(
            `UPDATE roster SET ${setClause} WHERE player_name = $${updateKeys.length + 1} AND team = $${updateKeys.length + 2} AND inning = $${updateKeys.length + 3} AND match_id = $${updateKeys.length + 4} RETURNING *`,
            values
        );

        if (rows.length === 0) return res.status(404).json({ error: 'Roster entry not found' });

        await cacheInvalidate(`roster:${matchId}`);
        broadcastSSE(matchId, 'roster_update', rows[0]);
        res.json(rows[0]);
    } catch (err) {
        console.error('PUT /api/roster/:matchId error:', err);
        res.status(500).json({ error: err.message });
    }
});

// PUT bulk update roster entries for a match
app.put('/api/roster/:matchId/bulk', async (req, res) => {
    try {
        const { matchId } = req.params;
        const items = req.body;
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: 'Expected array of roster updates' });
        }

        const results = [];
        for (const item of items) {
            const { player_name, team, inning, ...updates } = item;
            const updateKeys = Object.keys(updates);
            if (updateKeys.length === 0) continue;

            const setClause = updateKeys.map((key, i) => `${key} = $${i + 1}`).join(', ');
            const values = [...Object.values(updates), player_name, team, inning || 1, matchId];

            const { rows } = await pool.query(
                `UPDATE roster SET ${setClause} WHERE player_name = $${updateKeys.length + 1} AND team = $${updateKeys.length + 2} AND inning = $${updateKeys.length + 3} AND match_id = $${updateKeys.length + 4} RETURNING *`,
                values
            );
            if (rows.length > 0) results.push(rows[0]);
        }

        await cacheInvalidate(`roster:${matchId}`);
        broadcastSSE(matchId, 'roster_update', results);
        res.json(results);
    } catch (err) {
        console.error('PUT /api/roster/:matchId/bulk error:', err);
        res.status(500).json({ error: err.message });
    }
});

// DELETE all roster entries for a match
app.delete('/api/roster/:matchId', async (req, res) => {
    try {
        const { matchId } = req.params;
        await pool.query('DELETE FROM roster WHERE match_id = $1', [matchId]);
        await cacheInvalidate(`roster:${matchId}`);
        broadcastSSE(matchId, 'roster_clear', {});
        res.json({ success: true });
    } catch (err) {
        console.error('DELETE /api/roster/:matchId error:', err);
        res.status(500).json({ error: err.message });
    }
});

// PUT reset all roster stats for a match (keeps players but zeros stats)
app.put('/api/roster/:matchId/reset-all', async (req, res) => {
    try {
        const { matchId } = req.params;
        const { rows } = await pool.query(
            `UPDATE roster SET
        runs_scored = 0, balls_faced = 0, runs_conceded = 0, balls_bowled = 0, wickets_taken = 0,
        fours_count = 0, sixes_count = 0, dismissal_text = '', status = 'dugout', batting_position = NULL
       WHERE match_id = $1 RETURNING *`,
            [matchId]
        );

        await cacheInvalidate(`roster:${matchId}`);
        broadcastSSE(matchId, 'roster_update', rows);
        res.json(rows);
    } catch (err) {
        console.error('PUT /api/roster/:matchId/reset-all error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET roster query for a match — get specific player or filtered by team/inning
app.get('/api/roster/:matchId/query', async (req, res) => {
    try {
        const { matchId } = req.params;
        const { player_name, team, inning, order_by, limit } = req.query;
        let query = 'SELECT * FROM roster WHERE match_id = $1';
        const params = [matchId];
        let paramIdx = 2;

        if (player_name) { query += ` AND player_name = $${paramIdx++}`; params.push(player_name); }
        if (team) { query += ` AND team = $${paramIdx++}`; params.push(team); }
        if (inning) { query += ` AND inning = $${paramIdx++}`; params.push(parseInt(inning)); }

        // Allow filtering for non-null batting_position
        if (req.query.batting_position_not_null === 'true') {
            query += ' AND batting_position IS NOT NULL';
        }

        if (order_by) {
            // Allow ordering; sanitize field name
            const allowed = ['batting_position', 'id', 'player_name', 'runs_scored', 'balls_faced', 'wickets_taken'];
            const [field, dir] = order_by.split(':');
            if (allowed.includes(field)) {
                query += ` ORDER BY ${field} ${dir === 'asc' ? 'ASC' : 'DESC'}`;
            }
        } else {
            query += ' ORDER BY id';
        }

        if (limit) {
            query += ` LIMIT $${paramIdx++}`;
            params.push(parseInt(limit));
        }

        const { rows } = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        console.error('GET /api/roster/:matchId/query error:', err);
        res.status(500).json({ error: err.message });
    }
});


// ══════════════════════════════════════════════════════════════
// AUTH ROUTE
// ══════════════════════════════════════════════════════════════

app.post('/api/auth/verify', (req, res) => {
    const { password } = req.body;
    const expected = process.env.ADMIN_PASSWORD || 'admin123';
    if (password === expected) {
        res.json({ success: true });
    } else {
        res.status(401).json({ success: false, error: 'Incorrect password' });
    }
});


// ══════════════════════════════════════════════════════════════
// HEALTH CHECK
// ══════════════════════════════════════════════════════════════

app.get('/health', async (req, res) => {
    let dbStatus = 'disconnected';
    let cacheStatus = 'disconnected';

    try {
        await pool.query('SELECT 1');
        dbStatus = 'connected';
    } catch { /* ignore */ }

    try {
        if (redisReady) {
            await redisClient.ping();
            cacheStatus = 'connected';
        }
    } catch { /* ignore */ }

    res.json({
        status: dbStatus === 'connected' ? 'ok' : 'degraded',
        database: dbStatus,
        cache: cacheStatus,
        uptime: process.uptime(),
    });
});


// ── Start Server ─────────────────────────────────────────────
async function start() {
    await initRedis();
    app.listen(PORT, () => {
        console.log(`Cricket Backend API running on port ${PORT}`);
    });
}

start().catch(console.error);
