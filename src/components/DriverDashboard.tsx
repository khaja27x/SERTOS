import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Bell,
  Building2,
  CarFront,
  Check,
  CheckCircle2,
  Clock,
  HeartPulse,
  History,
  LogOut,
  MapPin,
  Navigation,
  Pause,
  Phone,
  Play,
  Radio,
  RefreshCw,
  Route,
  ShieldAlert,
  ShieldCheck,
  Siren,
  UserCheck,
  UserRound,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBackend } from '../context/BackendContext';
import {
  BENGALURU_LOCATIONS,
  DEMO_BENGALURU_HOSPITALS,
  buildSimulatedRoutePoints,
  estimateEtaMinutes,
  haversineDistanceKm,
} from '../demo/demoEngine';
import { MapView } from './MapView';
import './DriverDashboard.css';

type Props = {
  onBackToAccount: () => void;
  onLogout: () => Promise<void>;
};

type DutyStatus = 'AVAILABLE' | 'ON DUTY' | 'UNAVAILABLE' | 'OFF DUTY';

type MissionStatus =
  | 'REQUEST RECEIVED'
  | 'ACCEPTED'
  | 'NAVIGATING TO PATIENT'
  | 'PATIENT PICKUP'
  | 'HOSPITAL TRANSFER'
  | 'COMPLETED';

const MISSION_FLOW: MissionStatus[] = [
  'REQUEST RECEIVED',
  'ACCEPTED',
  'NAVIGATING TO PATIENT',
  'PATIENT PICKUP',
  'HOSPITAL TRANSFER',
  'COMPLETED',
];

interface DriverMission {
  id: string;
  emergencyType: string;
  priority: 'HIGH' | 'CRITICAL';
  pickupName: string;
  pickupLat: number;
  pickupLng: number;
  hospitalId: string;
  hospitalName: string;
  hospitalLat: number;
  hospitalLng: number;
  dispatchTime: string;
  distanceKm: number;
  etaMinutes: number;
  status: MissionStatus;
  paused: boolean;
  patient: {
    age?: number | null;
    gender?: string | null;
    condition: string;
    notes?: string | null;
    vitals?: {
      heartRate?: string | null;
      spo2?: string | null;
      bp?: string | null;
      temperature?: string | null;
    } | null;
  };
}

interface MissionHistoryItem {
  id: string;
  dateTime: string;
  emergencyType: string;
  pickup: string;
  hospital: string;
  duration: string;
  distanceKm: number;
  status: 'COMPLETED' | 'REJECTED';
  notes: string;
}

interface DriverNotification {
  id: string;
  category: 'ASSIGNMENT' | 'HOSPITAL' | 'ROUTE' | 'POLICE' | 'SIGNAL' | 'SYSTEM';
  title: string;
  message: string;
  time: string;
  read: boolean;
}

interface DriverDashboardPersisted {
  dutyStatus: DutyStatus;
  dutyStartedAt: string | null;
  tripsToday: number;
  completedCount: number;
  distanceTravelledKm: number;
  selectedRouteIndex: number;
  mission: DriverMission | null;
  history: MissionHistoryItem[];
  notifications: DriverNotification[];
}

const DRIVER_STORAGE_KEY = 'sertos_driver_dashboard_v1';

function createSampleMission(num = 1): DriverMission {
  const pickup = BENGALURU_LOCATIONS[(num - 1) % BENGALURU_LOCATIONS.length];
  const hospital = DEMO_BENGALURU_HOSPITALS[(num - 1) % 3];
  const distanceKm = haversineDistanceKm(pickup.latitude, pickup.longitude, hospital.latitude, hospital.longitude);
  const etaMinutes = estimateEtaMinutes(distanceKm, 42);

  return {
    id: `SRT-DRV-2026-${String(num).padStart(3, '0')}`,
    emergencyType: num % 2 === 1 ? 'Road Accident Trauma' : 'Cardiac Emergency',
    priority: num % 2 === 1 ? 'CRITICAL' : 'HIGH',
    pickupName: `${pickup.name}, Bengaluru`,
    pickupLat: pickup.latitude,
    pickupLng: pickup.longitude,
    hospitalId: hospital.id,
    hospitalName: hospital.name,
    hospitalLat: hospital.latitude,
    hospitalLng: hospital.longitude,
    dispatchTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    distanceKm,
    etaMinutes,
    status: 'REQUEST RECEIVED',
    paused: false,
    patient: {
      age: num % 2 === 1 ? 34 : null,
      gender: num % 2 === 1 ? 'Male' : null,
      condition: num % 2 === 1 ? 'Unconscious, breathing normal (Demo)' : 'Severe chest pain (Demo)',
      notes: 'Simulated dispatch triage notes for demonstration.',
      vitals: null, // Explicitly unavailable unless provided
    },
  };
}

