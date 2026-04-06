// ============================================================
// App Router — Multi-Match Routes
// ============================================================

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import PublicHome from './pages/PublicHome';
import PublicView from './pages/PublicView';
import AdminHome from './pages/AdminHome';
import AdminView from './pages/AdminView';

export default function App() {
    return (
        <Router>
            <Routes>
                {/* Public Routes */}
                <Route path="/" element={<PublicHome />} />
                <Route path="/match/:matchId" element={<PublicView />} />

                {/* Admin Routes */}
                <Route path="/admin" element={<AdminHome />} />
                <Route path="/admin/match/:matchId" element={<AdminView />} />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </Router>
    );
}
