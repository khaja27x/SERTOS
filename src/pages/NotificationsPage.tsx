import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCheck,
  Clock,
  HeartPulse,
  RefreshCw,
  Shield,
  Siren,
} from 'lucide-react';
import { api } from '../api';
import { StatusBadge } from '../components/StatusBadge';
import { useBackend } from '../context/BackendContext';
import { DEMO_NOTIFICATIONS } from '../data/demoData';
import type { Notification } from '../types';

export const NotificationsPage: React.FC = () => {
  const { demoMode } = useBackend();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filterUnread, setFilterUnread] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const fetchNotifications = async () => {
    setIsLoading(true);
    try {
      const response = await api.getNotifications(filterUnread ? false : undefined);
      if (response && response.results && response.results.length > 0) {
        setNotifications(response.results);
      } else if (demoMode) {
        setNotifications(filterUnread ? DEMO_NOTIFICATIONS.filter((n) => !n.is_read) : DEMO_NOTIFICATIONS);
      } else {
        setNotifications([]);
      }
    } catch {
      if (demoMode) {
        setNotifications(filterUnread ? DEMO_NOTIFICATIONS.filter((n) => !n.is_read) : DEMO_NOTIFICATIONS);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [filterUnread, demoMode]);

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div>
      <div className="view-header">
        <div className="view-header-text">
          <h1>Notification & Alert Center</h1>
          <p>Targeted operational alerts for dispatched drivers, ER trauma staff, and police corridor controllers.</p>
        </div>
        <div className="view-header-actions">
          <button
            className={`btn ${filterUnread ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterUnread((p) => !p)}
          >
            {filterUnread ? 'Showing Unread Only' : 'Show All Alerts'}
          </button>
          <button className="btn btn-secondary" onClick={handleMarkAllRead} disabled={unreadCount === 0}>
            <CheckCheck size={14} /> Mark All as Read
          </button>
          <button className="btn btn-secondary" onClick={fetchNotifications} disabled={isLoading}>
            <RefreshCw size={14} className={isLoading ? 'spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <div className="panel-title">
            <Bell size={18} color="var(--color-info)" />
            <span>Operational Notification Stream</span>
          </div>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Connected to <code>GET /api/notifications/</code> • {unreadCount} Unread
          </span>
        </div>
        <div className="panel-body" style={{ padding: 0 }}>
          {notifications.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleMarkRead(item.id)}
                  style={{
                    padding: '16px 20px',
                    borderBottom: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 16,
                    backgroundColor: item.is_read ? 'transparent' : 'rgba(59, 130, 246, 0.06)',
                    cursor: 'pointer',
                    transition: 'background-color 150ms ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        backgroundColor: item.is_read
                          ? 'var(--bg-surface-elevated)'
                          : 'rgba(239, 68, 68, 0.15)',
                        color: item.is_read ? 'var(--text-dim)' : 'var(--color-emergency)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Siren size={18} />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <strong style={{ color: '#fff', fontSize: 14 }}>{item.title}</strong>
                        {item.event?.event_type_display && (
                          <span className="badge badge-low">{item.event.event_type_display}</span>
                        )}
                        {!item.is_read && <span className="pulse-dot" style={{ width: 6, height: 6 }} />}
                      </div>
                      <p style={{ color: 'var(--text-muted)', fontSize: 13, lineHeight: 1.4 }}>
                        {item.message}
                      </p>
                      <span style={{ display: 'block', fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>
                        Incident {item.incident_number} • {new Date(item.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div>
                    {!item.is_read && (
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '3px 8px', fontSize: 10 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkRead(item.id);
                        }}
                      >
                        <Check size={12} /> Mark Read
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
              No notifications to display.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