const DEFAULT_PERSISTED: DriverDashboardPersisted = {
  dutyStatus: 'AVAILABLE',
  dutyStartedAt: new Date().toISOString(),
  tripsToday: 3,
  completedCount: 3,
  distanceTravelledKm: 18.4,
  selectedRouteIndex: 0,
  mission: createSampleMission(4),
  history: [
    {
      id: 'SRT-DRV-2026-001',
      dateTime: 'Today, 09:15 AM',
      emergencyType: 'Road Accident',
      pickup: 'Majestic, Bengaluru',
      hospital: 'Victoria Hospital Trauma Centre',
      duration: '11 mins',
      distanceKm: 2.3,
      status: 'COMPLETED',
      notes: 'Completed demo transfer with simulated corridor clearance.',
    },
    {
      id: 'SRT-DRV-2026-002',
      dateTime: 'Today, 11:02 AM',
      emergencyType: 'Cardiac Emergency',
      pickup: 'Indiranagar, Bengaluru',
      hospital: 'Manipal Hospital (HAL Road)',
      duration: '9 mins',
      distanceKm: 3.1,
      status: 'COMPLETED',
      notes: 'Completed demo transfer. Patient handed over to ER.',
    },
    {
      id: 'SRT-DRV-2026-003',
      dateTime: 'Today, 12:30 PM',
      emergencyType: 'Respiratory Distress',
      pickup: 'MG Road, Bengaluru',
      hospital: 'Bowring & Lady Curzon Hospital',
      duration: '8 mins',
      distanceKm: 2.0,
      status: 'COMPLETED',
      notes: 'Completed demo transfer.',
    },
  ],
  notifications: [
    {
      id: 'n-1',
      category: 'ASSIGNMENT',
      title: 'New Emergency Request (DEMO)',
      message: 'Incident SRT-DRV-2026-004 awaiting driver acceptance near Majestic.',
      time: 'Just now',
      read: false,
    },
    {
      id: 'n-2',
      category: 'POLICE',
      title: 'Police Corridor Standby (SIMULATED)',
      message: 'Traffic dispatch simulation ready on KG Road corridor.',
      time: '2m ago',
      read: false,
    },
    {
      id: 'n-3',
      category: 'HOSPITAL',
      title: 'ER Readiness Update (DEMO)',
      message: 'Victoria Hospital Trauma Centre marked Available (Simulated).',
      time: '5m ago',
      read: true,
    },
  ],
};

