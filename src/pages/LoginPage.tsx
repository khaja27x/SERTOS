import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Ambulance,
  ArrowRight,
  CheckCircle2,
  Hospital,
  Lock,
  Server,
  Shield,
  ShieldAlert,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBackend } from '../context/BackendContext';
import { BACKEND_URLS } from '../api';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, switchDemoRole } = useAuth();
  const { baseUrl, setBaseUrl, isOnline, health } = useBackend();

  const [username, setUsername] = useState('driver_ravi');
  const [password, setPassword] = useState('Sertos@2026!');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);
    try {
      await login(username, password);
      navigate('/');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Login failed. Please verify credentials.';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoSignIn = (roleKey: 'driver' | 'hospital' | 'police' | 'admin') => {
    switchDemoRole(roleKey);
    navigate('/');
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100vw',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-app)',
        padding: 20,
      }}
    >
      <div
        className="panel"
        style={{
          width: '100%',
          maxWidth: 460,
          border: '1px solid var(--border-medium)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.7)',
        }}
      >
        <div className="panel-header" style={{ justifyContent: 'center', flexDirection: 'column', gap: 6, padding: '24px 20px 18px' }}>
          <div className="brand-icon" style={{ width: 44, height: 44 }}>
            <Shield size={24} />
          </div>
          <h1 style={{ fontSize: 18, color: '#fff', fontWeight: 800, marginTop: 4 }}>SERTOS Console</h1>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Emergency Response & Traffic Optimization
          </span>
        </div>

        <div className="panel-body" style={{ padding: 24 }}>
          {errorMsg && (
            <div
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                borderRadius: 8,
                padding: 12,
                color: '#f87171',
                fontSize: 12,
                marginBottom: 16,
              }}
            >
              <AlertCircle size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              <strong>Login Error:</strong> {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label required">Username</label>
              <input
                type="text"
                className="form-input"
                placeholder="Enter verified username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label required">Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 8 }}
              disabled={isLoading}
            >
              {isLoading ? 'Authenticating...' : 'Sign In via Django JWT'}
            </button>
          </form>

          {/* Quick Demo Role Presets for Presentation */}
          <div style={{ marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', display: 'block', marginBottom: 10 }}>
              Quick Evaluation Credentials (1-Click)
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ fontSize: 11, justifyContent: 'flex-start' }}
                onClick={() => handleDemoSignIn('driver')}
              >
                <Ambulance size={13} color="var(--color-emergency)" /> Driver (Ravi)
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ fontSize: 11, justifyContent: 'flex-start' }}
                onClick={() => handleDemoSignIn('hospital')}
              >
                <Hospital size={13} color="var(--color-success)" /> Hospital ER
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ fontSize: 11, justifyContent: 'flex-start' }}
                onClick={() => handleDemoSignIn('police')}
              >
                <ShieldAlert size={13} color="var(--color-warning)" /> Police Unit
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ fontSize: 11, justifyContent: 'flex-start' }}
                onClick={() => handleDemoSignIn('admin')}
              >
                <Shield size={13} color="var(--color-info)" /> System Admin
              </button>
            </div>
          </div>

          {/* Backend Selector */}
          <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-dim)' }}>
            <span>Backend: {isOnline ? 'Online (Supabase DB)' : 'Checking...'}</span>
            <select
              style={{ background: 'transparent', color: 'var(--text-muted)', border: 'none', fontSize: 11, cursor: 'pointer' }}
              value={baseUrl.includes('localhost') ? BACKEND_URLS.LOCAL : BACKEND_URLS.PRODUCTION}
              onChange={(e) => setBaseUrl(e.target.value)}
            >
              <option value={BACKEND_URLS.PRODUCTION}>Cloud API</option>
              <option value={BACKEND_URLS.LOCAL}>Localhost</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
