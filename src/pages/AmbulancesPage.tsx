import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Ambulance,
  Compass,
  MapPin,
  Navigation,
  Radio,
  RefreshCw,
  Send,
  Shield,
  Siren,
  Wifi,
} from 'lucide-react';
import { api } from '../api';
import { StatusBadge } from '../components/StatusBadge';
import { MapView } from '../components/MapView';
import { useBackend } from '../context/BackendContext';
import {
  DEMO_AMBULANCES,
  DEMO_GPS_BREADCRUMBS,
  DEMO_HOSPITALS,
  DEMO_INCIDENTS,
} from '../data/demoData';
import type { Ambulance as AmbulanceType, AmbulanceLocation, EmergencyIncident } from '../types';

export const AmbulancesPage: React.FC = () => {
  const { demoMode } = useBackend();
  const [ambulances, setAmbulances] = useState<AmbulanceType[]>([]);
  const [selectedAmbulance, setSelectedAmbulance] = useState<AmbulanceType | null>(null);
  const [activeIncident, setActiveIncident] = useState<EmergencyIncident | null>(null);
  const [latestLocation, setLatestLocation] = useState<AmbulanceLocation | null>(null);
  const [locationHistory, setLocationHistory] = useState<AmbulanceLocation[]>([]);
  const [isLiveGps, setIsLiveGps] = useState<boolean>(false);
  const [isPinging, setIsPinging] = useState<boolean>(false);
  const [pingSuccessMsg, setPingSuccessMsg] = useState<string | null>(null);

  // Ping coordinates state
  const [pingLat, setPingLat] = useState<number>(12.9645);
  const [pingLng, setPingLng] = useState<number>(77.6355);

  const fetchAmbulanceData = async () => {
    try {
      const incidents = await api.getEmergencies();
      if (incidents && incidents.length > 0) {
        const inc = incidents[0];
        setActiveIncident(inc);
        if (inc.ambulance) {
          setAmbulances([inc.ambulance]);
          setSelectedAmbulance(inc.ambulance);
        }

        // Fetch real GPS breadcrumbs
        try {
          const loc = await api.getEmergencyLocation(inc.id);
          const history = await api.getEmergencyLocationHistory(inc.id);
          if (loc) {
            setLatestLocation(loc);
            setIsLiveGps(true);
          }
          if (history && history.length > 0) {
            setLocationHistory(history);
          }
        } catch {
          // Fall back to demo telemetry
          if (demoMode) {
            setLatestLocation(DEMO_GPS_BREADCRUMBS[3]);
            setLocationHistory(DEMO_GPS_BREADCRUMBS);
            setIsLiveGps(false);
          }
        }
      } else if (demoMode) {
        setAmbulances(DEMO_AMBULANCES);
        setSelectedAmbulance(DEMO_AMBULANCES[0]);
        setActiveIncident(DEMO_INCIDENTS[0]);
        setLatestLocation(DEMO_GPS_BREADCRUMBS[3]);
        setLocationHistory(DEMO_GPS_BREADCRUMBS);
        setIsLiveGps(false);
      }
    } catch {
      if (demoMode) {
        setAmbulances(DEMO_AMBULANCES);
        setSelectedAmbulance(DEMO_AMBULANCES[0]);
        setActiveIncident(DEMO_INCIDENTS[0]);
        setLatestLocation(DEMO_GPS_BREADCRUMBS[3]);
        setLocationHistory(DEMO_GPS_BREADCRUMBS);
        setIsLiveGps(false);
      }
    }
  };

  useEffect(() => {
    fetchAmbulanceData();
  }, [demoMode]);

  const handleSendGpsPing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIncident) return;
    setIsPinging(true);
    setPingSuccessMsg(null);
    try {
      const result = await api.submitEmergencyLocation(activeIncident.id, pingLat, pingLng, 3.5);
      setLatestLocation(result);
      setLocationHistory((prev) => [result, ...prev]);
      setIsLiveGps(true);
      setPingSuccessMsg(`Live telemetry ping accepted by backend at ${new Date().toLocaleTimeString()}!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Telemetry submission failed';
      // In demo mode or if user has no permission
      const simulatedLoc: AmbulanceLocation = {
        id: 'sim-' + Date.now(),
        incident_id: activeIncident.id,
        incident_number: activeIncident.incident_number,
        ambulance_id: selectedAmbulance?.id || 'amb-1',
        ambulance_vehicle_number: selectedAmbulance?.vehicle_number || 'KA-01-EQ-9110',
        latitude: pingLat,
        longitude: pingLng,
        accuracy: 3.5,
        recorded_at: new Date().toISOString(),
      };
      setLatestLocation(simulatedLoc);
      setLocationHistory((prev) => [simulatedLoc, ...prev]);
      setIsLiveGps(false);
      setPingSuccessMsg(`[SIMULATED] Telemetry ping updated locally: ${msg}`);
    } finally {
      setIsPinging(false);
    }
  };

  return (
    <div>
      <div className="view-header">
        <div className="view-header-text">
          <h1>Ambulance Fleet & GPS Telemetry</h1>
          <p>Continuous vehicle status inspection, satellite breadcrumbs, and live GPS ingest.</p>
        </div>
        <div className="view-header-actions">
          <button className="btn btn-secondary" onClick={fetchAmbulanceData}>
            <RefreshCw size={14} /> Refresh Fleet
          </button>
        </div>
      </div>

      {pingSuccessMsg && (
        <div
          style={{
            padding: 12,
            backgroundColor: isLiveGps ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
            border: `1px solid ${isLiveGps ? 'rgba(16, 185, 129, 0.4)' : 'rgba(245, 158, 11, 0.4)'}`,
            borderRadius: 8,
            marginBottom: 20,
            fontSize: 13,
            color: isLiveGps ? 'var(--color-success)' : 'var(--color-warning)',
          }}
        >
          <Radio size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          <strong>Telemetry Status:</strong> {pingSuccessMsg}
        </div>
      )}

      {/* Ambulance Grid */}
      <div className="metric-grid" style={{ marginBottom: 24 }}>
        {ambulances.map((amb) => (
          <div
            key={amb.id}
            className="metric-card"
            style={{
              cursor: 'pointer',
              borderColor: selectedAmbulance?.id === amb.id ? 'var(--color-info)' : undefined,
            }}
            onClick={() => setSelectedAmbulance(amb)}
          >
            <div className="metric-top">
              <span className="metric-title">{amb.vehicle_type}</span>
              <div className={`metric-icon-box ${amb.is_available ? 'green' : 'red'}`}>
                <Ambulance size={18} />
              </div>
            </div>
            <div className="metric-value" style={{ fontSize: 20 }}>
              {amb.vehicle_number}
            </div>
            <div className="metric-footer">
              <StatusBadge status={amb.is_available ? 'AVAILABLE' : 'ON EMERGENCY'} />
              <span>{amb.assigned_driver?.username || 'Fleet Assigned'}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Telemetry Detail & Map */}
      <div className="dashboard-grid-2">
        {/* Live GPS Telemetry Card */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Radio size={18} color="var(--color-info)" />
              <span>Ambulance Telemetry</span>
            </div>
            {/* Rule 7 Badge: Explicit Real vs Simulated Badge */}
            {isLiveGps ? (
              <span className="badge badge-medium">
                <span className="pulse-dot" style={{ backgroundColor: '#10b981' }} /> REAL-TIME GPS
              </span>
            ) : (
              <span className="badge badge-simulated">
                [DEMO] SIMULATED GPS
              </span>
            )}
          </div>
          <div className="panel-body">
            {latestLocation ? (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8 }}>
                    <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Latitude
                    </span>
                    <strong style={{ display: 'block', fontSize: 16, color: '#fff', marginTop: 2 }}>
                      {Number(latestLocation.latitude).toFixed(5)}° N
                    </strong>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8 }}>
                    <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Longitude
                    </span>
                    <strong style={{ display: 'block', fontSize: 16, color: '#fff', marginTop: 2 }}>
                      {Number(latestLocation.longitude).toFixed(5)}° E
                    </strong>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8 }}>
                    <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Accuracy Radius
                    </span>
                    <strong style={{ display: 'block', fontSize: 14, color: '#fff', marginTop: 2 }}>
                      ± {latestLocation.accuracy ? `${latestLocation.accuracy} m` : '3.0 m'}
                    </strong>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-app)', padding: 12, borderRadius: 8 }}>
                    <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Last Ingest
                    </span>
                    <strong style={{ display: 'block', fontSize: 13, color: 'var(--text-main)', marginTop: 2 }}>
                      {new Date(latestLocation.recorded_at).toLocaleTimeString()}
                    </strong>
                  </div>
                </div>

                {/* Live GPS Ping Ingest Form */}
                <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: 14, borderRadius: 8, marginTop: 16 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#fff', display: 'block', marginBottom: 8 }}>
                    📡 Dispatch Telemetry Ping (POST /api/emergencies/&lt;id&gt;/location/)
                  </span>
                  <form onSubmit={handleSendGpsPing}>
                    <div className="form-row" style={{ marginBottom: 10 }}>
                      <div>
                        <label className="form-label">Simulate Latitude</label>
                        <input
                          type="number"
                          step="0.0001"
                          className="form-input"
                          value={pingLat}
                          onChange={(e) => setPingLat(parseFloat(e.target.value) || 0)}
                        />
                      </div>
                      <div>
                        <label className="form-label">Simulate Longitude</label>
                        <input
                          type="number"
                          step="0.0001"
                          className="form-input"
                          value={pingLng}
                          onChange={(e) => setPingLng(parseFloat(e.target.value) || 0)}
                        />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="submit" className="btn btn-primary" disabled={isPinging}>
                        <Send size={13} /> {isPinging ? 'Pinging...' : 'Send Live Telemetry Ping'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                          setPingLat(12.9592);
                          setPingLng(77.6499);
                        }}
                      >
                        Destination Hospital
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            ) : (
              <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-muted)' }}>
                No telemetry recorded for this vehicle.
              </div>
            )}
          </div>
        </div>

        {/* Live Breadcrumbs Map */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Compass size={18} color="var(--color-info)" />
              <span>Satellite Breadcrumbs Map</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              OpenStreetMap Zero-Cost Layer
            </span>
          </div>
          <div className="panel-body" style={{ padding: 0 }}>
            <MapView
              height="400px"
              ambulancePos={
                latestLocation
                  ? {
                      lat: Number(latestLocation.latitude),
                      lng: Number(latestLocation.longitude),
                      vehicleNumber: selectedAmbulance?.vehicle_number || 'KA-01-EQ-9110',
                    }
                  : undefined
              }
              hospitalPos={{
                lat: 12.9592,
                lng: 77.6499,
                name: 'Manipal Hospital HAL Road',
              }}
              polylinePoints={locationHistory.map((loc) => [
                Number(loc.latitude),
                Number(loc.longitude),
              ])}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