function loadPersisted(): DriverDashboardPersisted {
  try {
    const raw = window.localStorage.getItem(DRIVER_STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED;
    return { ...DEFAULT_PERSISTED, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

export const DriverDashboard: React.FC<Props> = ({ onBackToAccount, onLogout }) => {
  const { user, isDemoSession } = useAuth();
  const { isOnline, demoMode } = useBackend();

  const [tab, setTab] = useState<'overview' | 'route' | 'history' | 'notifications' | 'profile'>('overview');
  const [state, setState] = useState<DriverDashboardPersisted>(loadPersisted);
  const [toast, setToast] = useState('');
  const [confirmModal, setConfirmModal] = useState<null | {
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void;
  }>(null);
  const [selectedHistory, setSelectedHistory] = useState<MissionHistoryItem | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(DRIVER_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  const addNotification = (
    category: DriverNotification['category'],
    title: string,
    message: string
  ) => {
    setState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `n-${Date.now()}`,
          category,
          title,
          message,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          read: false,
        },
        ...prev.notifications,
      ].slice(0, 25),
    }));
  };

  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const mission = state.mission;
  const isActiveMission = Boolean(
    mission && mission.status !== 'REQUEST RECEIVED' && mission.status !== 'COMPLETED'
  );

  // Ambulance simulated base coordinates (slightly offset from pickup until navigating)
  const ambulanceCoords = useMemo(() => {
    if (!mission) return { lat: 12.9716, lng: 77.5946 };
    if (mission.status === 'NAVIGATING TO PATIENT') {
      return {
        lat: Number(((mission.pickupLat + 12.9716) / 2).toFixed(5)),
        lng: Number(((mission.pickupLng + 77.5946) / 2).toFixed(5)),
      };
    }
    if (mission.status === 'PATIENT PICKUP') {
      return { lat: mission.pickupLat, lng: mission.pickupLng };
    }
    if (mission.status === 'HOSPITAL TRANSFER') {
      return {
        lat: Number(((mission.pickupLat + mission.hospitalLat) / 2).toFixed(5)),
        lng: Number(((mission.pickupLng + mission.hospitalLng) / 2).toFixed(5)),
      };
    }
    if (mission.status === 'COMPLETED') {
      return { lat: mission.hospitalLat, lng: mission.hospitalLng };
    }
    return { lat: 12.9716, lng: 77.5946 };
  }, [mission]);

  const routeAlternatives = useMemo(() => {
    if (!mission) return [];
    const baseDist = mission.distanceKm;
    const baseEta = mission.etaMinutes;
    return [
      { label: 'Primary Corridor (Simulated)', distanceKm: baseDist, etaMin: baseEta, traffic: 'Preemption Ready (Sim)' },
      { label: 'Alternate Ring Road (Simulated)', distanceKm: Number((baseDist * 1.22).toFixed(2)), etaMin: baseEta + 4, traffic: 'Moderate (Sim)' },
    ];
  }, [mission]);

  const routePoints = useMemo(() => {
    if (!mission) return undefined;
    return buildSimulatedRoutePoints(
      ambulanceCoords.lat,
      ambulanceCoords.lng,
      mission.status === 'NAVIGATING TO PATIENT' ? mission.pickupLat : mission.hospitalLat,
      mission.status === 'NAVIGATING TO PATIENT' ? mission.pickupLng : mission.hospitalLng
    );
  }, [mission, ambulanceCoords]);

  // Mission Transitions
  const transitionMission = (nextStatus: MissionStatus) => {
    if (!mission) return;
    if (nextStatus === 'ACCEPTED' && (state.dutyStatus === 'UNAVAILABLE' || state.dutyStatus === 'OFF DUTY')) {
      notify(`Cannot accept mission while status is ${state.dutyStatus}. Go Available or Start Duty first.`);
      return;
    }

    if (nextStatus === 'COMPLETED') {
      const entry: MissionHistoryItem = {
        id: mission.id,
        dateTime: `Today, ${mission.dispatchTime}`,
        emergencyType: mission.emergencyType,
        pickup: mission.pickupName,
        hospital: mission.hospitalName,
        duration: `${mission.etaMinutes} mins (Demo)`,
        distanceKm: mission.distanceKm,
        status: 'COMPLETED',
        notes: mission.patient.notes || 'Completed demo emergency transfer.',
      };
      setState((prev) => ({
        ...prev,
        dutyStatus: 'AVAILABLE',
        tripsToday: prev.tripsToday + 1,
        completedCount: prev.completedCount + 1,
        distanceTravelledKm: Number((prev.distanceTravelledKm + mission.distanceKm).toFixed(1)),
        mission: { ...mission, status: 'COMPLETED', paused: false },
        history: [entry, ...prev.history],
      }));
      addNotification('HOSPITAL', 'Mission Completed (DEMO)', `${mission.id} completed at ${mission.hospitalName}.`);
      notify(`Mission ${mission.id} completed!`);
      return;
    }

    setState((prev) => ({
      ...prev,
      dutyStatus: nextStatus === 'ACCEPTED' ? 'ON DUTY' : prev.dutyStatus,
      mission: prev.mission ? { ...prev.mission, status: nextStatus, paused: false } : null,
    }));
    addNotification('ASSIGNMENT', `Mission ${nextStatus}`, `${mission.id} transitioned to ${nextStatus}.`);
    notify(`Mission status updated: ${nextStatus}`);
  };

  const handleRejectMission = () => {
    if (!mission) return;
    setConfirmModal({
      title: 'Reject Emergency Assignment?',
      message: `Confirm rejecting ${mission.id} (${mission.emergencyType}). It will be logged in Mission History as REJECTED.`,
      confirmLabel: 'Confirm Reject',
      danger: true,
      onConfirm: () => {
        const entry: MissionHistoryItem = {
          id: mission.id,
          dateTime: `Today, ${mission.dispatchTime}`,
          emergencyType: mission.emergencyType,
          pickup: mission.pickupName,
          hospital: mission.hospitalName,
          duration: '0 mins',
          distanceKm: 0,
          status: 'REJECTED',
          notes: 'Rejected by driver in Demo Mode.',
        };
        setState((prev) => ({
          ...prev,
          mission: null,
          history: [entry, ...prev.history],
        }));
        addNotification('SYSTEM', 'Mission Rejected (DEMO)', `${mission.id} returned to dispatch queue.`);
        setConfirmModal(null);
        notify(`Rejected ${mission.id}.`);
      },
    });
  };

  const handleLoadNextDemoMission = () => {
    const nextNum = state.history.length + 2;
    const nextMission = createSampleMission(nextNum);
    setState((prev) => ({ ...prev, mission: nextMission }));
    addNotification('ASSIGNMENT', 'New Demo Assignment', `${nextMission.id} (${nextMission.emergencyType}) received.`);
    notify(`Loaded demo mission ${nextMission.id}.`);
  };

  // Duty Controls
  const handleDutyChange = (target: DutyStatus) => {
    if (target === 'OFF DUTY' && isActiveMission) {
      setConfirmModal({
        title: 'Active Emergency In Progress',
        message: 'You cannot end duty during an active emergency unless an authorized emergency handover is completed. Confirm authorized handover?',
        confirmLabel: 'Authorize Handover & End Duty',
        danger: true,
        onConfirm: () => {
          setState((prev) => ({
            ...prev,
            dutyStatus: 'OFF DUTY',
            dutyStartedAt: null,
            mission: null,
          }));
          addNotification('SYSTEM', 'Emergency Handover Completed', 'Duty ended after authorized handover.');
          setConfirmModal(null);
          notify('Authorized handover completed. Duty ended.');
        },
      });
      return;
    }

    setState((prev) => ({
      ...prev,
      dutyStatus: target,
      dutyStartedAt: target === 'OFF DUTY' ? null : prev.dutyStartedAt || new Date().toISOString(),
    }));
    notify(`Driver status updated to ${target}.`);
  };

  // Quick Actions
  const handleQuickAction = (action: 'SOS' | 'CONTROL' | 'ROADBLOCK' | 'VEHICLE' | 'HOSPITAL') => {
    if (action === 'SOS') {
      setConfirmModal({
        title: 'Trigger SOS / Emergency Support?',
        message: 'This will send a simulated SOS alert to SERTOS Control Room (no real emergency call is placed).',
        confirmLabel: 'Trigger SOS (Demo)',
        danger: true,
        onConfirm: () => {
          addNotification('SYSTEM', 'SOS Triggered (SIMULATED)', 'Demo SOS alert logged to Control Room.');
          setConfirmModal(null);
          notify('SOS alert sent to Control Room (SIMULATED).');
        },
      });
      return;
    }
    if (action === 'CONTROL') {
      addNotification('SYSTEM', 'Control Room Contacted (DEMO)', 'Voice/radio check logged with SERTOS Dispatch.');
      notify('Control Room contacted (DEMO).');
    } else if (action === 'ROADBLOCK') {
      addNotification('ROUTE', 'Road Block Reported (DEMO)', 'Route recalculated to avoid reported obstruction.');
      setState((prev) => ({ ...prev, selectedRouteIndex: prev.selectedRouteIndex === 0 ? 1 : 0 }));
      notify('Road block reported & alternate route selected (DEMO).');
    } else if (action === 'VEHICLE') {
      addNotification('SYSTEM', 'Vehicle Issue Logged (DEMO)', 'Maintenance ticket noted for KA-01-EQ-9110.');
      notify('Vehicle issue reported to Fleet Ops (DEMO).');
    } else if (action === 'HOSPITAL') {
      addNotification('HOSPITAL', 'Hospital Contacted (DEMO)', `Simulated ER ping sent to ${mission?.hospitalName || 'nearest hospital'}.`);
      notify(`Hospital ER contacted (DEMO).`);
    }
  };

  const driverName = user?.username || 'driver_ravi';
  const driverBadge = user?.badge_or_employee_id || 'DRV-BLR-042';
  const dutyHoursDisplay = state.dutyStartedAt ? 'Active Shift (Demo)' : '0h 00m (Off Duty)';

  // Coordination statuses derived honestly from mission state
  const coordPolice = !mission || mission.status === 'REQUEST RECEIVED' ? 'Pending' : 'Acknowledged (Simulated)';
  const coordSignals = mission && (mission.status === 'NAVIGATING TO PATIENT' || mission.status === 'HOSPITAL TRANSFER') ? 'Simulated GREEN' : 'Pending';
  const coordHospital = !mission || mission.status === 'REQUEST RECEIVED' ? 'Pending' : 'Sent (Simulated)';

  return (
    <div className="driver-dashboard">
      {/* TOP NAVIGATION */}
      <header className="dd-header">
        <div className="dd-brand">
          <Activity size={36} strokeWidth={1.8} />
          <div className="dd-brand-text">
            <strong>SERTOS DRIVER</strong>
            <small>Smart Emergency Response &amp; Traffic Optimization System</small>
          </div>
        </div>

        <div className="dd-header-right">
          <span className={`dd-pill ${state.dutyStatus === 'UNAVAILABLE' || state.dutyStatus === 'OFF DUTY' ? 'warn' : ''}`}>
            <UserCheck size={14} /> {state.dutyStatus}
          </span>
          <span className="dd-pill">
            <CarFront size={14} /> KA-01-EQ-9110
          </span>
          <span className="dd-pill">
            <UserRound size={14} /> {driverName} · {driverBadge}
          </span>
          <button type="button" className="dd-icon-btn" onClick={() => setTab('notifications')}>
            <Bell size={15} /> Notifications ({unreadCount})
          </button>
          <button type="button" className="dd-icon-btn" onClick={() => setTab('profile')}>
            <UserRound size={15} /> Profile
          </button>
          <button type="button" className="dd-icon-btn" onClick={onBackToAccount}>
            <ArrowLeft size={15} /> Back
          </button>
          <button type="button" className="dd-icon-btn danger" onClick={onLogout}>
            <LogOut size={15} /> Logout
          </button>
        </div>
      </header>

      {/* SECTION TABS */}
      <nav className="dd-nav-tabs" aria-label="Driver Dashboard Sections">
        <button type="button" className={`dd-tab ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
          <Siren size={15} /> Overview &amp; Mission
        </button>
        <button type="button" className={`dd-tab ${tab === 'route' ? 'active' : ''}`} onClick={() => setTab('route')}>
          <Route size={15} /> Route &amp; Map
        </button>
        <button type="button" className={`dd-tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
          <History size={15} /> Mission History ({state.history.length})
        </button>
        <button type="button" className={`dd-tab ${tab === 'notifications' ? 'active' : ''}`} onClick={() => setTab('notifications')}>
          <Bell size={15} /> Notifications ({unreadCount})
        </button>
        <button type="button" className={`dd-tab ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>
          <ShieldCheck size={15} /> Profile &amp; Duty
        </button>
      </nav>

      <main className="dd-content">
        {/* KPI OVERVIEW CARDS */}
        <section className="dd-kpis">
          <article className="dd-glass dd-kpi">
            <span className="dd-kpi-icon"><UserCheck size={20} /></span>
            <div><small>Duty Status (DEMO)</small><strong>{state.dutyStatus}</strong></div>
          </article>
          <article className="dd-glass dd-kpi">
            <span className="dd-kpi-icon"><CarFront size={20} /></span>
            <div><small>Assigned Ambulance</small><strong>KA-01-EQ-9110</strong></div>
          </article>
          <article className="dd-glass dd-kpi">
            <span className="dd-kpi-icon"><Navigation size={20} /></span>
            <div><small>Today's Trips (DEMO)</small><strong>{state.tripsToday}</strong></div>
          </article>
          <article className="dd-glass dd-kpi">
            <span className="dd-kpi-icon"><CheckCircle2 size={20} /></span>
            <div><small>Completed Emergencies</small><strong>{state.completedCount}</strong></div>
          </article>
          <article className="dd-glass dd-kpi">
            <span className="dd-kpi-icon"><Route size={20} /></span>
            <div><small>Distance Travelled (DEMO)</small><strong>{state.distanceTravelledKm} km</strong></div>
          </article>
        </section>

        {/* TAB 1: OVERVIEW & MISSION */}
        {tab === 'overview' && (
          <div className="dd-grid-main">
            {/* LEFT COLUMN: EMERGENCY MISSION PANEL + QUICK ACTIONS */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <section className="dd-glass dd-card">
                <div className="dd-card-head">
                  <h2><Siren size={18} style={{ color: '#34d399' }} /> Emergency Mission Panel</h2>
                  <span className={`dd-pill ${mission?.priority === 'CRITICAL' ? 'danger' : 'warn'}`}>
                    {mission ? `${mission.id} · ${mission.priority}` : 'NO ACTIVE MISSION'}
                  </span>
                </div>

                {mission ? (
                  <>
                    {/* 6-step Mission Progress */}
                    <div className="dd-steps">
                      {MISSION_FLOW.map((step, i) => {
                        const curIdx = MISSION_FLOW.indexOf(mission.status);
                        const cls = i < curIdx ? 'done' : i === curIdx ? 'current' : '';
                        return (
                          <div key={step} className={`dd-step ${cls}`}>
                            {step}
                          </div>
                        );
                      })}
                    </div>

                    <div className="dd-info-grid">
                      <div className="dd-field"><small>Emergency Type</small><strong>{mission.emergencyType}</strong></div>
                      <div className="dd-field"><small>Mission Status</small><strong style={{ color: '#34d399' }}>{mission.status}{mission.paused ? ' (PAUSED)' : ''}</strong></div>
                      <div className="dd-field"><small>Pickup Location</small><strong>{mission.pickupName}</strong></div>
                      <div className="dd-field"><small>Destination Hospital</small><strong>{mission.hospitalName}</strong></div>
                      <div className="dd-field"><small>Dispatch Time</small><strong>{mission.dispatchTime}</strong></div>
                      <div className="dd-field"><small>Estimated Arrival (DEMO ETA)</small><strong>{mission.etaMinutes} min · {mission.distanceKm} km</strong></div>
                    </div>

                    {/* Functional Mission State Buttons */}
                    <div className="dd-btn-row">
                      <button type="button" className="dd-btn primary" disabled={mission.status !== 'REQUEST RECEIVED'} onClick={() => transitionMission('ACCEPTED')}>
                        <Check size={14} /> Accept Emergency
                      </button>
                      <button type="button" className="dd-btn danger" disabled={mission.status !== 'REQUEST RECEIVED'} onClick={handleRejectMission}>
                        Reject Emergency
                      </button>
                      <button type="button" className="dd-btn primary" disabled={mission.status !== 'ACCEPTED'} onClick={() => transitionMission('NAVIGATING TO PATIENT')}>
                        <Navigation size={14} /> Start Navigation
                      </button>
                      <button type="button" className="dd-btn primary" disabled={mission.status !== 'NAVIGATING TO PATIENT'} onClick={() => transitionMission('PATIENT PICKUP')}>
                        <MapPin size={14} /> Arrived at Pickup
                      </button>
                      <button type="button" className="dd-btn primary" disabled={mission.status !== 'PATIENT PICKUP'} onClick={() => transitionMission('HOSPITAL TRANSFER')}>
                        <UserCheck size={14} /> Patient Picked Up
                      </button>
                      <button type="button" className="dd-btn primary" disabled={mission.status !== 'HOSPITAL TRANSFER'} onClick={() => transitionMission('COMPLETED')}>
                        <Building2 size={14} /> Arrived at Hospital / Complete Mission
                      </button>
                      {mission.status === 'COMPLETED' && (
                        <button type="button" className="dd-btn" onClick={handleLoadNextDemoMission}>
                          <RefreshCw size={14} /> Load Next Demo Mission
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div style={{ padding: 16, textAlign: 'center', color: '#9fb8b0' }}>
                    <p style={{ margin: '0 0 12px' }}>No active mission in queue.</p>
                    <button type="button" className="dd-btn primary" onClick={handleLoadNextDemoMission}>
                      <RefreshCw size={14} /> Load Demo Mission
                    </button>
                  </div>
                )}
              </section>

              {/* DRIVER QUICK ACTIONS */}
              <section className="dd-glass dd-card">
                <div className="dd-card-head">
                  <h2><Radio size={18} style={{ color: '#34d399' }} /> Driver Quick Actions</h2>
                  <span className="dd-pill">DEMO CONTROLS</span>
                </div>
                <div className="dd-btn-row">
                  <button type="button" className="dd-btn danger" onClick={() => handleQuickAction('SOS')}>
                    <ShieldAlert size={14} /> SOS / Emergency Support
                  </button>
                  <button type="button" className="dd-btn" onClick={() => handleQuickAction('CONTROL')}>
                    <Phone size={14} /> Call Control Room
                  </button>
                  <button type="button" className="dd-btn" onClick={() => handleQuickAction('ROADBLOCK')}>
                    <AlertTriangle size={14} /> Report Road Block
                  </button>
                  <button type="button" className="dd-btn" onClick={() => handleQuickAction('VEHICLE')}>
                    <Wrench size={14} /> Report Vehicle Issue
                  </button>
                  <button type="button" className="dd-btn" onClick={() => handleQuickAction('HOSPITAL')}>
                    <Building2 size={14} /> Contact Hospital
                  </button>
                  {isActiveMission && mission && (
                    <button
                      type="button"
                      className="dd-btn"
                      onClick={() => {
                        setState((prev) => ({
                          ...prev,
                          mission: prev.mission ? { ...prev.mission, paused: !prev.mission.paused } : null,
                        }));
                        notify(mission.paused ? 'Mission resumed.' : 'Mission paused.');
                      }}
                    >
                      {mission.paused ? <><Play size={14} /> Resume Mission</> : <><Pause size={14} /> Pause Mission</>}
                    </button>
                  )}
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN: PATIENT INFO + COORDINATION + MINI MAP */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* PATIENT INFORMATION PANEL */}
              <section className="dd-glass dd-card">
                <div className="dd-card-head">
                  <h2><HeartPulse size={18} style={{ color: '#34d399' }} /> Patient Information</h2>
                  <span className="dd-pill">TRIAGE DATA</span>
                </div>
                <div className="dd-info-grid">
                  <div className="dd-field"><small>Patient Age</small><strong>{mission?.patient.age ?? 'Not available'}</strong></div>
                  <div className="dd-field"><small>Gender</small><strong>{mission?.patient.gender || 'Not available'}</strong></div>
                  <div className="dd-field"><small>Emergency Condition</small><strong>{mission?.patient.condition || 'Not available'}</strong></div>
                  <div className="dd-field"><small>Notes</small><strong>{mission?.patient.notes || 'Not available'}</strong></div>
                  <div className="dd-field"><small>Heart Rate</small><strong>{mission?.patient.vitals?.heartRate || 'Not available'}</strong></div>
                  <div className="dd-field"><small>SpO₂</small><strong>{mission?.patient.vitals?.spo2 || 'Not available'}</strong></div>
                  <div className="dd-field"><small>Blood Pressure</small><strong>{mission?.patient.vitals?.bp || 'Not available'}</strong></div>
                  <div className="dd-field"><small>Temperature</small><strong>{mission?.patient.vitals?.temperature || 'Not available'}</strong></div>
                </div>
              </section>

              {/* EMERGENCY COMMUNICATION PANEL */}
              <section className="dd-glass dd-card">
                <div className="dd-card-head">
                  <h2><ShieldCheck size={18} style={{ color: '#34d399' }} /> Emergency Communication</h2>
                  <span className="dd-pill">SIMULATED STATUS</span>
                </div>
                <div className="dd-info-grid">
                  <div className="dd-field"><small>Police Alert Status</small><strong>{coordPolice}</strong></div>
                  <div className="dd-field"><small>Traffic Signal Coordination</small><strong>{coordSignals}</strong></div>
                  <div className="dd-field"><small>Hospital Notification</small><strong>{coordHospital}</strong></div>
                  <div className="dd-field"><small>Emergency Route Clearance</small><strong>{isActiveMission ? 'Simulated Corridor' : 'Pending'}</strong></div>
                  <div className="dd-field" style={{ gridColumn: '1 / -1' }}>
                    <small>Network Connectivity</small>
                    <strong>{isOnline ? 'Connected (Django API Online)' : demoMode ? 'Simulated (Demo Mode Active)' : 'Disconnected'}</strong>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}

        {/* TAB 2: ROUTE AND NAVIGATION PANEL */}
        {tab === 'route' && (
          <section className="dd-glass dd-card">
            <div className="dd-card-head">
              <h2><Route size={18} style={{ color: '#34d399' }} /> Route &amp; Navigation (Simulated Map / DEMO GPS)</h2>
              <div className="dd-btn-row">
                <button type="button" className="dd-btn primary" disabled={!mission || mission.status !== 'ACCEPTED'} onClick={() => transitionMission('NAVIGATING TO PATIENT')}>
                  <Navigation size={14} /> Start Navigation
                </button>
                <button type="button" className="dd-btn" onClick={() => {
                  setState((prev) => ({ ...prev, selectedRouteIndex: prev.selectedRouteIndex === 0 ? 1 : 0 }));
                  notify('Simulated route recalculated.');
                }}>
                  <RefreshCw size={14} /> Recalculate Route
                </button>
                <button type="button" className="dd-btn" onClick={() => notify(mission ? `Route Overview: ${mission.pickupName} → ${mission.hospitalName}` : 'No active route')}>
                  <MapPin size={14} /> Route Overview
                </button>
              </div>
            </div>

            <div style={{ height: 380, borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(52,211,153,0.22)' }}>
              <MapView
                ambulancePos={{ lat: ambulanceCoords.lat, lng: ambulanceCoords.lng, vehicleNumber: 'KA-01-EQ-9110 (DEMO)' }}
                originPos={mission ? { lat: mission.pickupLat, lng: mission.pickupLng, label: mission.pickupName } : undefined}
                hospitalPos={mission ? { lat: mission.hospitalLat, lng: mission.hospitalLng, name: mission.hospitalName } : undefined}
                polylinePoints={routePoints}
                height="100%"
              />
            </div>

            <div className="dd-info-grid">
              {routeAlternatives.map((alt, idx) => (
                <button
                  key={alt.label}
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, selectedRouteIndex: idx }))}
                  className="dd-field"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderColor: state.selectedRouteIndex === idx ? '#34d399' : undefined,
                    background: state.selectedRouteIndex === idx ? 'rgba(16, 185, 129, 0.16)' : undefined,
                  }}
                >
                  <small>{alt.label}</small>
                  <strong>{alt.distanceKm} km · {alt.etaMin} min (DEMO) · {alt.traffic}</strong>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* TAB 3: MISSION HISTORY */}
        {tab === 'history' && (
          <section className="dd-glass dd-card">
            <div className="dd-card-head">
              <h2><History size={18} style={{ color: '#34d399' }} /> Mission History (DEMO)</h2>
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              {state.history.map((item) => (
                <div key={item.id} className="dd-field" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div>
                    <strong>{item.id} — {item.emergencyType}</strong>
                    <small>{item.dateTime} · {item.pickup} → {item.hospital} · {item.duration} · {item.status}</small>
                  </div>
                  <button type="button" className="dd-btn" onClick={() => setSelectedHistory(item)}>View Details</button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 4: NOTIFICATIONS CENTER */}
        {tab === 'notifications' && (
          <section className="dd-glass dd-card">
            <div className="dd-card-head">
              <h2><Bell size={18} style={{ color: '#34d399' }} /> Notifications Center</h2>
              <button
                type="button"
                className="dd-btn"
                onClick={() => setState((prev) => ({ ...prev, notifications: prev.notifications.map((n) => ({ ...n, read: true })) }))}
              >
                Mark All Read
              </button>
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              {state.notifications.map((n) => (
                <div
                  key={n.id}
                  className="dd-field"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    borderColor: n.read ? undefined : 'rgba(52, 211, 153, 0.45)',
                  }}
                >
                  <div>
                    <strong>[{n.category}] {n.title}</strong>
                    <small>{n.message} · {n.time}</small>
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      className="dd-btn primary"
                      onClick={() => setState((prev) => ({
                        ...prev,
                        notifications: prev.notifications.map((x) => (x.id === n.id ? { ...x, read: true } : x)),
                      }))}
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 5: DRIVER PROFILE & DUTY CONTROLS */}
        {tab === 'profile' && (
          <section className="dd-glass dd-card">
            <div className="dd-card-head">
              <h2><ShieldCheck size={18} style={{ color: '#34d399' }} /> Driver Profile &amp; Duty Controls</h2>
              <span className="dd-pill">{isDemoSession ? 'DEMO AUTH SESSION' : 'JWT AUTH SESSION'}</span>
            </div>
            <div className="dd-info-grid">
              <div className="dd-field"><small>Driver Username</small><strong>{driverName}</strong></div>
              <div className="dd-field"><small>Badge ID</small><strong>{driverBadge}</strong></div>
              <div className="dd-field"><small>Assigned Ambulance</small><strong>KA-01-EQ-9110 (ALS)</strong></div>
              <div className="dd-field"><small>Duty Hours</small><strong><Clock size={12} style={{ verticalAlign: 'middle' }} /> {dutyHoursDisplay}</strong></div>
              <div className="dd-field"><small>Current Duty Status</small><strong>{state.dutyStatus}</strong></div>
              <div className="dd-field"><small>Account Role</small><strong>{user?.role || 'AMBULANCE_DRIVER'}</strong></div>
            </div>
            <div className="dd-btn-row">
              <button type="button" className="dd-btn primary" onClick={() => handleDutyChange('ON DUTY')}>Start Duty</button>
              <button type="button" className="dd-btn danger" onClick={() => handleDutyChange('OFF DUTY')}>End Duty</button>
              <button type="button" className="dd-btn" onClick={() => handleDutyChange('AVAILABLE')}>Go Available</button>
              <button type="button" className="dd-btn" onClick={() => handleDutyChange('UNAVAILABLE')}>Go Unavailable</button>
            </div>
          </section>
        )}
      </main>

      {/* CONFIRMATION DIALOG */}
      {confirmModal && (
        <div className="dd-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirmModal(null); }}>
          <div className="dd-glass dd-modal" role="dialog" aria-modal="true">
            <h3 style={{ margin: 0, font: '700 17px/1.3 Manrope, sans-serif' }}>{confirmModal.title}</h3>
            <p style={{ margin: 0, fontSize: 13, color: '#cbd5e1', lineHeight: 1.5 }}>{confirmModal.message}</p>
            <div className="dd-btn-row" style={{ justifyContent: 'flex-end', marginTop: 6 }}>
              <button type="button" className="dd-btn" onClick={() => setConfirmModal(null)}>Cancel</button>
              <button type="button" className={`dd-btn ${confirmModal.danger ? 'danger' : 'primary'}`} onClick={confirmModal.onConfirm}>
                {confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HISTORY DETAIL DIALOG */}
      {selectedHistory && (
        <div className="dd-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedHistory(null); }}>
          <div className="dd-glass dd-modal" role="dialog" aria-modal="true">
            <h3 style={{ margin: 0, font: '700 17px/1.3 Manrope, sans-serif' }}>{selectedHistory.id} — Mission Details</h3>
            <div className="dd-info-grid">
              <div className="dd-field"><small>Type</small><strong>{selectedHistory.emergencyType}</strong></div>
              <div className="dd-field"><small>Status</small><strong>{selectedHistory.status}</strong></div>
              <div className="dd-field"><small>Pickup</small><strong>{selectedHistory.pickup}</strong></div>
              <div className="dd-field"><small>Hospital</small><strong>{selectedHistory.hospital}</strong></div>
              <div className="dd-field"><small>Duration / Distance</small><strong>{selectedHistory.duration} · {selectedHistory.distanceKm} km</strong></div>
              <div className="dd-field"><small>Date / Time</small><strong>{selectedHistory.dateTime}</strong></div>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: '#9fb8b0' }}>{selectedHistory.notes}</p>
            <div className="dd-btn-row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="dd-btn primary" onClick={() => setSelectedHistory(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="ep-toast" role="status" style={{ bottom: 20 }}>
          {toast}
        </div>
      )}
    </div>
  );
};
