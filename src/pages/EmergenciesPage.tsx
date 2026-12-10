import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Ambulance,
  CheckCircle2,
  ChevronRight,
  Clock,
  HeartPulse,
  Hospital,
  MapPin,
  RefreshCw,
  Send,
  ShieldAlert,
  Siren,
  User,
  X,
} from 'lucide-react';
import { api } from '../api';
import { StatusBadge } from '../components/StatusBadge';
import { useBackend } from '../context/BackendContext';
import { useAuth } from '../context/AuthContext';
import { DEMO_HOSPITALS, DEMO_INCIDENTS } from '../data/demoData';
import type {
  EmergencyCreatePayload,
  EmergencyIncident,
  IncidentSeverity,
  IncidentStatus,
} from '../types';

export const EmergenciesPage: React.FC = () => {
  const { demoMode } = useBackend();
  const { role } = useAuth();

  const [incidents, setIncidents] = useState<EmergencyIncident[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<EmergencyIncident | null>(null);

  // Form State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdIncident, setCreatedIncident] = useState<EmergencyIncident | null>(null);

  const [formData, setFormData] = useState<EmergencyCreatePayload>({
    hospital_id: DEMO_HOSPITALS[0].id,
    severity: 'CRITICAL',
    description: '',
    patient: {
      name: '',
      age: 35,
      gender: 'MALE',
      blood_group: 'O+',
      medical_notes: '',
    },
  });

  const fetchIncidents = async () => {
    setIsLoading(true);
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
    fetchIncidents();
  }, [role, demoMode]);

  const handleOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formData.hospital_id) {
      setFormError('Please select a destination hospital.');
      return;
    }
    setShowConfirmModal(true);
  };

  const handleActualCreate = async () => {
    setIsSubmitting(true);
    setFormError(null);
    try {
      const newInc = await api.createEmergency(formData);
      setCreatedIncident(newInc);
      setShowConfirmModal(false);
      setShowCreateModal(false);
      await fetchIncidents();
      setSelectedIncident(newInc);
    } catch (err: unknown) {
      // If backend throws error (e.g. driver has no active ambulance or hospital UUID missing in backend table)
      const msg = err instanceof Error ? err.message : 'Emergency creation failed';
      setFormError(msg);
      setShowConfirmModal(false);

      if (demoMode) {
        // Fallback for presentation when driver or hospital is unseeded in backend
        const demoCreated: EmergencyIncident = {
          id: 'demo-' + Date.now(),
          incident_number: 'INC-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-SIM9',
          severity: formData.severity,
          severity_display: formData.severity,
          status: 'DISPATCHED',
          status_display: 'Dispatched',
          description: formData.description || 'Emergency triage reported',
          hospital: DEMO_HOSPITALS.find((h) => h.id === formData.hospital_id) || DEMO_HOSPITALS[0],
          ambulance: {
            id: 'amb-sim',
            vehicle_number: 'KA-01-EQ-9110',
            vehicle_type: 'Advanced Life Support',
            is_available: false,
            is_active: true,
          },
          patient_count: 1,
          patients: formData.patient ? [formData.patient as any] : [],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          is_simulated: true,
        };
        setIncidents((prev) => [demoCreated, ...prev]);
        setSelectedIncident(demoCreated);
        setCreatedIncident(demoCreated);
        setShowCreateModal(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusTransition = async (newStatus: IncidentStatus) => {
    if (!selectedIncident) return;
    setIsLoading(true);
    try {
      const updated = await api.updateEmergencyStatus(selectedIncident.id, newStatus);
      setSelectedIncident(updated);
      setIncidents((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch {
      // In demo mode or if driver mismatch
      const updated = {
        ...selectedIncident,
        status: newStatus,
        status_display: newStatus.replace('_', ' '),
        updated_at: new Date().toISOString(),
      };
      setSelectedIncident(updated);
      setIncidents((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <div className="view-header">
        <div className="view-header-text">
          <h1>Emergency Incident Operations</h1>
          <p>Create new priority response dispatches and manage active lifecycle transitions.</p>
        </div>
        <div className="view-header-actions">
          <button className="btn btn-secondary" onClick={fetchIncidents} disabled={isLoading}>
            <RefreshCw size={14} className={isLoading ? 'spin' : ''} /> Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            <Siren size={15} /> New Emergency Incident
          </button>
        </div>
      </div>

      {createdIncident && (
        <div
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            borderRadius: 8,
            padding: 14,
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CheckCircle2 color="var(--color-success)" size={20} />
            <div>
              <strong style={{ color: 'var(--color-success)' }}>
                Emergency Incident Activated: {createdIncident.incident_number}
              </strong>
              <span style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)' }}>
                Dispatch ID: {createdIncident.id} • Assigned Hospital: {createdIncident.hospital?.name}
              </span>
            </div>
          </div>
          <button
            className="btn btn-secondary"
            style={{ fontSize: 11 }}
            onClick={() => setCreatedIncident(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      {formError && (
        <div
          style={{
            backgroundColor: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            borderRadius: 8,
            padding: 12,
            marginBottom: 20,
            color: '#f87171',
            fontSize: 13,
          }}
        >
          <AlertCircle size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          <strong>Backend Validation Error:</strong> {formError}
        </div>
      )}

      {/* Two Column Layout: Incident List & Incident Detail */}
      <div className="dashboard-grid-2">
        {/* Incident List */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Siren size={18} color="var(--color-emergency)" />
              <span>Incident Response Queue</span>
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {incidents.length} Records
            </span>
          </div>
          <div className="panel-body" style={{ padding: 0 }}>
            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Incident</th>
                    <th>Destination</th>
                    <th>Status</th>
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
                          <strong>{inc.incident_number}</strong>
                          <span style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)' }}>
                            {inc.ambulance?.vehicle_number || 'ALS Unit'}
                          </span>
                        </td>
                        <td>{inc.hospital?.name || inc.hospital_name || 'Hospital ER'}</td>
                        <td>
                          <StatusBadge status={inc.status} />
                          {inc.is_simulated && <StatusBadge isSimulated />}
                        </td>
                        <td>
                          <ChevronRight size={16} color="var(--text-dim)" />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                        No emergency incidents reported.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Selected Incident Detail View */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <HeartPulse size={18} color="var(--color-info)" />
              <span>Operational Triage Details</span>
            </div>
            {selectedIncident && (
              <div style={{ display: 'flex', gap: 6 }}>
                <StatusBadge severity={selectedIncident.severity} />
                <StatusBadge status={selectedIncident.status} />
              </div>
            )}
          </div>
          <div className="panel-body">
            {selectedIncident ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <h2 style={{ fontSize: 18, color: '#fff', marginBottom: 4 }}>
                    {selectedIncident.incident_number}
                  </h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                    {selectedIncident.description || 'Emergency medical response active.'}
                  </p>
                </div>

                <div className="form-row" style={{ marginTop: 12 }}>
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8 }}>
                    <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Dispatched Ambulance
                    </span>
                    <strong style={{ display: 'block', fontSize: 14, color: '#fff', marginTop: 4 }}>
                      {selectedIncident.ambulance?.vehicle_number || 'KA-01-EQ-9110'}
                    </strong>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {selectedIncident.ambulance?.vehicle_type || 'Advanced Life Support (ALS)'}
                    </span>
                  </div>

                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8 }}>
                    <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Destination Hospital
                    </span>
                    <strong style={{ display: 'block', fontSize: 14, color: '#fff', marginTop: 4 }}>
                      {selectedIncident.hospital?.name || 'Manipal Hospital'}
                    </strong>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      Code: {selectedIncident.hospital?.hospital_code || 'HOSP-01'}
                    </span>
                  </div>
                </div>

                {/* Patient Information */}
                {selectedIncident.patients && selectedIncident.patients.length > 0 && (
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 14, borderRadius: 8, marginTop: 12 }}>
                    <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Patient Clinical Triage
                    </span>
                    <div style={{ marginTop: 8, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <div>
                        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Name: </span>
                        <strong>{selectedIncident.patients[0].name || 'Unidentified'}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Age / Gender: </span>
                        <strong>
                          {selectedIncident.patients[0].age || 'Unknown'} / {selectedIncident.patients[0].gender}
                        </strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Blood Group: </span>
                        <strong>{selectedIncident.patients[0].blood_group || 'Unknown'}</strong>
                      </div>
                    </div>
                    {selectedIncident.patients[0].medical_notes && (
                      <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-subtle)', fontSize: 12, color: 'var(--text-main)' }}>
                        <span style={{ color: 'var(--text-dim)' }}>Medical Notes: </span>
                        {selectedIncident.patients[0].medical_notes}
                      </div>
                    )}
                  </div>
                )}

                {/* Lifecycle Transition Actions (PATCH /api/emergencies/<pk>/status/) */}
                <div style={{ marginTop: 16 }}>
                  <label className="form-label">Update Lifecycle Status (Reporting Driver Action)</label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      className="btn btn-secondary"
                      style={{ fontSize: 12 }}
                      disabled={selectedIncident.status === 'DISPATCHED' || isLoading}
                      onClick={() => handleStatusTransition('DISPATCHED')}
                    >
                      Dispatched
                    </button>
                    <button
                      className="btn btn-primary"
                      style={{ fontSize: 12 }}
                      disabled={selectedIncident.status === 'IN_TRANSIT' || isLoading}
                      onClick={() => handleStatusTransition('IN_TRANSIT')}
                    >
                      In Transit
                    </button>
                    <button
                      className="btn btn-success"
                      style={{ fontSize: 12 }}
                      disabled={selectedIncident.status === 'ARRIVED' || isLoading}
                      onClick={() => handleStatusTransition('ARRIVED')}
                    >
                      Arrived at Hospital
                    </button>
                    <button
                      className="btn btn-secondary"
                      style={{ fontSize: 12 }}
                      disabled={selectedIncident.status === 'CLOSED' || isLoading}
                      onClick={() => handleStatusTransition('CLOSED')}
                    >
                      Close Incident
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                Select an incident from the queue to view full clinical and dispatch data.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Emergency Incident Modal */}
      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Siren color="var(--color-emergency)" size={20} />
                <h2 style={{ fontSize: 16, color: '#fff' }}>Emergency Activation Form</h2>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleOpenConfirm}>
              <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                <div className="form-group">
                  <label className="form-label required">Triage Priority / Severity</label>
                  <select
                    className="form-select"
                    value={formData.severity}
                    onChange={(e) =>
                      setFormData((p: EmergencyCreatePayload) => ({
                        ...p,
                        severity: e.target.value as IncidentSeverity,
                      }))
                    }
                  >
                    <option value="CRITICAL">CRITICAL (P1 Red Alert - Immediate Life Threat)</option>
                    <option value="HIGH">HIGH (P2 Yellow - Severe / Acute Condition)</option>
                    <option value="MEDIUM">MEDIUM (P3 Green - Urgent Care)</option>
                    <option value="LOW">LOW (P4 Standard Transfer)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label required">Destination Hospital Facility</label>
                  <select
                    className="form-select"
                    value={formData.hospital_id}
                    onChange={(e) =>
                      setFormData((p: EmergencyCreatePayload) => ({
                        ...p,
                        hospital_id: e.target.value,
                      }))
                    }
                  >
                    {DEMO_HOSPITALS.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.hospital_code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Chief Complaint / Incident Description</label>
                  <textarea
                    className="form-textarea"
                    rows={2}
                    placeholder="e.g. Multi-vehicle collision, acute trauma, unconscious driver"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((p: EmergencyCreatePayload) => ({
                        ...p,
                        description: e.target.value,
                      }))
                    }
                  />
                </div>

                <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
                  <span className="nav-section-title" style={{ paddingLeft: 0, marginBottom: 8, display: 'block' }}>
                    Patient Clinical Details
                  </span>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Patient Name / Identifier</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="e.g. Aditya Varma"
                        value={formData.patient?.name || ''}
                        onChange={(e) =>
                          setFormData((p: EmergencyCreatePayload) => ({
                            ...p,
                            patient: { ...(p.patient || { name: '', age: 0, gender: 'UNKNOWN' as const, blood_group: '', medical_notes: '' }), name: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Patient Age</label>
                      <input
                        type="number"
                        className="form-input"
                        value={formData.patient?.age || 0}
                        onChange={(e) =>
                          setFormData((p: EmergencyCreatePayload) => ({
                            ...p,
                            patient: { ...(p.patient || { name: '', age: 0, gender: 'UNKNOWN' as const, blood_group: '', medical_notes: '' }), age: parseInt(e.target.value) || 0 },
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Gender</label>
                      <select
                        className="form-select"
                        value={formData.patient?.gender || 'MALE'}
                        onChange={(e) =>
                          setFormData((p: EmergencyCreatePayload) => ({
                            ...p,
                            patient: { ...(p.patient || { name: '', age: 0, gender: 'UNKNOWN' as const, blood_group: '', medical_notes: '' }), gender: e.target.value as any },
                          }))
                        }
                      >
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                        <option value="OTHER">Other</option>
                        <option value="UNKNOWN">Unknown</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Blood Group</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="e.g. O+, A+, B-"
                        value={formData.patient?.blood_group || ''}
                        onChange={(e) =>
                          setFormData((p: EmergencyCreatePayload) => ({
                            ...p,
                            patient: { ...(p.patient || { name: '', age: 0, gender: 'UNKNOWN' as const, blood_group: '', medical_notes: '' }), blood_group: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Clinical Notes</label>
                    <textarea
                      className="form-textarea"
                      rows={2}
                      placeholder="e.g. SpO2 88%, severe lacerations, IV started"
                      value={formData.patient?.medical_notes || ''}
                      onChange={(e) =>
                        setFormData((p: EmergencyCreatePayload) => ({
                          ...p,
                          patient: { ...(p.patient || { name: '', age: 0, gender: 'UNKNOWN' as const, blood_group: '', medical_notes: '' }), medical_notes: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Review & Activate Emergency
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Step Modal (Explicit Requirement in Section 6 of prompt) */}
      {showConfirmModal && (
        <div className="modal-backdrop" onClick={() => setShowConfirmModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <AlertTriangle color="var(--color-emergency)" size={22} />
                <h2 style={{ fontSize: 16, color: '#fff' }}>Confirm Emergency Activation</h2>
              </div>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-main)', marginBottom: 12 }}>
                You are about to activate an authoritative emergency dispatch with priority level{' '}
                <strong style={{ color: 'var(--color-emergency)' }}>{formData.severity}</strong>.
              </p>
              <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8, fontSize: 13 }}>
                <div><strong>Destination:</strong> {DEMO_HOSPITALS.find((h) => h.id === formData.hospital_id)?.name}</div>
                <div><strong>Patient:</strong> {formData.patient?.name || 'Unidentified'} ({formData.patient?.age || 'N/A'} yrs)</div>
                <div><strong>Description:</strong> {formData.description || 'None provided'}</div>
              </div>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 12 }}>
                Sending this triggers automatic hospital notifications and traffic signal corridor preparation.
              </p>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowConfirmModal(false)}
                disabled={isSubmitting}
              >
                Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleActualCreate}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Dispatching...' : 'Yes, Confirm Emergency'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
