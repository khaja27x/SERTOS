import React, { useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Database,
  Globe,
  Key,
  Play,
  RefreshCw,
  Server,
  Shield,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { api, getApiBaseUrl, STORAGE_KEYS } from '../api';
import { useBackend } from '../context/BackendContext';
import { useAuth } from '../context/AuthContext';

interface EndpointCheck {
  path: string;
  method: string;
  authRequired: boolean;
  status: 'PENDING' | 'SUCCESS' | 'ERROR' | 'UNAUTHORIZED';
  httpCode?: number;
  durationMs?: number;
  responsePreview?: string;
}

export const SystemStatusPage: React.FC = () => {
  const { baseUrl, isOnline, isDegraded, health, lastChecked, isChecking, checkHealth } =
    useBackend();
  const { user, role } = useAuth();

  const [endpointChecks, setEndpointChecks] = useState<EndpointCheck[]>([
    { path: '/api/health/', method: 'GET', authRequired: false, status: 'PENDING' },
    { path: '/api/auth/profile/', method: 'GET', authRequired: true, status: 'PENDING' },
    { path: '/api/emergencies/', method: 'GET', authRequired: true, status: 'PENDING' },
    { path: '/api/hospital/incidents/', method: 'GET', authRequired: true, status: 'PENDING' },
    { path: '/api/police/incidents/', method: 'GET', authRequired: true, status: 'PENDING' },
    { path: '/api/traffic/devices/', method: 'GET', authRequired: false, status: 'PENDING' },
    { path: '/api/notifications/', method: 'GET', authRequired: true, status: 'PENDING' },
    { path: '/api/agent/sessions/', method: 'GET', authRequired: true, status: 'PENDING' },
  ]);

  const [isRunningBench, setIsRunningBench] = useState(false);

  const runEndpointBenchmark = async () => {
    setIsRunningBench(true);
    const token = window.localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);

    const updated = await Promise.all(
      endpointChecks.map(async (check) => {
        const start = performance.now();
        try {
          const res = await fetch(`${baseUrl}${check.path}`, {
            method: check.method,
            headers: {
              Accept: 'application/json',
              ...(check.authRequired && token ? { Authorization: `Bearer ${token}` } : {}),
            },
          });
          const duration = Math.round(performance.now() - start);
          const text = await res.text();
          let preview = text.slice(0, 120);

          let status: EndpointCheck['status'] = 'SUCCESS';
          if (res.status === 401 || res.status === 403) status = 'UNAUTHORIZED';
          else if (!res.ok) status = 'ERROR';

          return {
            ...check,
            status,
            httpCode: res.status,
            durationMs: duration,
            responsePreview: preview,
          };
        } catch {
          return {
            ...check,
            status: 'ERROR' as const,
            httpCode: 0,
            durationMs: 0,
            responsePreview: 'Network connection refused or timed out',
          };
        }
      })
    );

    setEndpointChecks(updated);
    setIsRunningBench(false);
  };

  const token = window.localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);

  return (
    <div>
      <div className="view-header">
        <div className="view-header-text">
          <h1>API & System Diagnostics</h1>
          <p>Real-time backend reachability, database connectivity, and DRF endpoint test bench.</p>
        </div>
        <div className="view-header-actions">
          <button className="btn btn-secondary" onClick={checkHealth} disabled={isChecking}>
            <RefreshCw size={14} className={isChecking ? 'spin' : ''} /> Check Health
          </button>
          <button className="btn btn-primary" onClick={runEndpointBenchmark} disabled={isRunningBench}>
            <Play size={14} /> Run Endpoint Test Bench
          </button>
        </div>
      </div>

      {/* Connectivity Status Cards */}
      <div className="metric-grid" style={{ marginBottom: 24 }}>
        <div className="metric-card">
          <div className="metric-top">
            <span className="metric-title">Backend Connectivity</span>
            <div className={`metric-icon-box ${isOnline ? 'green' : 'red'}`}>
              {isOnline ? <Wifi size={18} /> : <WifiOff size={18} />}
            </div>
          </div>
          <div className="metric-value">
            {isOnline ? (isDegraded ? 'Degraded' : 'Online') : 'Offline'}
          </div>
          <div className="metric-footer">
            <span>Target: {baseUrl}</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <span className="metric-title">Database State</span>
            <div className={`metric-icon-box ${health?.database === 'connected' ? 'green' : 'amber'}`}>
              <Database size={18} />
            </div>
          </div>
          <div className="metric-value" style={{ fontSize: 20 }}>
            {health?.database || 'Disconnected'}
          </div>
          <div className="metric-footer">
            <span>Supabase PostgreSQL Cluster</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <span className="metric-title">Service Environment</span>
            <div className="metric-icon-box blue">
              <Server size={18} />
            </div>
          </div>
          <div className="metric-value" style={{ fontSize: 20 }}>
            {health?.environment || 'Django 5.2'}
          </div>
          <div className="metric-footer">
            <span>Service: {health?.service || 'sertos-backend'}</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <span className="metric-title">Last Health Heartbeat</span>
            <div className="metric-icon-box green">
              <Activity size={18} />
            </div>
          </div>
          <div className="metric-value" style={{ fontSize: 18 }}>
            {lastChecked ? lastChecked.toLocaleTimeString() : '--:--:--'}
          </div>
          <div className="metric-footer">
            <span>Auto-polls every 25s</span>
          </div>
        </div>
      </div>

      {/* Active Session & JWT Claims */}
      <div className="panel">
        <div className="panel-header">
          <div className="panel-title">
            <Key size={18} color="var(--color-purple)" />
            <span>Active Session & JWT Claims</span>
          </div>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Header: <code>Authorization: Bearer &lt;token&gt;</code>
          </span>
        </div>
        <div className="panel-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
            <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8 }}>
              <span style={{ fontSize: 10, color: 'var(--text-dim)', textTransform: 'uppercase' }}>User ID</span>
              <strong style={{ display: 'block', color: '#fff', fontSize: 14, marginTop: 2 }}>{user?.id || 'Anonymous'}</strong>
            </div>
            <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8 }}>
              <span style={{ fontSize: 10, color: 'var(--text-dim)', textTransform: 'uppercase' }}>Username</span>
              <strong style={{ display: 'block', color: '#fff', fontSize: 14, marginTop: 2 }}>{user?.username || 'None'}</strong>
            </div>
            <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8 }}>
              <span style={{ fontSize: 10, color: 'var(--text-dim)', textTransform: 'uppercase' }}>Active Role</span>
              <strong style={{ display: 'block', color: 'var(--color-info)', fontSize: 14, marginTop: 2 }}>{role}</strong>
            </div>
            <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8 }}>
              <span style={{ fontSize: 10, color: 'var(--text-dim)', textTransform: 'uppercase' }}>Verification Status</span>
              <strong style={{ display: 'block', color: user?.is_verified ? 'var(--color-success)' : 'var(--color-warning)', fontSize: 14, marginTop: 2 }}>
                {user?.is_verified ? 'Verified Account' : 'Unverified / Demo'}
              </strong>
            </div>
          </div>
          <div style={{ marginTop: 14, fontSize: 11, color: 'var(--text-muted)' }}>
            <strong>Raw JWT Token:</strong> {token ? `${token.substring(0, 36)}...${token.substring(token.length - 12)}` : 'No access token stored in localStorage.'}
          </div>
        </div>
      </div>

      {/* Endpoint Matrix Table */}
      <div className="panel">
        <div className="panel-header">
          <div className="panel-title">
            <Activity size={18} color="var(--color-info)" />
            <span>Django REST Framework Endpoint Verification Matrix</span>
          </div>
          <button className="btn btn-secondary" style={{ fontSize: 11 }} onClick={runEndpointBenchmark} disabled={isRunningBench}>
            {isRunningBench ? 'Probing APIs...' : 'Execute Full Probe'}
          </button>
        </div>
        <div className="panel-body" style={{ padding: 0 }}>
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Method</th>
                  <th>Endpoint Route</th>
                  <th>Auth</th>
                  <th>HTTP Status</th>
                  <th>Latency</th>
                  <th>Payload Sample</th>
                </tr>
              </thead>
              <tbody>
                {endpointChecks.map((item, idx) => (
                  <tr key={idx}>
                    <td>
                      <span className="badge badge-low" style={{ fontFamily: 'var(--font-mono)' }}>
                        {item.method}
                      </span>
                    </td>
                    <td>
                      <code>{item.path}</code>
                    </td>
                    <td>
                      {item.authRequired ? (
                        <span style={{ color: 'var(--color-purple)', fontSize: 11, fontWeight: 700 }}>
                          Bearer JWT
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-dim)', fontSize: 11 }}>Public</span>
                      )}
                    </td>
                    <td>
                      {item.status === 'PENDING' ? (
                        <span style={{ color: 'var(--text-dim)' }}>--</span>
                      ) : item.status === 'SUCCESS' ? (
                        <span style={{ color: 'var(--color-success)', fontWeight: 700 }}>
                          ✓ {item.httpCode} OK
                        </span>
                      ) : item.status === 'UNAUTHORIZED' ? (
                        <span style={{ color: 'var(--color-warning)', fontWeight: 700 }}>
                          ⚠ {item.httpCode} Auth Required
                        </span>
                      ) : (
                        <span style={{ color: 'var(--color-emergency)', fontWeight: 700 }}>
                          ✕ {item.httpCode || 'Refused'}
                        </span>
                      )}
                    </td>
                    <td>{item.durationMs ? `${item.durationMs} ms` : '--'}</td>
                    <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-dim)' }}>
                      {item.responsePreview || '--'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
