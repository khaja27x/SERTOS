import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Clock,
  Globe,
  Menu,
  Mic,
  RefreshCw,
  Server,
  User,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBackend } from '../context/BackendContext';
import { BACKEND_URLS } from '../api';

interface TopbarProps {
  onToggleSidebar: () => void;
  onOpenVoiceAgent: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  onToggleSidebar,
  onOpenVoiceAgent,
}) => {
  const { user, role } = useAuth();
  const {
    baseUrl,
    isOnline,
    isDegraded,
    health,
    demoMode,
    isChecking,
    setBaseUrl,
    toggleDemoMode,
    checkHealth,
  } = useBackend();

  const [time, setTime] = useState<{ ist: string; utc: string }>({
    ist: '',
    utc: '',
  });

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const ist = now.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
      const utc = now.toLocaleTimeString('en-GB', {
        timeZone: 'UTC',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
      setTime({ ist: `${ist} IST`, utc: `${utc} UTC` });
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const isLocal = baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1');

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle Navigation"
        >
          <Menu size={20} />
        </button>

        <div>
          <span className="page-title-eyebrow">SERTOS Emergency Operations</span>
          <div className="page-title-main">Command & Control Dispatch</div>
        </div>
      </div>

      <div className="topbar-right">
        {/* Digital Clock */}
        <div className="clock-display">
          <span className="clock-time">{time.ist || '--:--:--'}</span>
          <span className="clock-date">{time.utc || '--:--:--'}</span>
        </div>

        {/* Backend Target Selector */}
        <div className="backend-switcher" title="Select Backend Host API">
          <Server size={14} color="var(--text-muted)" />
          <select
            value={isLocal ? BACKEND_URLS.LOCAL : BACKEND_URLS.PRODUCTION}
            onChange={(e) => setBaseUrl(e.target.value)}
          >
            <option value={BACKEND_URLS.PRODUCTION}>Cloud (onrender.com)</option>
            <option value={BACKEND_URLS.LOCAL}>Local (127.0.0.1:8000)</option>
          </select>
        </div>

        {/* Backend Connectivity Status Indicator */}
        <button
          className={`status-indicator ${
            isOnline ? (isDegraded ? 'degraded' : 'online') : 'offline'
          }`}
          onClick={checkHealth}
          title={`Backend: ${baseUrl}\nDB: ${
            health?.database || 'disconnected'
          }\nClick to re-check`}
          style={{ background: 'none', cursor: 'pointer' }}
        >
          <span className="pulse-dot" />
          <span>
            {isChecking
              ? 'Checking...'
              : isOnline
              ? isDegraded
                ? 'DB Degraded'
                : 'Backend Live'
              : 'Backend Offline'}
          </span>
        </button>

        {/* Demo Mode Toggle */}
        <button
          className={`demo-toggle-btn ${demoMode ? 'active' : 'inactive'}`}
          onClick={toggleDemoMode}
          title="Toggle fallback demo records for unseeded backend tables"
        >
          <span>DEMO MODE</span>
          <span
            style={{
              fontSize: 9,
              padding: '1px 4px',
              borderRadius: 3,
              backgroundColor: demoMode ? 'var(--color-warning)' : 'var(--border-subtle)',
              color: demoMode ? '#000' : 'var(--text-dim)',
              fontWeight: 800,
            }}
          >
            {demoMode ? 'ON' : 'OFF'}
          </span>
        </button>

        {/* Voice AI Assistant Trigger */}
        <button
          className="btn-voice-ai"
          onClick={onOpenVoiceAgent}
          title="Open Voice AI Emergency Dispatch Assistant"
        >
          <Bot size={15} />
          <span>Voice AI</span>
        </button>

        {/* Active User Avatar */}
        <div className="user-profile-pill" title={`Logged in as ${user?.username} (${role})`}>
          <div className="user-avatar">
            {user?.username ? user.username.substring(0, 2).toUpperCase() : 'UR'}
          </div>
          <div className="user-meta">
            <span className="user-name">{user?.username || 'Guest'}</span>
            <span className="user-role-label">{role.replace('_', ' ')}</span>
          </div>
        </div>
      </div>
    </header>
  );
};
