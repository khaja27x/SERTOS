/**
 * SERTOS Hardware Service Abstraction
 * Preparation layer for physical ESP32 Traffic Light Prototype integration.
 *
 * Architecture:
 * Frontend Dashboard -> Django Backend (/api/traffic/esp32/...) -> Hardware Communication (HTTP/MQTT/WS) -> Physical ESP32 -> Traffic Signal LEDs (RED/YELLOW/GREEN)
 *
 * Current State:
 * Isolated service with typed interfaces and simulated hardware state.
 * Remains safely disconnected until physical hardware connection is plugged in and tested tomorrow.
 */

import { SignalPhase, TrafficDevice } from '../types';

export type HardwareConnectionStatus = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'ERROR';

export type ESP32Pinout = {
  redLedPin: number;     // e.g. GPIO 25
  yellowLedPin: number;  // e.g. GPIO 26
  greenLedPin: number;   // e.g. GPIO 27
  buzzerPin?: number;    // e.g. GPIO 33 (optional priority siren)
};

export type ESP32DeviceTelemetry = {
  deviceId: string;
  ipAddress: string;
  rssi: number; // dBm signal strength
  currentPhase: SignalPhase;
  phaseRemainingSeconds: number;
  emergencyPreemptionActive: boolean;
  activeCorridorIncident?: string | null;
  lastHeartbeat: string;
};

export interface IHardwareService {
  getStatus(): HardwareConnectionStatus;
  getTelemetry(): ESP32DeviceTelemetry | null;
  connect(deviceEndpoint?: string): Promise<boolean>;
  disconnect(): void;
  requestEmergencyPreemption(incidentNumber: string, targetIntersection: string): Promise<boolean>;
  releasePreemption(): Promise<boolean>;
}

class ESP32HardwareService implements IHardwareService {
  private status: HardwareConnectionStatus = 'DISCONNECTED';
  private telemetry: ESP32DeviceTelemetry | null = {
    deviceId: 'ESP32-CORRIDOR-01',
    ipAddress: '192.168.1.145 (Expected LAN IP)',
    rssi: -58,
    currentPhase: 'GREEN',
    phaseRemainingSeconds: 42,
    emergencyPreemptionActive: false,
    activeCorridorIncident: null,
    lastHeartbeat: new Date().toISOString(),
  };

  getStatus(): HardwareConnectionStatus {
    return this.status;
  }

  getTelemetry(): ESP32DeviceTelemetry | null {
    return this.telemetry;
  }

  /**
   * Prototype hardware connection routine.
   * Can communicate via:
   * 1. Django REST Backend proxy: POST /api/traffic/esp32/status/
   * 2. Direct HTTP LAN endpoint: http://<esp32-ip>/api/signal
   * 3. WebSocket / MQTT broker
   */
  async connect(deviceEndpoint = 'http://192.168.1.145'): Promise<boolean> {
    this.status = 'CONNECTING';
    try {
      // In preparation mode: Verify network reachability or keep in standby
      await new Promise((resolve) => setTimeout(resolve, 800));
      // Mark as standing by for physical hardware tomorrow
      this.status = 'DISCONNECTED';
      return false;
    } catch {
      this.status = 'ERROR';
      return false;
    }
  }

  disconnect(): void {
    this.status = 'DISCONNECTED';
  }

  async requestEmergencyPreemption(incidentNumber: string, targetIntersection: string): Promise<boolean> {
    if (this.telemetry) {
      this.telemetry.emergencyPreemptionActive = true;
      this.telemetry.currentPhase = 'EMERGENCY_PREEMPTION';
      this.telemetry.activeCorridorIncident = incidentNumber;
    }
    return true;
  }

  async releasePreemption(): Promise<boolean> {
    if (this.telemetry) {
      this.telemetry.emergencyPreemptionActive = false;
      this.telemetry.currentPhase = 'GREEN';
      this.telemetry.activeCorridorIncident = null;
    }
    return true;
  }
}

export const hardwareService = new ESP32HardwareService();
