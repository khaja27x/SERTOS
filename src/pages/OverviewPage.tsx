import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  Ambulance,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Hospital,
  RefreshCw,
  ShieldAlert,
  Siren,
  Sparkles,
} from 'lucide-react';
import { api } from '../api';
import { MetricCard } from '../components/MetricCard';
import { StatusBadge } from '../components/StatusBadge';
import { MapView } from '../components/MapView';
import { useBackend } from '../context/BackendContext';
import { useAuth } from '../context/AuthContext';
import { DEMO_AMBULANCES, DEMO_HOSPITALS, DEMO_INCIDENTS } from '../data/demoData';
import type { EmergencyIncident } from '../types';

export const OverviewPage: React.FC = () => {
  const navigate = useNavigate();
  const { demoMode, isOnline, health } = useBackend();
  const { role } = useAuth();

  const [incidents, setIncidents] = useState<EmergencyIncident[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const fetchOverviewData = async () => {
    setIsLoading(true);
    setApiError(null);
    try {
      let data: EmergencyIncident[] = [];
      if (role === 'HOSPITAL_STAFF') {
        data = await api.getHospitalIncidents();
      } else if (role === 'POLICE_DISPATCHER') {
        data = await api.getPoliceIncidents();
      } else {
        data = await api.getEmergencies();
      }

      if (data && data.length > 0) {
        setIncidents(data);
      } else if (demoMode) {
        setIncidents(DEMO_INCIDENTS);
      } else {
        setIncidents([]);
      }
    } catch (err: unknown) {
      if (demoMode) {
        setIncidents(DEMO_INCIDENTS);
      } else {
        setApiError(err instanceof Error ? err.message : 'Failed to retrieve incidents');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOverviewData();
  }, [role, demoMode]);

  const activeIncidents = incidents.filter(
    (i) => i.status !== 'CLOSED' && i.status !== 'CANCELLED'
  );
  const criticalCount = activeIncidents.filter((i) => i.severity === 'CRITICAL').length;
  const inTransitCount = activeIncidents.filter((i) => i.status === 'IN_TRANSIT').length;
  const primaryIncident = activeIncidents[0] || incidents[0];

  return (
    <div>
      <div className="view-header">
        <div className="view-header-text">
          <h1>Emergency Dispatch Overview</h1>
          <p>Real-time citywide ambulance telemetry, hospital triage feeds, and automated traffic corridor preemption.</p>
        </div>
        <div className="view-header-actions">
          <button className="btn btn-secondary" onClick={fetchOverviewData} disabled={isLoading}>
            <RefreshCw size={14} className={isLoading ? 'spin' : ''} /> Refresh
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/emergencies')}>
            <Siren size={15} /> Activate Emergency
          </button>
        </div>
      </div>

      {apiError && !demoMode && (
        <div style={{ padding: 12, backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 8, color: '#f87171', marginBottom: 20 }}>
          <AlertOctagon size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          <strong>Backend Notice:</strong> {apiError} (Enable Demo Mode in topbar to view simulated presentation data).
        </div>
      )}

      {/* Metric Cards Row */}
      <div className="metric-grid">
        <MetricCard
          title="Active Emergencies"
          value={activeIncidents.length}
          tone="red"
          icon={<Siren size={18} />}
          subtext={`${criticalCount} Critical P1 Red Alerts`}
        />
        <MetricCard
          title="Ambulances In Transit"
          value={inTransitCount}
          tone="blue"
          icon={<Ambulance size={18} />}
          subtext="Active road navigation"
        />
        <MetricCard
          title="Traffic Signals"
          value="3 JNC"
          tone="green"
          icon={<Compass size={18} />}
          subtext="Preemption Corridor Ready"
        />
        <MetricCard
          title="Backend Database"
          value={isOnline ? (health?.database === 'connected' ? 'Connected' : 'Degraded') : 'Offline'}
          tone={isOnline ? 'green' : 'amber'}
          icon={<Activity size={18} />}
          subtext={isOnline ? `Env: ${health?.environment || 'Live'}` : 'Local Dev / Cloud'}
        />
      </div>

      {/* Main Grid: Active Emergency Corridor & Quick Feed */}
      <div className="dashboard-grid-2">
        {/* Map / Active Incident Panel */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Compass size={18} color="var(--color-info)" />
              <span>Priority Response Corridor</span>
            </div>
            {primaryIncident && (
              <div style={{ display: 'flex', gap: 6 }}>
                <StatusBadge severity={primaryIncident.severity} />
                <StatusBadge status={primaryIncident.status} />
                {primaryIncident.is_simulated && <StatusBadge isSimulated />}
              </div>
            )}
          </div>
          <div className="panel-body" style={{ padding: 0 }}>
            {primaryIncident ? (
              <>
                <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong style={{ fontSize: 15, color: '#fff' }}>
                      {primaryIncident.incident_number}
                    </strong>
                    <span style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)' }}>
                      Vehicle: {primaryIncident.ambulance?.vehicle_number || 'Dispatched Unit'} • Destination: {primaryIncident.hospital?.name}
                    </span>
                  </div>
                  <button className="btn btn-secondary" style={{ fontSize: 11 }} onClick={() => navigate('/routes')}>
                    Route Details <ArrowRight size={12} />
                  </button>
                </div>
                <MapView
                  height="340px"
                  ambulancePos={
                    primaryIncident.ambulance
                      ? { lat: 12.9645, lng: 77.6355, vehicleNumber: primaryIncident.ambulance.vehicle_number }
                      : undefined
                  }
                  hospitalPos={
                    primaryIncident.hospital
                      ? {
                          lat: Number(primaryIncident.hospital.latitude) || 12.9592,
                          lng: Number(primaryIncident.hospital.longitude) || 77.6499,
                          name: primaryIncident.hospital.name,
                        }
                      : undefined
                  }
                />
              </>
            ) : (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                No active emergency response underway.
              </div>
            )}
          </div>
        </div>

        {/* Active Emergencies Feed */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Siren size={18} color="var(--color-emergency)" />
              <span>Active Response Feed</span>
            </div>
            <button className="btn btn-secondary" style={{ fontSize: 11 }} onClick={() => navigate('/emergencies')}>
              View All
            </button>
          </div>
          <div className="panel-body" style={{ padding: 0 }}>
            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Incident</th>
                    <th>Ambulance</th>
                    <th>Destination</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.length > 0 ? (
                    incidents.map((inc) => (
                      <tr key={inc.id} style={{ cursor: 'pointer' }} onClick={() => navigate('/emergencies')}>
                        <td>
                          <strong>{inc.incident_number}</strong>
                          <span style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)' }}>
                            {inc.severity}
                          </span>
                        </td>
                        <td>{inc.ambulance?.vehicle_number || inc.ambulance_vehicle_number || 'ALS Unit'}</td>
                        <td>{inc.hospital?.name || inc.hospital_name || 'Hospital ER'}</td>
                        <td>
                          <StatusBadge status={inc.status} />
                          {inc.is_simulated && <StatusBadge isSimulated />}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                        No incidents reported.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
