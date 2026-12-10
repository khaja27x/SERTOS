import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  BedDouble,
  Building2,
  CarFront,
  Check,
  Clock3,
  Crosshair,
  Hospital,
  MapPin,
  Menu,
  Pause,
  Phone,
  Play,
  RotateCcw,
  Route,
  ShieldCheck,
  Siren,
  Square,
  UserRound,
  Volume2,
  Zap,
} from 'lucide-react';
import { api, ApiError } from '../api';
import { useAuth } from '../context/AuthContext';
import { useBackend } from '../context/BackendContext';
import { computeGoogleRoute, decodeGooglePolyline } from '../services/googleMaps';
import type { RouteSummary, VoiceConfirmEmergencyResponse } from '../types';
import {
  BENGALURU_LOCATIONS,
  buildCorridorSignals,
  buildSimulatedRoutePoints,
  estimateEtaMinutes,
  haversineDistanceKm,
  rankHospitals,
  type DemoEmergencyState,
} from '../demo/demoEngine';
import { MapView } from './MapView';
import './EmergencyProcessingDashboard.css';

type Props = {
  onEnd: () => void;
  onHome: () => void;
  onResetDemo?: () => void;
  emergency?: VoiceConfirmEmergencyResponse | null;
  initialLocation?: { latitude: number; longitude: number; accuracy?: number } | null;
  demoState?: DemoEmergencyState | null;
  onDemoStateChange?: (next: DemoEmergencyState) => void;
};

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function EmergencyProcessingDashboard({
  onEnd,
  onHome,
  onResetDemo,
  emergency,
  initialLocation,
  demoState,
  onDemoStateChange,
}: Props) {
  const { user, isAuthenticated, isDemoSession } = useAuth();
  const { demoMode, isOnline } = useBackend();
  const isDemo = Boolean(demoState && !emergency);

  const [hospitalsTab, setHospitalsTab] = useState(false);
  const [notice, setNotice] = useState('');
  const [routeData, setRouteData] = useState<RouteSummary | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState('');
  const [googleRouteLoading, setGoogleRouteLoading] = useState(false);
  const [googleRouteError, setGoogleRouteError] = useState('');
  const [ending, setEnding] = useState(false);

  // Backend-mode live GPS state
  const [currentLocation, setCurrentLocation] = useState<{ latitude: number; longitude: number; accuracy?: number } | null>(
    initialLocation ?? null
  );
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'tracking' | 'error' | 'stopped'>('idle');
  const [gpsError, setGpsError] = useState('');

  const watchIdRef = useRef<number | null>(null);
  const locationInFlightRef = useRef(false);
  const lastSentRef = useRef<{ latitude: number; longitude: number; sentAt: number } | null>(
    initialLocation ? { latitude: initialLocation.latitude, longitude: initialLocation.longitude, sentAt: Date.now() } : null
  );
  const lastRouteCheckRef = useRef<{ latitude: number; longitude: number; checkedAt: number } | null>(
    initialLocation ? { latitude: initialLocation.latitude, longitude: initialLocation.longitude, checkedAt: Date.now() } : null
  );

  // Keep latest demoState in ref for interval updates without stale closures
  const demoRef = useRef<DemoEmergencyState | null>(demoState ?? null);
  demoRef.current = demoState ?? null;

  const announce = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3200);
  }, []);

  const stopGpsWatch = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsStatus((prev) => (prev === 'tracking' ? 'stopped' : prev));
  }, []);

  // =========================================================================
  // DEMO SIMULATION TIMERS (Movement, Signals, Police & Hospital Progression)
  // =========================================================================
  useEffect(() => {
    if (!isDemo || !onDemoStateChange) return;

    // 1. Realistic staged progression for Police Alert, Traffic Signals, and Hospital Notification
    const t1 = window.setTimeout(() => {
      const cur = demoRef.current;
      if (!cur || cur.status !== 'ACTIVE') return;
      const nowIso = new Date().toISOString();
      const updatedSignals = cur.signals.map((s) => ({
        ...s,
        currentLight: 'GREEN' as const,
        emergencyStatus: 'PREEMPTED GREEN (SIMULATED)',
        countdownSeconds: 45,
      }));
      onDemoStateChange({
        ...cur,
        policeAlert: cur.policeAlert.status === 'CREATED' ? { ...cur.policeAlert, status: 'SENT (SIMULATED)' } : cur.policeAlert,
        hospitalNotification:
          cur.hospitalNotification.status === 'PREPARING'
            ? { ...cur.hospitalNotification, status: 'SENT (SIMULATED)' }
            : cur.hospitalNotification,
        signals: updatedSignals,
        timeline: [
          ...cur.timeline,
          {
            id: `ev-sig-${Date.now()}`,
            title: 'Traffic Signals Preempted (Simulated)',
            detail: `${updatedSignals.length} corridor signals turned GREEN`,
            timestamp: nowIso,
            state: 'done',
          },
          {
            id: `ev-pol-${Date.now() + 1}`,
            title: 'Police Alert Sent (Simulated)',
            detail: cur.policeAlert.corridor,
            timestamp: nowIso,
            state: 'done',
          },
        ],
      });
    }, 1500);

    const t2 = window.setTimeout(() => {
      const cur = demoRef.current;
      if (!cur || cur.status !== 'ACTIVE') return;
      const nowIso = new Date().toISOString();
      onDemoStateChange({
        ...cur,
        policeAlert:
          cur.policeAlert.status !== 'ACKNOWLEDGED (SIMULATED)'
            ? { ...cur.policeAlert, status: 'ACKNOWLEDGED (SIMULATED)', acknowledgedAt: nowIso }
            : cur.policeAlert,
        hospitalNotification:
          cur.hospitalNotification.status !== 'RECEIVED (SIMULATED)'
            ? { ...cur.hospitalNotification, status: 'RECEIVED (SIMULATED)', acknowledgedAt: nowIso }
            : cur.hospitalNotification,
      });
    }, 4000);

    // 2. Periodic Simulated GPS Movement + Signal Countdown along Demo Route
    const moveInterval = window.setInterval(() => {
      const cur = demoRef.current;
      if (!cur || cur.status !== 'ACTIVE' || !cur.isTracking) return;

      const pts = cur.route.points;
      if (!pts || pts.length < 2) return;

      const speedFactor = (cur.demoSpeedKmh / 42) * 0.045;
      const nextProgress = Math.min(1, Number((cur.route.progress + speedFactor).toFixed(3)));
      const idx = Math.min(pts.length - 1, Math.floor(nextProgress * (pts.length - 1)));
      const [lat, lng] = pts[idx];
      const nowIso = new Date().toISOString();

      const remainingKm = Number(
        Math.max(0, cur.route.totalDistanceKm * (1 - nextProgress)).toFixed(2)
      );
      const baseEta = cur.route.initialEtaMinutes || estimateEtaMinutes(cur.route.totalDistanceKm, cur.demoSpeedKmh);
      const etaMinutes = nextProgress >= 1 ? 0 : Math.max(1, Math.round(baseEta * (1 - nextProgress)));

      const newGps = {
        latitude: lat,
        longitude: lng,
        accuracy: cur.currentLocation.accuracy || 10.5,
        timestamp: nowIso,
      };

      const updatedSignals = cur.signals.map((s) => ({
        ...s,
        countdownSeconds: s.countdownSeconds > 1 ? s.countdownSeconds - 2 : 45,
      }));

      const assignedHosp = cur.hospitals.find((h) => h.id === cur.assignedHospitalId) || cur.hospitals[0];
      const arrivedNow = nextProgress >= 1 && cur.route.progress < 1;
      const nextTimeline = arrivedNow
        ? [
            ...cur.timeline,
            {
              id: `ev-arrived-${Date.now()}`,
              title: 'Arrived at Assigned Hospital (Demo)',
              detail: `${assignedHosp.name}`,
              timestamp: nowIso,
              state: 'done' as const,
            },
          ]
        : cur.timeline;

      onDemoStateChange({
        ...cur,
        currentLocation: newGps,
        isTracking: nextProgress < 1,
        locationHistory: [...cur.locationHistory.slice(-24), newGps],
        route: {
          ...cur.route,
          progress: nextProgress,
          remainingDistanceKm: remainingKm,
          etaMinutes,
        },
        signals: updatedSignals,
        timeline: nextTimeline,
      });
    }, 2000);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearInterval(moveInterval);
    };
  }, [isDemo, onDemoStateChange]);

  // =========================================================================
  // GOOGLE ROUTES API RECALCULATION (Demo Mode + Hospital Selection)
  // =========================================================================
  const recalculateGoogleRoute = useCallback(
    async (originLat: number, originLng: number, destLat: number, destLng: number, hospitalName: string) => {
      if (!onDemoStateChange) return;
      setGoogleRouteLoading(true);
      setGoogleRouteError('');
      try {
        const gRoute = await computeGoogleRoute(originLat, originLng, destLat, destLng);
        const cur = demoRef.current;
        if (!cur) return;
        const pts = gRoute.points.length > 1
          ? gRoute.points
          : buildSimulatedRoutePoints(originLat, originLng, destLat, destLng);

        onDemoStateChange({
          ...cur,
          route: {
            points: pts,
            totalDistanceKm: gRoute.distanceKm,
            remainingDistanceKm: gRoute.distanceKm,
            etaMinutes: gRoute.durationMinutes,
            initialEtaMinutes: gRoute.durationMinutes,
            progress: 0,
            routeSource: 'GOOGLE_ROUTES',
          },
          signals: buildCorridorSignals(pts).map((s) => ({
            ...s,
            currentLight: cur.status === 'ACTIVE' ? 'GREEN' : s.currentLight,
            emergencyStatus: cur.status === 'ACTIVE' ? 'PREEMPTED GREEN (SIMULATED)' : s.emergencyStatus,
          })),
          timeline: [
            ...cur.timeline,
            {
              id: `ev-groute-${Date.now()}`,
              title: 'Google Route Calculated',
              detail: `${hospitalName} · ${gRoute.distanceKm} km · ${gRoute.durationMinutes} min`,
              timestamp: new Date().toISOString(),
              state: 'done',
            },
          ],
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Google Routes API unavailable.';
        setGoogleRouteError(msg);
      } finally {
        setGoogleRouteLoading(false);
      }
    },
    [onDemoStateChange]
  );

  // Trigger initial Google Route calculation once when demo opens
  useEffect(() => {
    if (!demoState || demoState.route.routeSource === 'GOOGLE_ROUTES') return;
    const assigned = demoState.hospitals.find((h) => h.id === demoState.assignedHospitalId) || demoState.hospitals[0];
    if (!assigned) return;
    recalculateGoogleRoute(
      demoState.currentLocation.latitude,
      demoState.currentLocation.longitude,
      assigned.latitude,
      assigned.longitude,
      assigned.name
    );
  }, [demoState?.incidentId]);

  // =========================================================================
  // BACKEND MODE: ROUTE FETCH & LIVE WATCHPOSITION
  // =========================================================================
  const fetchRoute = useCallback(async (force = false) => {
    if (!emergency?.incident_id) return;
    setRouteLoading(true);
    setRouteError('');
    try {
      const route = await api.getEmergencyRoute(emergency.incident_id, force);
      setRouteData(route);
    } catch (err: unknown) {
      const msg = err instanceof ApiError
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Unable to fetch route from backend.';
      setRouteError(msg);
      if (force) announce(msg);
    } finally {
      setRouteLoading(false);
    }
  }, [emergency?.incident_id, announce]);

  useEffect(() => {
    if (emergency?.incident_id) {
      fetchRoute(false);
    }
  }, [emergency?.incident_id, fetchRoute]);

  useEffect(() => {
    const incidentId = emergency?.incident_id;
    const isActiveStatus = emergency?.status !== 'CLOSED' && emergency?.status !== 'CANCELLED';
    if (!incidentId || !isActiveStatus) {
      stopGpsWatch();
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('error');
      setGpsError('Geolocation is not supported by this browser.');
      return;
    }
    if (watchIdRef.current !== null) return;

    setGpsStatus('tracking');
    setGpsError('');

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const latitude = Number(pos.coords.latitude.toFixed(6));
        const longitude = Number(pos.coords.longitude.toFixed(6));
        const accuracy = typeof pos.coords.accuracy === 'number' ? Number(pos.coords.accuracy.toFixed(2)) : undefined;

        setCurrentLocation({ latitude, longitude, accuracy });
        setGpsStatus('tracking');
        setGpsError('');

        if (locationInFlightRef.current) return;
        const now = Date.now();
        const last = lastSentRef.current;
        const elapsedMs = last ? now - last.sentAt : Infinity;
        const movedMeters = last ? haversineMeters(last.latitude, last.longitude, latitude, longitude) : Infinity;

        if (!((!last || (elapsedMs >= 10000 && movedMeters >= 20) || elapsedMs >= 30000))) return;

        locationInFlightRef.current = true;
        try {
          await api.submitEmergencyLocation(incidentId, latitude, longitude, accuracy);
          lastSentRef.current = { latitude, longitude, sentAt: Date.now() };

          const lastRoute = lastRouteCheckRef.current;
          const routeElapsed = lastRoute ? Date.now() - lastRoute.checkedAt : Infinity;
          const routeMoved = lastRoute ? haversineMeters(lastRoute.latitude, lastRoute.longitude, latitude, longitude) : Infinity;
          if (routeMoved >= 250 || routeElapsed >= 60000) {
            lastRouteCheckRef.current = { latitude, longitude, checkedAt: Date.now() };
            fetchRoute(false);
          }
        } catch (err: unknown) {
          setGpsError(err instanceof ApiError ? err.message : 'Failed to send GPS location update.');
        } finally {
          locationInFlightRef.current = false;
        }
      },
      (geoErr) => {
        setGpsStatus('error');
        setGpsError(geoErr.code === 1 ? 'GPS permission denied.' : geoErr.message || 'GPS tracking error.');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );

    return () => {
      stopGpsWatch();
    };
  }, [emergency?.incident_id, emergency?.status, fetchRoute, stopGpsWatch]);

  // =========================================================================
  // DEMO ACTIONS (Location change, Hospital reassignment, Ack, End, Reset)
  // =========================================================================
  const handleDemoLocationChange = (locationId: string) => {
    if (!demoState || !onDemoStateChange) return;
    const loc = BENGALURU_LOCATIONS.find((l) => l.id === locationId) || BENGALURU_LOCATIONS[0];
    const ranked = rankHospitals(loc.latitude, loc.longitude, demoState.demoSpeedKmh);
    const assigned = ranked.find((h) => h.is_available) || ranked[0];
    const points = buildSimulatedRoutePoints(loc.latitude, loc.longitude, assigned.latitude, assigned.longitude);
    const totalKm = assigned.distance_km ?? haversineDistanceKm(loc.latitude, loc.longitude, assigned.latitude, assigned.longitude);
    const etaMin = estimateEtaMinutes(totalKm, demoState.demoSpeedKmh);
    const nowIso = new Date().toISOString();
    const gpsPt = { latitude: loc.latitude, longitude: loc.longitude, accuracy: 12, timestamp: nowIso };

    onDemoStateChange({
      ...demoState,
      locationId: loc.id,
      locationName: `${loc.name}, Bengaluru`,
      gpsMode: 'DEMO GPS',
      incidentLocation: { latitude: loc.latitude, longitude: loc.longitude },
      currentLocation: gpsPt,
      isTracking: true,
      locationHistory: [...demoState.locationHistory, gpsPt],
      hospitals: ranked,
      assignedHospitalId: assigned.id,
      route: {
        points,
        totalDistanceKm: totalKm,
        remainingDistanceKm: totalKm,
        etaMinutes: etaMin,
        initialEtaMinutes: etaMin,
        progress: 0,
        routeSource: 'SIMULATED',
      },
      signals: buildCorridorSignals(points).map((s) => ({
        ...s,
        currentLight: 'GREEN',
        emergencyStatus: 'PREEMPTED GREEN (SIMULATED)',
      })),
      policeAlert: {
        ...demoState.policeAlert,
        corridor: `${loc.corridorHint} → ${assigned.name}`,
      },
      timeline: [
        ...demoState.timeline,
        {
          id: `ev-loc-${Date.now()}`,
          title: `Location Changed to ${loc.name}`,
          detail: `Re-assigned nearest hospital: ${assigned.name} (${totalKm} km)`,
          timestamp: nowIso,
          state: 'done',
        },
      ],
    });
    announce(`Demo GPS moved to ${loc.name}. Assigned nearest hospital: ${assigned.name}.`);
    recalculateGoogleRoute(loc.latitude, loc.longitude, assigned.latitude, assigned.longitude, assigned.name);
  };

  const handleManualHospitalSelect = (hospitalId: string) => {
    if (!demoState || !onDemoStateChange) return;
    const chosen = demoState.hospitals.find((h) => h.id === hospitalId);
    if (!chosen) return;
    if (!chosen.is_available) {
      announce(`${chosen.name} is currently marked Full (Simulated).`);
      return;
    }

    const curLat = demoState.currentLocation.latitude;
    const curLng = demoState.currentLocation.longitude;
    const points = buildSimulatedRoutePoints(curLat, curLng, chosen.latitude, chosen.longitude);
    const totalKm = haversineDistanceKm(curLat, curLng, chosen.latitude, chosen.longitude);
    const etaMin = estimateEtaMinutes(totalKm, demoState.demoSpeedKmh);
    const nowIso = new Date().toISOString();

    onDemoStateChange({
      ...demoState,
      assignedHospitalId: chosen.id,
      route: {
        points,
        totalDistanceKm: totalKm,
        remainingDistanceKm: totalKm,
        etaMinutes: etaMin,
        initialEtaMinutes: etaMin,
        progress: 0,
        routeSource: 'SIMULATED',
      },
      signals: buildCorridorSignals(points).map((s) => ({
        ...s,
        currentLight: 'GREEN',
        emergencyStatus: 'PREEMPTED GREEN (SIMULATED)',
      })),
      timeline: [
        ...demoState.timeline,
        {
          id: `ev-hosp-${Date.now()}`,
          title: 'Hospital Manually Reassigned',
          detail: `${chosen.name} (${totalKm} km · ${etaMin} min)`,
          timestamp: nowIso,
          state: 'active',
        },
      ],
    });
    announce(`Hospital reassigned to ${chosen.name}. Calculating Google route…`);
    recalculateGoogleRoute(curLat, curLng, chosen.latitude, chosen.longitude, chosen.name);
  };

  const handleToggleDemoTracking = () => {
    if (!demoState || !onDemoStateChange) return;
    const nextTracking = !demoState.isTracking;
    onDemoStateChange({ ...demoState, isTracking: nextTracking });
    announce(nextTracking ? 'Demo GPS movement resumed.' : 'Demo GPS movement paused.');
  };

  const handleDemoSpeedChange = (speedKmh: number) => {
    if (!demoState || !onDemoStateChange) return;
    const etaMinutes = estimateEtaMinutes(demoState.route.remainingDistanceKm, speedKmh);
    onDemoStateChange({
      ...demoState,
      demoSpeedKmh: speedKmh,
      route: { ...demoState.route, etaMinutes },
    });
  };

  const handleAckPolice = () => {
    if (!demoState || !onDemoStateChange) return;
    const nowIso = new Date().toISOString();
    onDemoStateChange({
      ...demoState,
      policeAlert: { ...demoState.policeAlert, status: 'ACKNOWLEDGED (SIMULATED)', acknowledgedAt: nowIso },
      timeline: [
        ...demoState.timeline,
        {
          id: `ev-polack-${Date.now()}`,
          title: 'Police Alert Acknowledged (Simulated)',
          detail: demoState.policeAlert.corridor,
          timestamp: nowIso,
          state: 'done',
        },
      ],
    });
    announce('Police alert acknowledged (simulated).');
  };

  const handleAckHospital = () => {
    if (!demoState || !onDemoStateChange) return;
    const nowIso = new Date().toISOString();
    onDemoStateChange({
      ...demoState,
      hospitalNotification: {
        ...demoState.hospitalNotification,
        status: 'RECEIVED (SIMULATED)',
        acknowledgedAt: nowIso,
      },
      timeline: [
        ...demoState.timeline,
        {
          id: `ev-hosp-ack-${Date.now()}`,
          title: 'Hospital Notification Received (Simulated)',
          detail: `${assignedDemoHospital?.name || 'Hospital'} ER standing by`,
          timestamp: nowIso,
          state: 'done',
        },
      ],
    });
    announce('Hospital notification acknowledged (simulated).');
  };

  const handleReturnHome = () => {
    stopGpsWatch();
    onHome();
  };

  const handleEndEmergency = async () => {
    if (ending) return;
    stopGpsWatch();

    if (demoState && onDemoStateChange) {
      const nowIso = new Date().toISOString();
      onDemoStateChange({
        ...demoState,
        status: 'CLOSED',
        closedAt: nowIso,
        isTracking: false,
        signals: demoState.signals.map((s, i) => ({
          ...s,
          currentLight: i % 2 === 0 ? 'RED' : 'GREEN',
          emergencyStatus: 'Returned to Normal Cycle',
          countdownSeconds: 25,
        })),
        timeline: [
          ...demoState.timeline,
          {
            id: `ev-end-${Date.now()}`,
            title: 'Emergency Closed & Signals Reverted',
            detail: `${demoState.incidentNumber} closed; corridor returned to normal`,
            timestamp: nowIso,
            state: 'done',
          },
        ],
      });
      announce(`Emergency ${demoState.incidentNumber} ended. Traffic signals returned to normal.`);
      return;
    }

    if (!emergency?.incident_id) {
      onEnd();
      return;
    }

    setEnding(true);
    try {
      await api.updateEmergencyStatus(emergency.incident_id, 'CLOSED');
      onEnd();
    } catch (err: unknown) {
      announce(err instanceof ApiError ? err.message : 'Could not close emergency on backend.');
      setEnding(false);
    }
  };

  const speakSummary = () => {
    const text = demoState
      ? `Incident ${demoState.incidentNumber}. Status ${demoState.status}. Heading to ${assignedDemoHospital?.name}. Remaining distance ${demoState.route.remainingDistanceKm} kilometers, estimated arrival ${demoState.route.etaMinutes} minutes.`
      : emergency
        ? `Incident ${emergency.incident_number}. Heading to ${emergency.hospital.name}.`
        : 'SERTOS dashboard active.';
    announce(text);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
      } catch {
        // Ignore TTS error
      }
    }
  };

  // =========================================================================
  // DERIVED DISPLAY VALUES (Unified Demo Mode vs Backend Mode)
  // =========================================================================
  const assignedDemoHospital = demoState
    ? demoState.hospitals.find((h) => h.id === demoState.assignedHospitalId) || demoState.hospitals[0]
    : null;

  const activeIncidentNum = demoState ? demoState.incidentNumber : emergency?.incident_number || 'Pending';
  const activeStatusDisplay = demoState ? demoState.status : emergency?.status_display || 'Waiting';
  const activeSeverityDisplay = demoState ? demoState.severity : emergency?.severity_display || 'Standard';
  const activeVehicle = demoState ? demoState.ambulance.vehicleNumber : emergency?.ambulance?.vehicle_number || 'Not assigned';
  const activeHospitalName = demoState ? (assignedDemoHospital?.name || 'Not assigned') : emergency?.hospital?.name || 'Not assigned';
  const activeHospitalAddress = demoState ? (assignedDemoHospital?.address || '') : emergency?.hospital?.address || 'Not available';
  const activeHospitalContact = demoState ? (assignedDemoHospital?.contact_number || '') : emergency?.hospital?.contact_number || 'Not available';
  const activeHospitalCode = demoState ? (assignedDemoHospital?.hospital_code || 'DEMO') : emergency?.hospital?.hospital_code || 'Not available';

  const activeDistance = demoState
    ? `${demoState.route.remainingDistanceKm} km${demoState.route.routeSource === 'GOOGLE_ROUTES' ? '' : ' (SIM)'}`
    : routeData
      ? `${routeData.distance_km} km`
      : routeLoading
        ? 'Loading...'
        : 'Not available';

  const activeEta = demoState
    ? (demoState.route.etaMinutes === 0 ? 'Arrived (DEMO)' : `${demoState.route.etaMinutes} min${demoState.route.routeSource === 'GOOGLE_ROUTES' ? ' (Google)' : ' (DEMO)'}`)
    : routeData
      ? routeData.duration_formatted
      : routeLoading
        ? 'Loading...'
        : 'Not available';

  const activeRouteType = demoState
    ? (googleRouteLoading
        ? 'Calculating Google Route…'
        : `${demoState.route.routeSource === 'GOOGLE_ROUTES' ? 'GOOGLE ROUTE' : 'SIMULATED ROUTE'} · ${Math.round(demoState.route.progress * 100)}%`)
    : routeData
      ? (routeData.is_stale ? 'Cached Route' : 'Road Route')
      : routeLoading
        ? 'Loading...'
        : 'Route pending';

  // Map Markers & Polyline
  const backendPolyline = useMemo(() => {
    if (!routeData?.polyline) return undefined;
    try {
      const decoded = decodeGooglePolyline(routeData.polyline);
      return decoded.length > 1 ? decoded : undefined;
    } catch {
      return undefined;
    }
  }, [routeData?.polyline]);

  const mapPolyline = demoState ? demoState.route.points : backendPolyline;
  const mapAmbulancePos = useMemo(
    () =>
      demoState
        ? { lat: demoState.currentLocation.latitude, lng: demoState.currentLocation.longitude, vehicleNumber: activeVehicle }
        : currentLocation
          ? { lat: currentLocation.latitude, lng: currentLocation.longitude, vehicleNumber: activeVehicle }
          : routeData?.origin
            ? { lat: routeData.origin.latitude, lng: routeData.origin.longitude, vehicleNumber: activeVehicle }
            : undefined,
    [
      demoState?.currentLocation.latitude,
      demoState?.currentLocation.longitude,
      activeVehicle,
      currentLocation?.latitude,
      currentLocation?.longitude,
      routeData?.origin?.latitude,
      routeData?.origin?.longitude,
    ]
  );

  const mapHospitalPos = useMemo(
    () =>
      demoState && assignedDemoHospital
        ? { lat: assignedDemoHospital.latitude, lng: assignedDemoHospital.longitude, name: assignedDemoHospital.name }
        : routeData?.destination
          ? { lat: routeData.destination.latitude, lng: routeData.destination.longitude, name: routeData.destination.hospital_name || activeHospitalName }
          : undefined,
    [
      assignedDemoHospital?.id,
      assignedDemoHospital?.latitude,
      assignedDemoHospital?.longitude,
      assignedDemoHospital?.name,
      routeData?.destination?.latitude,
      routeData?.destination?.longitude,
      routeData?.destination?.hospital_name,
      activeHospitalName,
    ]
  );

  const mapOriginPos = useMemo(
    () =>
      demoState
        ? { lat: demoState.incidentLocation.latitude, lng: demoState.incidentLocation.longitude, label: demoState.locationName }
        : undefined,
    [demoState?.incidentLocation.latitude, demoState?.incidentLocation.longitude, demoState?.locationName]
  );

  const mapSignals = useMemo(
    () =>
      demoState
        ? demoState.signals.map((s) => ({ id: s.id, lat: s.latitude, lng: s.longitude, name: s.name, light: s.currentLight }))
        : undefined,
    [demoState?.signals]
  );

  const mapHospitals = useMemo(
    () =>
      demoState
        ? demoState.hospitals.map((h) => ({
            id: h.id,
            name: h.name,
            lat: h.latitude,
            lng: h.longitude,
            available_beds: h.available_beds,
            is_available: h.is_available,
            isAssigned: h.id === demoState.assignedHospitalId,
          }))
        : undefined,
    [demoState?.hospitals, demoState?.assignedHospitalId]
  );

  const hasMap = Boolean(mapAmbulancePos || mapHospitalPos || (mapPolyline && mapPolyline.length > 1));

  const timelineItems = demoState
    ? demoState.timeline.slice(-6)
    : [
        {
          id: 'tl-1',
          title: 'Location Detected',
          detail: currentLocation
            ? `Lat: ${currentLocation.latitude.toFixed(4)}, Long: ${currentLocation.longitude.toFixed(4)}`
            : 'Waiting for GPS',
          timestamp: '',
          state: (currentLocation ? 'done' : 'pending') as 'done' | 'active' | 'pending',
        },
        {
          id: 'tl-2',
          title: 'Hospital Assignment',
          detail: emergency?.hospital?.name || 'Waiting for backend',
          timestamp: '',
          state: (emergency?.hospital ? 'done' : 'pending') as 'done' | 'active' | 'pending',
        },
        {
          id: 'tl-3',
          title: 'Incident Created',
          detail: emergency ? `${emergency.incident_number} · ${emergency.status_display}` : 'Waiting for backend',
          timestamp: '',
          state: (emergency ? 'active' : 'pending') as 'done' | 'active' | 'pending',
        },
        {
          id: 'tl-4',
          title: 'Route & ETA',
          detail: routeData ? `${routeData.distance_km} km · ${routeData.duration_formatted}` : routeError || 'Route pending',
          timestamp: '',
          state: (routeData ? 'done' : 'pending') as 'done' | 'active' | 'pending',
        },
      ];

  return (
    <main className="emergency-dashboard">
      <header className="ep-header">
        <button className="ep-menu" aria-label="Return to driver home" onClick={handleReturnHome}><Menu size={27} /></button>
        <a className="ep-brand" href="#driver-dashboard" onClick={(e) => { e.preventDefault(); handleReturnHome(); }}>
          <Activity size={50} strokeWidth={1.7} />
          <span><b>SERTOS</b><small>Smart Emergency Response &amp; Traffic Optimization System</small></span>
        </a>
        <div className="ep-header-status">
          <span className="ep-active-pill">
            <i /> {activeIncidentNum} · {activeStatusDisplay} {demoState ? '(DEMO)' : demoMode || !isOnline ? '(SIM)' : ''}
          </span>
          <span className="ep-header-divider" />
          <span className="ep-driver">
            <CarFront size={28} />
            <b>{activeVehicle}<small>{user ? `${user.username} · ${activeSeverityDisplay}` : activeSeverityDisplay}</small></b>
          </span>
          <button
            type="button"
            className="ep-profile"
            aria-label="Driver profile"
            title={user ? `${user.username} (${user.badge_or_employee_id || user.role})` : 'Driver profile'}
            onClick={() => announce(user ? `Signed in: ${user.username} (${isDemoSession ? 'Demo Session' : user.role})` : 'Not signed in')}
            style={{ cursor: 'pointer' }}
          >
            <UserRound size={25} />
          </button>
        </div>
      </header>

      <div className="ep-main">
        {/* LEFT SIDEBAR: EMERGENCY PROCESSING & LIVE EVENT TIMELINE */}
        <aside className="ep-timeline panel-glass">
          <div className="ep-processing-title">
            <span className="ep-processing-icon"><Zap size={20} fill="currentColor" /></span>
            <div className="ep-processing-text">
              <h1>Emergency Processing</h1>
              <p>{activeIncidentNum} · {demoState ? `${demoState.gpsMode} SIMULATION` : 'BACKEND LIVE'}</p>
            </div>
          </div>

          {demoState && (
            <div style={{ padding: '8px 10px', borderBottom: '1px solid rgba(52, 211, 153, 0.14)', fontSize: 11, color: '#cbd5e1', display: 'grid', gap: 4 }}>
              <div><strong style={{ color: '#f0fdf4' }}>Type:</strong> {demoState.emergencyType} ({demoState.severity})</div>
              <div><strong style={{ color: '#f0fdf4' }}>Patients:</strong> {demoState.patientCount}{demoState.patientAge ? ` (Age ${demoState.patientAge})` : ''} · {demoState.consciousness} · {demoState.breathingStatus}</div>
              <div><strong style={{ color: '#f0fdf4' }}>Injuries:</strong> {demoState.injuries.join(', ')}</div>
            </div>
          )}

          <ol>
            {timelineItems.map((item, index) => (
              <li key={item.id} className={`ep-step ${item.state} panel-glass`}>
                <span className="ep-step-node">{item.state === 'done' ? <Check size={18} /> : <Clock3 size={18} />}</span>
                <span className="ep-step-icon">
                  {index === 0 ? <MapPin size={22} /> : index === 1 ? <Building2 size={22} /> : index === 2 ? <Hospital size={22} /> : <Siren size={22} />}
                </span>
                <span className="ep-step-copy">
                  <b>{item.title}</b>
                  <small title={item.detail}>{item.detail}</small>
                </span>
                {index < timelineItems.length - 1 && <span className="ep-step-line" />}
              </li>
            ))}
          </ol>
        </aside>

        {/* MAIN WORKSPACE */}
        <section className="ep-workspace">
          <div className="ep-assigned-banner panel-glass">
            <div className="ep-assigned-copy">
              <h2>Hospital Assigned</h2>
              <p>
                {demoState
                  ? `${activeHospitalName} · ${demoState.locationName} · GPS: ${demoState.currentLocation.latitude.toFixed(4)}, ${demoState.currentLocation.longitude.toFixed(4)} (${demoState.gpsMode})`
                  : emergency
                    ? `${emergency.message} · Patient: ${emergency.patient?.name || 'Unknown'}`
                    : 'Waiting for emergency confirmation.'}
              </p>
            </div>
          </div>

          <div className="ep-metrics">
            <article className="ep-metric panel-glass"><span className="ep-metric-icon"><Building2 size={26} /></span><span><small>Assigned Hospital</small><b>{activeHospitalName}</b></span></article>
            <article className="ep-metric panel-glass"><span className="ep-metric-icon"><MapPin size={26} fill="currentColor" /></span><span><small>Distance</small><b>{activeDistance}</b></span></article>
            <article className="ep-metric panel-glass"><span className="ep-metric-icon"><Clock3 size={26} /></span><span><small>Estimated Arrival (ETA)</small><b>{activeEta}</b></span></article>
            <article className="ep-metric panel-glass"><span className="ep-route-icon"><Route size={36} /></span><span><small>Route Progress</small><b className="ep-green-text">{activeRouteType}</b></span></article>
          </div>

          <div className="ep-lower-grid">
            <div className="ep-map-column">
              <div className="ep-map" style={{ background: 'rgba(6, 26, 23, 0.85)', position: 'relative' }}>
                {hasMap ? (
                  <div style={{ position: 'absolute', inset: 0 }}>
                    <MapView
                      ambulancePos={mapAmbulancePos}
                      hospitalPos={mapHospitalPos}
                      originPos={mapOriginPos}
                      polylinePoints={mapPolyline}
                      signals={mapSignals}
                      hospitals={mapHospitals}
                      onSelectHospital={handleManualHospitalSelect}
                      height="100%"
                    />
                  </div>
                ) : (
                  <div style={{ height: '100%', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center', color: '#9fb8b0' }}>
                    <div>
                      <Route size={32} style={{ color: '#34d399', marginBottom: 8 }} />
                      <div style={{ color: '#f0fdf4', fontWeight: 700 }}>{routeLoading ? 'Loading route…' : 'Route unavailable'}</div>
                      <div style={{ fontSize: 12, marginTop: 4 }}>{routeError || 'Waiting for coordinates'}</div>
                    </div>
                  </div>
                )}

                {/* Map Overlay Controls: Demo GPS Location Selector, Movement Toggle & Speed */}
                {demoState && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: 52,
                      right: 10,
                      zIndex: 400,
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 6,
                      alignItems: 'center',
                      pointerEvents: 'auto',
                    }}
                  >
                    <select
                      aria-label="Demo Bengaluru Location"
                      value={demoState.locationId}
                      onChange={(e) => handleDemoLocationChange(e.target.value)}
                      style={{
                        height: 30,
                        padding: '0 8px',
                        borderRadius: 8,
                        border: '1px solid rgba(52,211,153,0.45)',
                        background: 'rgba(4, 24, 20, 0.92)',
                        color: '#f0fdf4',
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    >
                      {BENGALURU_LOCATIONS.map((loc) => (
                        <option key={loc.id} value={loc.id}>DEMO GPS: {loc.name}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={handleToggleDemoTracking}
                      style={{
                        height: 30,
                        padding: '0 10px',
                        borderRadius: 8,
                        border: '1px solid rgba(52,211,153,0.45)',
                        background: demoState.isTracking ? 'rgba(16, 185, 129, 0.85)' : 'rgba(4, 24, 20, 0.92)',
                        color: demoState.isTracking ? '#03121a' : '#f0fdf4',
                        fontSize: 11,
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        cursor: 'pointer',
                      }}
                    >
                      {demoState.isTracking ? <><Pause size={12} /> Pause GPS</> : <><Play size={12} /> Start GPS</>}
                    </button>

                    <select
                      aria-label="Demo Speed"
                      value={demoState.demoSpeedKmh}
                      onChange={(e) => handleDemoSpeedChange(Number(e.target.value))}
                      style={{
                        height: 30,
                        padding: '0 8px',
                        borderRadius: 8,
                        border: '1px solid rgba(52,211,153,0.35)',
                        background: 'rgba(4, 24, 20, 0.92)',
                        color: '#6ee7b7',
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    >
                      <option value={30}>30 km/h</option>
                      <option value={42}>42 km/h</option>
                      <option value={60}>60 km/h</option>
                    </select>

                    <span
                      style={{
                        padding: '4px 8px',
                        borderRadius: 8,
                        background: 'rgba(4, 24, 20, 0.9)',
                        border: '1px solid rgba(52,211,153,0.25)',
                        color: '#cbd5e1',
                        fontSize: 10,
                      }}
                    >
                      {demoState.gpsMode} · ±{demoState.currentLocation.accuracy}m · Pts: {demoState.locationHistory.length}
                    </span>
                    {googleRouteError && (
                      <span
                        title={googleRouteError}
                        style={{
                          padding: '4px 8px',
                          borderRadius: 8,
                          background: 'rgba(127, 29, 29, 0.88)',
                          border: '1px solid rgba(248, 113, 113, 0.45)',
                          color: '#fecaca',
                          fontSize: 10,
                        }}
                      >
                        Routes API fallback: {googleRouteError}
                      </span>
                    )}
                  </div>
                )}

                {/* Map Legend */}
                <div
                  style={{
                    position: 'absolute',
                    bottom: 8,
                    left: 8,
                    zIndex: 400,
                    padding: '4px 8px',
                    borderRadius: 8,
                    background: 'rgba(4, 24, 20, 0.88)',
                    border: '1px solid rgba(52,211,153,0.25)',
                    color: '#e2f1ec',
                    fontSize: 10,
                    display: 'flex',
                    gap: 8,
                  }}
                >
                  <span>🚑 Ambulance</span>
                  <span>🏥 Hospital</span>
                  <span>📍 Incident</span>
                  {demoState && <span>🚦 Signals</span>}
                </div>

                <div className="ep-map-tools">
                  <button
                    type="button"
                    aria-label="Show GPS coordinates"
                    onClick={() => {
                      const loc = demoState ? demoState.currentLocation : currentLocation;
                      announce(loc ? `${demoState ? demoState.gpsMode : 'GPS'}: ${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)} (±${loc.accuracy ?? '--'}m)` : (gpsError || 'GPS unavailable'));
                    }}
                  >
                    <Crosshair size={17} />
                  </button>
                </div>
              </div>

              {/* BOTTOM COORDINATION STATUS CARDS: POLICE, TRAFFIC SIGNALS, HOSPITAL NOTIFICATION */}
              <div className="ep-coordination">
                <article className="panel-glass" style={{ cursor: demoState ? 'pointer' : 'default' }} onClick={handleAckPolice} title={demoState ? 'Click to simulate Police Acknowledgement' : undefined}>
                  <span><ShieldCheck size={24} /></span>
                  <b>
                    Police Coordination
                    <small>
                      {demoState
                        ? `${demoState.policeAlert.status}`
                        : emergency
                          ? 'Available in Police feed'
                          : 'Waiting'}
                    </small>
                  </b>
                  {demoState && demoState.policeAlert.status !== 'ACKNOWLEDGED (SIMULATED)' ? (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleAckPolice(); }}
                      style={{ marginLeft: 'auto', padding: '3px 7px', borderRadius: 6, border: '1px solid #34d399', background: 'rgba(16,185,129,0.2)', color: '#6ee7b7', fontSize: 9, fontWeight: 700, cursor: 'pointer' }}
                    >
                      Ack
                    </button>
                  ) : (
                    <i><Check size={13} /></i>
                  )}
                </article>

                <article className="panel-glass" title={demoState ? demoState.signals.map((s) => `${s.name}: ${s.currentLight} (${s.countdownSeconds}s)`).join(' | ') : undefined}>
                  <span><Siren size={24} /></span>
                  <b>
                    Traffic Signals (Sim)
                    <small>
                      {demoState
                        ? `${demoState.signals.filter((s) => s.currentLight === 'GREEN').length}/${demoState.signals.length} GREEN · ${demoState.signals[0]?.countdownSeconds ?? 0}s`
                        : 'Not integrated (driver view)'}
                    </small>
                  </b>
                  <i><Check size={13} /></i>
                </article>

                <article className="panel-glass" style={{ cursor: demoState ? 'pointer' : 'default' }} onClick={handleAckHospital} title={demoState ? 'Click to simulate Hospital Receipt' : undefined}>
                  <span><Building2 size={24} /></span>
                  <b>
                    Hospital Notification
                    <small>
                      {demoState
                        ? `${demoState.hospitalNotification.status}`
                        : emergency
                          ? `Assigned: ${emergency.hospital.hospital_code}`
                          : 'Waiting'}
                    </small>
                  </b>
                  {demoState && demoState.hospitalNotification.status !== 'RECEIVED (SIMULATED)' ? (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleAckHospital(); }}
                      style={{ marginLeft: 'auto', padding: '3px 7px', borderRadius: 6, border: '1px solid #34d399', background: 'rgba(16,185,129,0.2)', color: '#6ee7b7', fontSize: 9, fontWeight: 700, cursor: 'pointer' }}
                    >
                      Ack
                    </button>
                  ) : (
                    <i><Check size={13} /></i>
                  )}
                </article>
              </div>
            </div>

            {/* RIGHT COLUMN: HOSPITAL OPTIONS & HOSPITAL DETAILS */}
            <aside className="ep-hospital-column">
              <section className="ep-hospital-options panel-glass">
                <h2>{demoState ? `Hospital Options (${demoState.hospitals.length} Demo)` : 'Assigned Hospital'}</h2>
                <div className="ep-hospital-list">
                  {demoState ? (
                    demoState.hospitals.map((hospital) => {
                      const isAssigned = hospital.id === demoState.assignedHospitalId;
                      return (
                        <button
                          key={hospital.id}
                          type="button"
                          className={`ep-hospital-option panel-glass ${isAssigned ? 'assigned' : ''}`}
                          onClick={() => handleManualHospitalSelect(hospital.id)}
                          style={!hospital.is_available ? { opacity: 0.55 } : undefined}
                        >
                          <span className="ep-option-icon"><Building2 size={22} /></span>
                          <span className="ep-option-info">
                            <b>{hospital.name}</b>
                            <small>
                              {hospital.distance_km} km<i />{hospital.eta_minutes} min<i />{hospital.available_beds}/{hospital.emergency_capacity} beds (sim)
                            </small>
                          </span>
                          {isAssigned ? (
                            <strong className="ep-assigned-tag">Assigned</strong>
                          ) : !hospital.is_available ? (
                            <strong className="ep-assigned-tag" style={{ color: '#fca5a5', background: 'rgba(239,68,68,0.18)', borderColor: 'rgba(239,68,68,0.35)' }}>Full</strong>
                          ) : null}
                        </button>
                      );
                    })
                  ) : emergency?.hospital ? (
                    <button type="button" className="ep-hospital-option panel-glass assigned" onClick={() => announce(`Assigned: ${emergency.hospital.name}`)}>
                      <span className="ep-option-icon"><Building2 size={24} /></span>
                      <span className="ep-option-info"><b>{emergency.hospital.name}</b><small>{activeDistance}<i />{activeEta}<i />{emergency.hospital.hospital_code}</small></span>
                      <strong className="ep-assigned-tag">Assigned</strong>
                    </button>
                  ) : (
                    <div style={{ padding: '12px 10px', color: '#9fb8b0', fontSize: 12 }}>
                      No hospital assigned yet.
                    </div>
                  )}
                </div>
              </section>

              <section className="ep-hospital-details panel-glass">
                <h2>Hospital Details – {activeHospitalName}</h2>
                <div className="ep-hospital-info">
                  <div className="ep-hospital-photo"><Hospital size={34} /><b>{activeHospitalName}</b><small>{activeHospitalCode}</small></div>
                  <div className="ep-contact-info">
                    <span title={activeHospitalAddress}><MapPin size={15} /> {activeHospitalAddress}</span>
                    <span><Phone size={15} /> {activeHospitalContact}</span>
                    <span>
                      <BedDouble size={15} />{' '}
                      {demoState && assignedDemoHospital
                        ? `${assignedDemoHospital.available_beds} beds · ${demoState.patientCount} patient(s) (${demoState.severity})`
                        : emergency
                          ? `Patient: ${emergency.patient?.name || 'Unknown'} · ${emergency.severity_display}`
                          : 'Not available'}
                    </span>
                    <b>
                      <i />{' '}
                      {demoState
                        ? `${assignedDemoHospital?.availability_status || 'Simulated'} · ${demoState.signals.map((s) => `${s.name.split(' ')[0]}:${s.currentLight}`).join(' ')}`
                        : emergency
                          ? emergency.status_display
                          : 'Not available'}
                    </b>
                  </div>
                </div>
              </section>
            </aside>
          </div>
        </section>
      </div>

      <footer className="ep-actions">
        <button
          onClick={() => {
            setHospitalsTab(false);
            if (demoState) {
              announce(`SIMULATED ROUTE: ${demoState.route.remainingDistanceKm} km remaining, DEMO ETA ${demoState.route.etaMinutes} min (${Math.round(demoState.route.progress * 100)}%)`);
            } else if (emergency) {
              fetchRoute(true);
            }
          }}
        >
          <ArrowLeftRight size={22} /> Route Details
        </button>
        <button
          onClick={() => {
            setHospitalsTab(true);
            announce(`${activeHospitalName} — ${activeHospitalAddress}`);
          }}
        >
          <Building2 size={22} /> Hospital Info
        </button>
        <button className="ep-end-action" onClick={handleEndEmergency} disabled={ending || demoState?.status === 'CLOSED'}>
          <Square size={18} fill="currentColor" /> {demoState?.status === 'CLOSED' ? 'Emergency Closed' : ending ? 'Ending…' : 'End Emergency'}
        </button>
        {onResetDemo ? (
          <button onClick={onResetDemo}><RotateCcw size={20} /> Reset Demo</button>
        ) : (
          <button onClick={speakSummary}><Volume2 size={22} /> Voice Assistant</button>
        )}
      </footer>
      {notice && <div className="ep-toast" role="status">{notice}</div>}
    </main>
  );
}
