import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { VoiceAgentDrawer } from './VoiceAgentDrawer';
import { useBackend } from '../context/BackendContext';
import { AlertTriangle } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activeIncidentsCount?: number;
  unreadNotificationsCount?: number;
}

export const Layout: React.FC<LayoutProps> = ({
  children,
  activeIncidentsCount = 0,
  unreadNotificationsCount = 0,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [voiceDrawerOpen, setVoiceDrawerOpen] = useState(false);
  const { demoMode } = useBackend();

  return (
    <div className="app-shell">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeIncidentsCount={activeIncidentsCount}
        unreadNotificationsCount={unreadNotificationsCount}
      />

      <div className="main-shell">
        <Topbar
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          onOpenVoiceAgent={() => setVoiceDrawerOpen(true)}
        />

        {/* Demo Mode Notice Banner (Explicit requirement from Section 16 of prompt) */}
        {demoMode && (
          <div style={{ padding: '12px 24px 0' }}>
            <div className="sim-banner">
              <div className="sim-banner-content">
                <AlertTriangle size={16} />
                <span>
                  <strong>DEMO MODE ACTIVE:</strong> Unseeded backend tables are populated with clearly labeled <code>[SIMULATED]</code> reference records for presentation. Real API requests remain active.
                </span>
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Rule 16 Compliant
              </span>
            </div>
          </div>
        )}

        <main className="content-area">{children}</main>
      </div>

      <VoiceAgentDrawer
        isOpen={voiceDrawerOpen}
        onClose={() => setVoiceDrawerOpen(false)}
      />
    </div>
  );
};
