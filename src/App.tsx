/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Config, AdSlot, LinkItem, AdminData } from './types';
import { PublicWaitView } from './components/PublicWaitView';
import { AdminDashboard } from './components/AdminDashboard';
import { LoginModal } from './components/LoginModal';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [adminToken, setAdminToken] = useState<string | null>(
    localStorage.getItem('admin_token')
  );
  const [viewMode, setViewMode] = useState<'visitor' | 'admin'>(
    localStorage.getItem('admin_token') ? 'admin' : 'visitor'
  );

  // Secret 4-clicks counter state
  const clickTimesRef = useRef<number[]>([]);

  // Public visitor state
  const [publicData, setPublicData] = useState<{
    config: Config;
    ads: AdSlot[];
    link: LinkItem;
  } | null>(null);

  // Admin full state
  const [adminData, setAdminData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Initialize theme class on document element
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Fetch public visitor data
  const fetchPublicData = async () => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const code = urlParams.get('code') || urlParams.get('link') || '';

      const res = await fetch(`/api/public-data?code=${encodeURIComponent(code)}`);
      const data = await res.json();
      setPublicData(data);

      // Track visit
      fetch('/api/track/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      }).catch(() => {});
    } catch (err) {
      console.error('Error fetching public data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch full admin data
  const fetchAdminData = async () => {
    if (!adminToken) return;
    try {
      const res = await fetch('/api/admin/data', {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAdminData(data);
      } else {
        // Invalid or expired token
        setAdminToken(null);
        localStorage.removeItem('admin_token');
        setViewMode('visitor');
      }
    } catch (err) {
      console.error('Error fetching admin data:', err);
    }
  };

  useEffect(() => {
    fetchPublicData();
  }, []);

  useEffect(() => {
    if (adminToken && viewMode === 'admin') {
      fetchAdminData();
    }
  }, [adminToken, viewMode]);

  // Handle secret theme toggle click (4 clicks trigger login)
  const handleThemeClick = () => {
    const now = Date.now();
    // Keep clicks from last 2500ms
    const recentClicks = clickTimesRef.current.filter((t) => now - t < 2500);
    recentClicks.push(now);
    clickTimesRef.current = recentClicks;

    // Standard single click toggles dark/light theme
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

    // Check if 4 or more clicks occurred rapidly
    if (recentClicks.length >= 4) {
      clickTimesRef.current = []; // reset
      setIsLoginModalOpen(true);
    }
  };

  const handleLoginSuccess = (token: string) => {
    setAdminToken(token);
    localStorage.setItem('admin_token', token);
    setIsLoginModalOpen(false);
    setViewMode('admin');
    fetchAdminData();
  };

  const handleLogout = () => {
    setAdminToken(null);
    localStorage.removeItem('admin_token');
    setViewMode('visitor');
    fetchPublicData();
  };

  const handleTrackComplete = () => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code') || urlParams.get('link') || '';
    fetch('/api/track/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    }).catch(() => {});
  };

  const handleTrackClick = () => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code') || urlParams.get('link') || '';
    fetch('/api/track/click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    }).catch(() => {});
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center space-y-4 font-sans dir-rtl">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-bold text-slate-300">جاري تحميل منصة الانتظار التعليمية...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen font-sans">
      {/* Login Modal for Admin Authentication */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* Render Admin Dashboard OR Public Visitor Wait Page */}
      {viewMode === 'admin' && adminData && adminToken ? (
        <AdminDashboard
          adminData={adminData}
          token={adminToken}
          onLogout={handleLogout}
          onRefreshData={fetchAdminData}
          onGoToVisitorSite={() => {
            fetchPublicData();
            setViewMode('visitor');
          }}
        />
      ) : (
        publicData && (
          <PublicWaitView
            config={publicData.config}
            ads={publicData.ads}
            link={publicData.link}
            theme={theme}
            onSecretThemeClick={handleThemeClick}
            onOpenAdminLogin={() => setIsLoginModalOpen(true)}
            onTrackComplete={handleTrackComplete}
            onTrackClick={handleTrackClick}
          />
        )
      )}
    </div>
  );
}
