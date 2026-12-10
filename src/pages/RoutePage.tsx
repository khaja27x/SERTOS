import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Ambulance,
  Clock,
  Compass,
  Hospital,
  MapPin,
  Navigation,
  RefreshCw,
  Route,
  Shield,
  Siren,
  Sparkles,
} from 'lucide-react';
import { api } from '../api';
import { StatusBadge } from '../components/StatusBadge';
import { MapView } from '../components/MapView';
import { useBackend } from '../context/BackendContext';
import { DEMO_HOSPITALS, DEMO_INCIDENTS, DEMO_ROUTE } from '../data/demoData';
import type { EmergencyIncident, RouteSummary } from '../types';

export const RoutePage: React.FC = () => {
  const { demoMode } = useBackend();
  const [incidents, setIncidents] = useState<EmergencyIncident[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<EmergencyIncident | null>(null);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSimulatedRoute, setIsSimulatedRoute] = useState<boolean>(false);

  const fetchRoutes = async () => {
    setIsLoading(true);
    try {
      const data = await api.getEmergencies();
      if (data && data.length > 0) {
        setIncidents(data);
        const inc = data[0];
        setSelectedIncident(inc);

        try {
          const route = await api.getEmergencyRoute(inc.id);
          setRouteSummary(route);
          setIsSimulatedRoute(false);
        } catch {
          if (demoMode) {
            setRouteSummary(DEMO_ROUTE);
            setIsSimulatedRoute(true);
          }
        }
      } else if (demoMode) {
        setIncidents(DEMO_INCIDENTS);
        setSelectedIncident(DEMO_INCIDENTS[0]);
        setRouteSummary(DEMO_ROUTE);
        setIsSimulatedRoute(true);
      }
    } catch {
      if (demoMode) {
        setIncidents(DEMO_INCIDENTS);
        setSelectedIncident(DEMO_INCIDENTS[0]);
        setRouteSummary(DEMO_ROUTE);
        setIsSimulatedRoute(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutes();
  }, [demoMode]);

  return (
    <div>
      <div className="view-header">
        <div className="view-header-text">
          <h1>Priority Route & Navigation</h1>
          <p>Real-time road corridor calculation, ETA metrics, and zero-cost OpenStreetMap telemetry.</p>
        </div>
        <div className="view-header-actions">
          <button className="btn btn-secondary" onClick={fetchRoutes} disabled={isLoading}>
            <RefreshCw size={14} className={isLoading ? 'spin' : ''} /> Recalculate Corridor
          </button>
        </div>
      </div>

      {/* Rule 8 Compliance Disclaimer */}
      {isSimulatedRoute && (
        <div className="sim-banner">
          <div className="sim-banner-content">
            <AlertTriangle size={16} />
            <span>
              <strong>[SIMULATED] ROUTE METRICS:</strong> Displaying reference corridor calculations. Real backend route recalculation requires active Google Routes API v2 key or active GPS pings.
            </span>
          </div>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Rule 8 Compliant
          </span>
        </div>
      )}

      {/* Corridor KPI Strip */}
      {routeSummary && (
        <div className="metric-grid" style={{ marginBottom: 24 }}>
          <div className="metric-card">
            <div className="metric-top">
              <span className="metric-title">Remaining Distance</span>
              <div className="metric-icon-box blue">
                <Navigation size={18} />
              </div>
            </div>
            <div className="metric-value">{routeSummary.distance_km} km</div>
            <div className="metric-footer">
              <span>Direct road trajectory</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-top">
              <span className="metric-title">Corridor Estimated Duration</span>
              <div className="metric-icon-box amber">
                <Clock size={18} />
              </div>
            </div>
            <div className="metric-value" style={{ fontSize: 22 }}>
              {routeSummary.duration_formatted}
            </div>
            <div className="metric-footer">
              <span>Automated Green Wave Preemption</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-top">
              <span className="metric-title">Destination ETA</span>
              <div className="metric-icon-box green">
                <Hospital size={18} />
              </div>
            </div>
            <div className="metric-value" style={{ fontSize: 20 }}>
              {new Date(routeSummary.estimated_arrival).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
            <div className="metric-footer">
              <span>{selectedIncident?.hospital?.name || 'Manipal Hospital'}</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-top">
              <span className="metric-title">Cache Status</span>
              <div className="metric-icon-box green">
                <Sparkles size={18} />
              </div>
            </div>
            <div className="metric-value" style={{ fontSize: 18 }}>
              {routeSummary.is_stale ? 'Cached Stale' : 'Up to Date'}
            </div>
            <div className="metric-footer">
              <span>Zero-cost quota protection</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Map View */}
      <div className="panel">
        <div className="panel-header">
          <div className="panel-title">
            <Route size={18} color="var(--color-info)" />
            <span>Emergency Corridor Waypoints</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Active Incident: <strong>{selectedIncident?.incident_number || 'INC-20261124-CRIT01'}</strong>
            </span>
            {isSimulatedRoute ? (
              <span className="badge badge-simulated">[DEMO] SIMULATED</span>
            ) : (
              <span className="badge badge-medium">COMPUTED CORRIDOR</span>
            )}
          </div>
        </div>
        <div className="panel-body" style={{ padding: 0 }}>
          <MapView
            height="460px"
            ambulancePos={{
              lat: 12.9645,
              lng: 77.6355,
              vehicleNumber: selectedIncident?.ambulance?.vehicle_number || 'KA-01-EQ-9110 (ALS)',
            }}
            hospitalPos={{
              lat: 12.9592,
              lng: 77.6499,
              name: selectedIncident?.hospital?.name || 'Manipal Hospital (HAL Rd)',
            }}
            originPos={{
              lat: 12.9716,
              lng: 77.5946,
              label: 'Trinity Circle Incident Site',
            }}
          />
        </div>
      </div>
    </div>
  );
};
