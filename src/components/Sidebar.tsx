import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Ambulance,
  Bell,
  Cpu,
  Hospital,
  LayoutDashboard,
  LogOut,
  MapPin,
  Navigation,
  Shield,
  ShieldAlert,
  Siren,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  unreadNotificationsCount?: number;
  activeIncidentsCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  unreadNotificationsCount = 0,
  activeIncidentsCount = 0,
}) => {
  const { user, role, logout, switchDemoRole } = useAuth();

  const navItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard },
    {
      to: '/emergencies',
      label: 'Emergency Operations',
      icon: Siren,
      counter: activeIncidentsCount > 0 ? activeIncidentsCount : undefined,
    },
    { to: '/ambulances', label: 'Ambulances & Fleet', icon: Ambulance },
    { to: '/routes', label: 'Route & Navigation', icon: Navigation },
    { to: '/hospitals', label: 'Hospital ER Board', icon: Hospital },
    { to: '/police', label: 'Police Dispatch Alerts', icon: ShieldAlert },
    { to: '/traffic', label: 'Traffic Signals & ESP32', icon: Cpu },
    {
      to: '/notifications',
      label: 'Notification Center',
      icon: Bell,
      counter: unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined,
    },
    { to: '/system-status', label: 'API & System Status', icon: Activity },
  ];

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-header">
        <NavLink to="/" className="brand-wrapper" onClick={onClose}>
          <div className="brand-icon">
            <Shield size={20} />
          </div>
          <div className="brand-text">
            <h1>SERTOS</h1>
            <span>Smart Emergency Ops</span>
          </div>
        </NavLink>
        <button
          className="mobile-menu-btn"
          onClick={onClose}
          aria-label="Close menu"
          style={{ padding: 4 }}
        >
          <X size={18} />
        </button>
      </div>

      <nav className="sidebar-nav">
        <span className="nav-section-title">Operations Console</span>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              <Icon size={16} />
              <span>{item.label}</span>
              {item.counter !== undefined && (
                <span className="nav-counter">{item.counter}</span>
              )}
            </NavLink>
          );
        })}

        <span className="nav-section-title" style={{ marginTop: 12 }}>
          Quick Demo Roles
        </span>
        <div style={{ padding: '0 8px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <button
            className={`btn btn-secondary ${role === 'AMBULANCE_DRIVER' ? 'active' : ''}`}
            style={{ fontSize: 11, padding: '5px 10px', justifyContent: 'flex-start' }}
            onClick={() => switchDemoRole('driver')}
          >
            <Ambulance size={13} /> Driver View
          </button>
          <button
            className={`btn btn-secondary ${role === 'HOSPITAL_STAFF' ? 'active' : ''}`}
            style={{ fontSize: 11, padding: '5px 10px', justifyContent: 'flex-start' }}
            onClick={() => switchDemoRole('hospital')}
          >
            <Hospital size={13} /> Hospital ER View
          </button>
          <button
            className={`btn btn-secondary ${role === 'POLICE_DISPATCHER' ? 'active' : ''}`}
            style={{ fontSize: 11, padding: '5px 10px', justifyContent: 'flex-start' }}
            onClick={() => switchDemoRole('police')}
          >
            <ShieldAlert size={13} /> Police View
          </button>
          <button
            className={`btn btn-secondary ${role === 'ADMIN' ? 'active' : ''}`}
            style={{ fontSize: 11, padding: '5px 10px', justifyContent: 'flex-start' }}
            onClick={() => switchDemoRole('admin')}
          >
            <Shield size={13} /> Admin View
          </button>
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="role-badge-box">
          <label>Active Identity</label>
          <div className="role-badge-pill">
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                backgroundColor: 'var(--color-info)',
              }}
            />
            <span>{user?.username || 'Unauthenticated'}</span>
          </div>
          <span
            style={{
              fontSize: 10,
              color: 'var(--text-dim)',
              display: 'block',
              marginTop: 2,
            }}
          >
            {role.replace('_', ' ')} • {user?.is_verified ? 'Verified' : 'Pending'}
          </span>
        </div>

        <button
          className="btn btn-secondary"
          style={{ width: '100%', fontSize: 12 }}
          onClick={() => logout()}
        >
          <LogOut size={14} /> Sign Out
        </button>
      </div>
    </aside>
  );
};
