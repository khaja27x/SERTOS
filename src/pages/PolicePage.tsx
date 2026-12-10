import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Ambulance,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Navigation,
  RefreshCw,
  Shield,
  ShieldAlert,
  Siren,
  TrafficCone,
  User,
} from 'lucide-react';
import { api } from '../api';
import { StatusBadge } from '../components/StatusBadge';
import { useBackend } from '../context/BackendContext';
import { useAuth } from '../context/AuthContext';
import { DEMO_INCIDENTS } from '../data/demoData';
import type { EmergencyIncident } from '../types';

export const PolicePage: React.FC = () => {
  const { demoMode } = useBackend();
  const { role, switchDemoRole } = useAuth();

  const [incidents, setIncidents] = useState<EmergencyIncident[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<EmergencyIncident | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [acknowledgedAlerts, setAcknowledgedAlerts] = useState<Record<string, boolean>>({});

  const fetchPoliceIncidents = async () => {
    setIsLoading(true);
    try {
      const data = await api.getPoliceIncidents();
      if (data && data.length > 0) {
        setIncidents(data);
        if (!selectedIncident) setSelectedIncident(data[0]);
      } else if (demoMode) {
        setIncidents(DEMO_INCIDENTS);
        if (!selectedIncident) setSelectedIncident(DEMO_INCIDENTS[0]);
      } else {
        setIncidents([]);
      }
    } catch {
      if (demoMode) {
        setIncidents(DEMO_INCIDENTS);
        if (!selectedIncident) setSelectedIncident(DEMO_INCIDENTS[0]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPoliceIncidents();
  }, [demoMode, role]);

  const handleAcknowledge = (id: string) => {
    setAcknowledgedAlerts((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <div>
      <div className="view-header">
        <div className="view-header-text">
          <h1>Police Traffic Clearance Dashboard</h1>
          <p>Citywide emergency movement tracking, junction clearance, and route prioritization.</p>
        </div>
        <div className="view-header-actions">
          {role !== 'POLICE_DISPATCHER' && (
            <button
              className="btn btn-secondary"
              style={{ fontSize: 12 }}
              onClick={() => switchDemoRole('police')}
            >
              Switch to Police Dispatcher Role
            </button>
          )}
          <button className="btn btn-secondary" onClick={fetchPoliceIncidents} disabled={isLoading}>
            <RefreshCw size={14} className={isLoading ? 'spin' : ''} /> Refresh Alerts
          </button>
        </div>
      </div>

      {/* Rule 10 Compliance Disclaimer */}
      <div className="sim-banner">
        <div className="sim-banner-content">
          <AlertTriangle size={16} />
          <span>
            <strong>DISPATCH EVENT NOTICE (Rule 10):</strong> Alerts displayed here represent operational API dispatch notifications across city police sectors. Cellular SMS integration is prepared as an async worker hook and is not transmitted over cellular networks.
          </span>
        </div>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          Rule 10 Compliant
        </span>
      </div>

      {/* Police Operations Strip */}
      <div className="metric-grid" style={{ marginBottom: 24 }}>
        <div className="metric-card">
          <div className="metric-top">
            <span className="metric-title">Active Emergency Corridors</span>
            <div className="metric-icon-box red">
              <Siren size={18} />
            </div>
          </div>
          <div className="metric-value">{incidents.length}</div>
          <div className="metric-footer">
            <span>High priority road clearance active</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <span className="metric-title">Cleared Junctions</span>
            <div className="metric-icon-box green">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="metric-value">3 / 3</div>
          <div className="metric-footer">
            <span>Trinity • MG Road • Domlur Flyover</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <span className="metric-title">Average Clearance Time</span>
            <div className="metric-icon-box blue">
              <Clock size={18} />
            </div>
          </div>
          <div className="metric-value">42 sec</div>
          <div className="metric-footer">
            <span>Automated signal preemption</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid-2">
        {/* Police Incident Feed */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <ShieldAlert size={18} color="var(--color-warning)" />
              <span>Priority Vehicle Alerts</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Connected to <code>GET /api/police/incidents/</code>
            </span>
          </div>
          <div className="panel-body" style={{ padding: 0 }}>
            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ambulance</th>
                    <th>Corridor Destination</th>
                    <th>Priority</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.length > 0 ? (
                    incidents.map((inc) => (
                      <tr
                        key={inc.id}
                        style={{
                          cursor: 'pointer',
                          backgroundColor:
                            selectedIncident?.id === inc.id ? 'rgba(59, 130, 246, 0.12)' : undefined,
                        }}
                        onClick={() => setSelectedIncident(inc)}
                      >
                        <td>
                          <strong>{inc.ambulance?.vehicle_number || inc.ambulance_vehicle_number || 'KA-01-EQ-9110'}</strong>
                          <span style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)' }}>
                            {inc.incident_number}
                          </span>
                        </td>
                        <td>{inc.hospital?.name || inc.hospital_name || 'Hospital Facility'}</td>
                        <td>
                          <StatusBadge severity={inc.severity} />
                        </td>
                        <td>
                          {acknowledgedAlerts[inc.id] ? (
                            <span style={{ color: 'var(--color-success)', fontSize: 11, fontWeight: 700 }}>
                              ✓ Cleared
                            </span>
                          ) : (
                            <button
                              className="btn btn-secondary"
                              style={{ fontSize: 11, padding: '3px 8px' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAcknowledge(inc.id);
                              }}
                            >
                              Clear Route
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                        No active ambulance alerts requiring traffic clearance.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Selected Alert Details */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Compass size={18} color="var(--color-info)" />
              <span>Route Dispatch Details</span>
            </div>
            {selectedIncident && (
              <StatusBadge severity={selectedIncident.severity} />
            )}
          </div>
          <div className="panel-body">
            {selectedIncident ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <h2 style={{ fontSize: 18, color: '#fff' }}>
                    {selectedIncident.ambulance?.vehicle_number || 'KA-01-EQ-9110'}
                  </h2>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Incident Reference: <strong>{selectedIncident.incident_number}</strong>
                  </span>
                </div>

                <div style={{ backgroundColor: 'var(--bg-app)', padding: 14, borderRadius: 8 }}>
                  <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>
                    Emergency Clearance Corridor
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                    <Navigation size={18} color="var(--color-info)" />
                    <div>
                      <strong style={{ display: 'block', color: '#fff', fontSize: 14 }}>
                        Destination: {selectedIncident.hospital?.name || 'City Central Hospital'}
                      </strong>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Address: {selectedIncident.hospital?.address || 'HAL Old Airport Road Corridor'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Privacy Safeguard notice from Backend Inspection */}
                <div style={{ backgroundColor: 'rgba(56, 189, 248, 0.08)', border: '1px solid rgba(56, 189, 248, 0.25)', padding: 12, borderRadius: 8, fontSize: 12 }}>
                  <Shield size={16} color="var(--color-info)" style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  <strong>HIPAA / Clinical Privacy Shield:</strong> Confidential patient medical history is strictly redacted from police traffic feeds. Only priority and transit location are provided.
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Priority Status
                    </span>
                    <strong style={{ display: 'block', color: 'var(--color-emergency)', fontSize: 14, marginTop: 2 }}>
                      {selectedIncident.severity}
                    </strong>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      Immediate Green Wave
                    </span>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Estimated Junction Arrival
                    </span>
                    <strong style={{ display: 'block', color: '#fff', fontSize: 14, marginTop: 2 }}>
                      2 Mins
                    </strong>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      Domlur Intermediate Ring
                    </span>
                  </div>
                </div>

                <button
                  className={`btn ${acknowledgedAlerts[selectedIncident.id] ? 'btn-success' : 'btn-primary'}`}
                  style={{ width: '100%', marginTop: 8 }}
                  onClick={() => handleAcknowledge(selectedIncident.id)}
                >
                  <Check size={16} />{' '}
                  {acknowledgedAlerts[selectedIncident.id]
                    ? 'Corridor Cleared & Acknowledged'
                    : 'Acknowledge & Confirm Junction Clearance'}
                </button>
              </div>
            ) : (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                Select an alert to inspect traffic routing details.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
