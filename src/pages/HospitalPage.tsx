import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Ambulance,
  Check,
  CheckCircle2,
  Clock,
  HeartPulse,
  Hospital as HospitalIcon,
  Phone,
  RefreshCw,
  Shield,
  Siren,
  User,
} from 'lucide-react';
import { api } from '../api';
import { StatusBadge } from '../components/StatusBadge';
import { useBackend } from '../context/BackendContext';
import { useAuth } from '../context/AuthContext';
import { DEMO_HOSPITALS, DEMO_INCIDENTS } from '../data/demoData';
import type { EmergencyIncident } from '../types';

export const HospitalPage: React.FC = () => {
  const { demoMode } = useBackend();
  const { role, switchDemoRole } = useAuth();

  const [incidents, setIncidents] = useState<EmergencyIncident[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<EmergencyIncident | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [acknowledgedIds, setAcknowledgedIds] = useState<Record<string, boolean>>({});

  const fetchHospitalIncidents = async () => {
    setIsLoading(true);
    try {
      const data = await api.getHospitalIncidents();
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
    fetchHospitalIncidents();
  }, [demoMode, role]);

  const toggleAcknowledge = (id: string) => {
    setAcknowledgedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div>
      <div className="view-header">
        <div className="view-header-text">
          <h1>Hospital ER Inbound Board</h1>
          <p>Triage and pre-arrival clinical coordination for incoming emergency casualties.</p>
        </div>
        <div className="view-header-actions">
          {role !== 'HOSPITAL_STAFF' && (
            <button
              className="btn btn-secondary"
              style={{ fontSize: 12 }}
              onClick={() => switchDemoRole('hospital')}
            >
              Switch to Hospital Staff Role
            </button>
          )}
          <button className="btn btn-secondary" onClick={fetchHospitalIncidents} disabled={isLoading}>
            <RefreshCw size={14} className={isLoading ? 'spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* Hospital Facility Overview Strip */}
      <div className="metric-grid" style={{ marginBottom: 24 }}>
        <div className="metric-card">
          <div className="metric-top">
            <span className="metric-title">Associated Facility</span>
            <div className="metric-icon-box green">
              <HospitalIcon size={18} />
            </div>
          </div>
          <div className="metric-value" style={{ fontSize: 18 }}>
            Manipal Hospital
          </div>
          <div className="metric-footer">
            <span>HAL Old Airport Road • Code HOSP-MPL-01</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <span className="metric-title">Incoming Casualties</span>
            <div className="metric-icon-box red">
              <Siren size={18} />
            </div>
          </div>
          <div className="metric-value">{incidents.length}</div>
          <div className="metric-footer">
            <span>P1 Critical Resuscitation Standby</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <span className="metric-title">Trauma Bays Available</span>
            <div className="metric-icon-box blue">
              <HeartPulse size={18} />
            </div>
          </div>
          <div className="metric-value">04 / 06</div>
          <div className="metric-footer">
            <span>Ventilators Active • Blood Bank Ready</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid-2">
        {/* Incoming Incident Feed */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Siren size={18} color="var(--color-emergency)" />
              <span>Inbound Emergency Dispatches</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Connected to <code>GET /api/hospital/incidents/</code>
            </span>
          </div>
          <div className="panel-body" style={{ padding: 0 }}>
            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Incident</th>
                    <th>Ambulance</th>
                    <th>Priority</th>
                    <th>Status</th>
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
                          <strong>{inc.incident_number}</strong>
                          <span style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)' }}>
                            {new Date(inc.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                        <td>{inc.ambulance?.vehicle_number || inc.ambulance_vehicle_number || 'KA-01-EQ-9110'}</td>
                        <td>
                          <StatusBadge severity={inc.severity} />
                        </td>
                        <td>
                          <StatusBadge status={inc.status} />
                          {acknowledgedIds[inc.id] && (
                            <span style={{ marginLeft: 6, color: 'var(--color-success)', fontSize: 11, fontWeight: 700 }}>
                              ✓ ACK
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                        No emergency casualties dispatched to this hospital.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Clinical Triage & Preparation Panel */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <HeartPulse size={18} color="var(--color-info)" />
              <span>ER Clinical Triage Notes</span>
            </div>
            {selectedIncident && (
              <button
                className={`btn ${acknowledgedIds[selectedIncident.id] ? 'btn-success' : 'btn-primary'}`}
                style={{ fontSize: 12, padding: '5px 12px' }}
                onClick={() => toggleAcknowledge(selectedIncident.id)}
              >
                <Check size={14} />{' '}
                {acknowledgedIds[selectedIncident.id] ? 'Trauma Team Ready (Acked)' : 'Acknowledge Incoming Casualty'}
              </button>
            )}
          </div>
          <div className="panel-body">
            {selectedIncident ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <span className="badge badge-critical" style={{ marginBottom: 6 }}>
                    {selectedIncident.severity} PRIORITY
                  </span>
                  <h2 style={{ fontSize: 18, color: '#fff' }}>{selectedIncident.incident_number}</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
                    {selectedIncident.description || 'Emergency patient transport underway.'}
                  </p>
                </div>

                {/* Patient Triage Card */}
                {selectedIncident.patients && selectedIncident.patients.length > 0 ? (
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 14, borderRadius: 8 }}>
                    <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>
                      Patient Details & Medical History
                    </span>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 8 }}>
                      <div>
                        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Patient Name:</span>
                        <strong style={{ display: 'block', color: '#fff' }}>
                          {selectedIncident.patients[0].name || 'Unidentified'}
                        </strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Age / Gender:</span>
                        <strong style={{ display: 'block', color: '#fff' }}>
                          {selectedIncident.patients[0].age || 'Unknown'} yrs / {selectedIncident.patients[0].gender}
                        </strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Blood Group:</span>
                        <strong style={{ display: 'block', color: '#f87171' }}>
                          {selectedIncident.patients[0].blood_group || 'Unknown'}
                        </strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Estimated ETA:</span>
                        <strong style={{ display: 'block', color: 'var(--color-info)' }}>
                          ~7 Mins (Corridor Active)
                        </strong>
                      </div>
                    </div>

                    <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
                      <span style={{ color: 'var(--text-dim)', fontSize: 11, textTransform: 'uppercase', fontWeight: 700 }}>
                        Vitals & Paramedic Notes:
                      </span>
                      <p style={{ marginTop: 4, color: '#fff', fontSize: 13, lineHeight: 1.5 }}>
                        {selectedIncident.patients[0].medical_notes ||
                          'Paramedic reports acute respiratory distress and severe lacerations. Immediate trauma bay and IV resuscitation required.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: 16, backgroundColor: 'var(--bg-app)', borderRadius: 8, color: 'var(--text-muted)' }}>
                    No patient details registered on this dispatch.
                  </div>
                )}

                {/* Driver Contact & Ambulance Vehicle */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Reporting Driver
                    </span>
                    <strong style={{ display: 'block', color: '#fff', fontSize: 13, marginTop: 2 }}>
                      {selectedIncident.reporting_driver?.username || 'Ravi Kumar'}
                    </strong>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      📞 +91 98450 12345
                    </span>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Vehicle Unit
                    </span>
                    <strong style={{ display: 'block', color: '#fff', fontSize: 13, marginTop: 2 }}>
                      {selectedIncident.ambulance?.vehicle_number || 'KA-01-EQ-9110'}
                    </strong>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {selectedIncident.ambulance?.vehicle_type || 'Advanced Life Support'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                Select an inbound incident to review patient clinical notes.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
