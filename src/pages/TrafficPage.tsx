import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Flame,
  Radio,
  RefreshCw,
  Sliders,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { api, hardwareService } from '../api';
import { StatusBadge } from '../components/StatusBadge';
import { useBackend } from '../context/BackendContext';
import { DEMO_TRAFFIC_DEVICES } from '../data/demoData';
import type { SignalPhase, TrafficDevice } from '../types';

export const TrafficPage: React.FC = () => {
  const { demoMode } = useBackend();
  const [devices, setDevices] = useState<TrafficDevice[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<TrafficDevice | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPhase, setCurrentPhase] = useState<SignalPhase>('GREEN');
  const [isPreemptionActive, setIsPreemptionActive] = useState(false);

  const fetchTrafficDevices = async () => {
    setIsLoading(true);
    try {
      const data = await api.getTrafficDevices();
      if (data && data.length > 0) {
        setDevices(data);
        if (!selectedDevice) {
          setSelectedDevice(data[0]);
          setCurrentPhase(data[0].current_signal_phase);
        }
      } else if (demoMode) {
        setDevices(DEMO_TRAFFIC_DEVICES);
        if (!selectedDevice) {
          setSelectedDevice(DEMO_TRAFFIC_DEVICES[0]);
          setCurrentPhase(DEMO_TRAFFIC_DEVICES[0].current_signal_phase);
        }
      }
    } catch {
      if (demoMode) {
        setDevices(DEMO_TRAFFIC_DEVICES);
        if (!selectedDevice) {
          setSelectedDevice(DEMO_TRAFFIC_DEVICES[0]);
          setCurrentPhase(DEMO_TRAFFIC_DEVICES[0].current_signal_phase);
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTrafficDevices();
  }, [demoMode]);

  const handleTriggerPreemption = () => {
    setIsPreemptionActive(true);
    setCurrentPhase('EMERGENCY_PREEMPTION');
    hardwareService.requestEmergencyPreemption('INC-20261124-CRIT01', selectedDevice?.name || 'Junction');
  };

  const handleReleasePreemption = () => {
    setIsPreemptionActive(false);
    setCurrentPhase('GREEN');
    hardwareService.releasePreemption();
  };

  return (
    <div>
      <div className="view-header">
        <div className="view-header-text">
          <h1>Traffic Signal Control & ESP32 Integration</h1>
          <p>Microcontroller IoT telemetry, automated green-wave priority corridors, and hardware abstraction.</p>
        </div>
        <div className="view-header-actions">
          <button className="btn btn-secondary" onClick={fetchTrafficDevices} disabled={isLoading}>
            <RefreshCw size={14} className={isLoading ? 'spin' : ''} /> Refresh Controllers
          </button>
        </div>
      </div>

      {/* Rule 11 & 17 Compliance Banner */}
      <div className="sim-banner">
        <div className="sim-banner-content">
          <AlertTriangle size={16} />
          <span>
            <strong>HARDWARE ABSTRACTION LAYER (Rule 11 & 17):</strong> Physical ESP32 microcontroller is currently <strong>DISCONNECTED</strong>. Signals below are operating under simulated test telemetry. Ready for tomorrow's breadboard and LED wire-up.
          </span>
        </div>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          Rule 11 & 17 Compliant
        </span>
      </div>

      {/* Junction Signal Status & Interactive Visualizer */}
      <div className="dashboard-grid-2">
        {/* Interactive Signal Controller */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Cpu size={18} color="var(--color-info)" />
              <span>Signal Phase Monitor</span>
            </div>
            <span className="badge badge-simulated">[DEMO] SIMULATED HARDWARE</span>
          </div>
          <div className="panel-body">
            <div style={{ display: 'flex', gap: 28, alignItems: 'center', justifyContent: 'center', padding: '16px 0' }}>
              {/* Traffic Light Housing */}
              <div className="traffic-signal-box">
                <div
                  className={`traffic-light-bulb red ${
                    currentPhase === 'RED' || currentPhase === 'ALL_RED' ? 'active' : ''
                  }`}
                />
                <div
                  className={`traffic-light-bulb yellow ${
                    currentPhase === 'YELLOW' ? 'active' : ''
                  }`}
                />
                <div
                  className={`traffic-light-bulb green ${
                    currentPhase === 'GREEN' || currentPhase === 'EMERGENCY_PREEMPTION'
                      ? 'active'
                      : ''
                  }`}
                />
              </div>

              {/* Status Info */}
              <div style={{ flex: 1 }}>
                <span className="nav-section-title" style={{ paddingLeft: 0 }}>
                  Active Intersection Controller
                </span>
                <h2 style={{ fontSize: 18, color: '#fff', marginBottom: 6 }}>
                  {selectedDevice?.name || 'MG Road — Brigade Junction'}
                </h2>
                <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                  <StatusBadge status={currentPhase} />
                  <span className="badge badge-low">
                    {selectedDevice?.device_id || 'ESP32-JNC-01'}
                  </span>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
                  Firmware: <code>{selectedDevice?.firmware_version || 'v2.1.0-sertos-proto'}</code> • IP: {selectedDevice?.ip_address || '192.168.1.145'}
                </p>

                {/* Preemption Actions */}
                <div style={{ display: 'flex', gap: 8 }}>
                  {!isPreemptionActive ? (
                    <button className="btn btn-primary" onClick={handleTriggerPreemption}>
                      <Flame size={15} /> Trigger Corridor Preemption
                    </button>
                  ) : (
                    <button className="btn btn-success" onClick={handleReleasePreemption}>
                      <CheckCircle2 size={15} /> Release Preemption to Normal
                    </button>
                  )}
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      const phases: SignalPhase[] = ['RED', 'YELLOW', 'GREEN'];
                      const next = phases[(phases.indexOf(currentPhase as any) + 1) % 3];
                      setCurrentPhase(next);
                    }}
                  >
                    Cycle Phase
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tomorrow's Hardware Pinout & Architecture Blueprint */}
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Sliders size={18} color="var(--color-purple)" />
              <span>Tomorrow's ESP32 Prototype Interface</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--color-info)' }}>
              Hardware Blueprint
            </span>
          </div>
          <div className="panel-body">
            <p style={{ fontSize: 13, color: 'var(--text-main)', marginBottom: 14 }}>
              The software integration pipeline is pre-configured and ready for physical breadboard wiring:
            </p>
            <div style={{ backgroundColor: 'var(--bg-app)', padding: 14, borderRadius: 8, fontSize: 12, fontFamily: 'var(--font-mono)' }}>
              <div style={{ color: 'var(--color-info)', fontWeight: 700, marginBottom: 6 }}>
                Expected ESP32 GPIO Pin Assignments:
              </div>
              <div>🔴 Red Traffic LED: GPIO 25 (Digital Output)</div>
              <div>🟡 Yellow Traffic LED: GPIO 26 (Digital Output)</div>
              <div>🟢 Green Traffic LED: GPIO 27 (Digital Output)</div>
              <div>🔊 Priority Siren Buzzer: GPIO 33 (PWM / Tone)</div>
              <div>⚡ Power Supply: 3.3V / GND (Common Rail)</div>
            </div>

            <div style={{ marginTop: 14, fontSize: 12, color: 'var(--text-muted)' }}>
              <strong>Communication Protocol:</strong>
              <p style={{ marginTop: 4 }}>
                ESP32 polls <code>POST /api/traffic/esp32/heartbeat/</code> with its hardware token or receives immediate preemption commands via <code>GET /api/traffic/esp32/commands/pending/</code>.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Junction Controllers Table */}
      <div className="panel">
        <div className="panel-header">
          <div className="panel-title">
            <Activity size={18} color="var(--color-info)" />
            <span>Registered ESP32 Field Units</span>
          </div>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Connected to <code>GET /api/traffic/devices/</code>
          </span>
        </div>
        <div className="panel-body" style={{ padding: 0 }}>
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Device ID</th>
                  <th>Intersection Name</th>
                  <th>Current Phase</th>
                  <th>Firmware</th>
                  <th>Hardware Link</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((dev) => (
                  <tr
                    key={dev.id}
                    style={{
                      cursor: 'pointer',
                      backgroundColor: selectedDevice?.id === dev.id ? 'rgba(59, 130, 246, 0.12)' : undefined,
                    }}
                    onClick={() => {
                      setSelectedDevice(dev);
                      setCurrentPhase(dev.current_signal_phase);
                    }}
                  >
                    <td>
                      <strong>{dev.device_id}</strong>
                    </td>
                    <td>{dev.intersection_name}</td>
                    <td>
                      <StatusBadge status={dev.current_signal_phase} />
                    </td>
                    <td>
                      <code>{dev.firmware_version || 'v2.1.0'}</code>
                    </td>
                    <td>
                      <span className="badge badge-simulated">READY FOR ESP32</span>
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
