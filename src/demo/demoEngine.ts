import type { ExtractedEmergencyData, IncidentSeverity } from '../types';

export interface BengaluruLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  corridorHint: string;
}

export const BENGALURU_LOCATIONS: BengaluruLocation[] = [
  { id: 'majestic', name: 'Majestic', latitude: 12.9767, longitude: 77.5713, corridorHint: 'Kempegowda Bus Stand / KG Road Corridor' },
  { id: 'vidhana-soudha', name: 'Vidhana Soudha', latitude: 12.9797, longitude: 77.5909, corridorHint: 'Ambedkar Veedhi / Cubbon Park Corridor' },
  { id: 'mg-road', name: 'MG Road', latitude: 12.9756, longitude: 77.6066, corridorHint: 'MG Road / Trinity Circle Corridor' },
  { id: 'kr-market', name: 'KR Market', latitude: 12.9635, longitude: 77.5764, corridorHint: 'Mysore Road / City Market Flyover' },
  { id: 'indiranagar', name: 'Indiranagar', latitude: 12.9784, longitude: 77.6408, corridorHint: '100 Feet Road / Old Madras Road' },
  { id: 'vijayanagar', name: 'Vijayanagar', latitude: 12.9719, longitude: 77.5331, corridorHint: 'Chord Road / Magadi Main Road' },
  { id: 'jayanagar', name: 'Jayanagar', latitude: 12.9250, longitude: 77.5938, corridorHint: '4th Block / South End Circle Corridor' },
  { id: 'electronic-city', name: 'Electronic City', latitude: 12.8452, longitude: 77.6602, corridorHint: 'Hosur Road Elevated Expressway' },
];

export interface DemoHospital {
  id: string;
  name: string;
  hospital_code: string;
  latitude: number;
  longitude: number;
  address: string;
  contact_number: string;
  available_beds: number;
  emergency_capacity: number;
  is_available: boolean;
  availability_status: 'Available (Simulated)' | 'Limited Capacity (Simulated)' | 'Full (Simulated)';
  distance_km?: number;
  eta_minutes?: number;
}

export const DEMO_BENGALURU_HOSPITALS: DemoHospital[] = [
  {
    id: 'demo-hosp-victoria',
    name: 'Victoria Hospital Trauma Centre',
    hospital_code: 'DEMO-VIC-01',
    latitude: 12.9626,
    longitude: 77.5752,
    address: 'Fort Road, Near KR Market, Bengaluru 560002 (Demo)',
    contact_number: '+91 80 0000 1001 (Demo)',
    available_beds: 14,
    emergency_capacity: 24,
    is_available: true,
    availability_status: 'Available (Simulated)',
  },
  {
    id: 'demo-hosp-stmarthas',
    name: "St. Martha's Emergency Hospital",
    hospital_code: 'DEMO-STM-02',
    latitude: 12.9718,
    longitude: 77.5865,
    address: 'Nrupathunga Road, Sampangi Rama Nagar, Bengaluru 560001 (Demo)',
    contact_number: '+91 80 0000 1002 (Demo)',
    available_beds: 9,
    emergency_capacity: 16,
    is_available: true,
    availability_status: 'Available (Simulated)',
  },
  {
    id: 'demo-hosp-bowring',
    name: 'Bowring & Lady Curzon Hospital',
    hospital_code: 'DEMO-BLC-03',
    latitude: 12.9822,
    longitude: 77.6038,
    address: 'Lady Curzon Road, Shivajinagar, Bengaluru 560001 (Demo)',
    contact_number: '+91 80 0000 1003 (Demo)',
    available_beds: 11,
    emergency_capacity: 20,
    is_available: true,
    availability_status: 'Available (Simulated)',
  },
  {
    id: 'demo-hosp-manipal',
    name: 'Manipal Hospital (HAL Road)',
    hospital_code: 'DEMO-MPL-04',
    latitude: 12.9592,
    longitude: 77.6499,
    address: '98, HAL Old Airport Rd, Kodihalli, Bengaluru 560017 (Demo)',
    contact_number: '+91 80 0000 1004 (Demo)',
    available_beds: 6,
    emergency_capacity: 18,
    is_available: true,
    availability_status: 'Available (Simulated)',
  },
  {
    id: 'demo-hosp-fortis-cunningham',
    name: 'Fortis Hospital (Cunningham Rd)',
    hospital_code: 'DEMO-FRT-05',
    latitude: 12.9885,
    longitude: 77.5955,
    address: '14, Cunningham Road, Vasanth Nagar, Bengaluru 560052 (Demo)',
    contact_number: '+91 80 0000 1005 (Demo)',
    available_beds: 3,
    emergency_capacity: 12,
    is_available: true,
    availability_status: 'Limited Capacity (Simulated)',
  },
  {
    id: 'demo-hosp-stjohns',
    name: "St. John's Medical College Hospital",
    hospital_code: 'DEMO-STJ-06',
    latitude: 12.9298,
    longitude: 77.6206,
    address: 'Sarjapur Main Rd, Koramangala, Bengaluru 560034 (Demo)',
    contact_number: '+91 80 0000 1006 (Demo)',
    available_beds: 12,
    emergency_capacity: 22,
    is_available: true,
    availability_status: 'Available (Simulated)',
  },
  {
    id: 'demo-hosp-sagar',
    name: 'Sagar Hospital (Jayanagar)',
    hospital_code: 'DEMO-SGR-07',
    latitude: 12.9293,
    longitude: 77.5988,
    address: '44/54, 30th Cross, Tilak Nagar, Jayanagar, Bengaluru 560041 (Demo)',
    contact_number: '+91 80 0000 1007 (Demo)',
    available_beds: 0,
    emergency_capacity: 10,
    is_available: false,
    availability_status: 'Full (Simulated)',
  },
  {
    id: 'demo-hosp-apollo',
    name: 'Apollo Hospital (Bannerghatta Rd)',
    hospital_code: 'DEMO-APL-08',
    latitude: 12.8943,
    longitude: 77.5997,
    address: '154/11, Bannerghatta Main Rd, Bengaluru 560076 (Demo)',
    contact_number: '+91 80 0000 1008 (Demo)',
    available_beds: 8,
    emergency_capacity: 16,
    is_available: true,
    availability_status: 'Available (Simulated)',
  },
  {
    id: 'demo-hosp-narayana',
    name: 'Narayana Health City (Electronic City)',
    hospital_code: 'DEMO-NHC-09',
    latitude: 12.8114,
    longitude: 77.6947,
    address: '258/A, Bommasandra Industrial Area, Hosur Rd, Bengaluru 560099 (Demo)',
    contact_number: '+91 80 0000 1009 (Demo)',
    available_beds: 18,
    emergency_capacity: 30,
    is_available: true,
    availability_status: 'Available (Simulated)',
  },
];

export type DemoSignalLight = 'RED' | 'YELLOW' | 'GREEN';

export interface DemoTrafficSignal {
  id: string;
  name: string;
  normalStatus: string;
  emergencyStatus: string;
  currentLight: DemoSignalLight;
  countdownSeconds: number;
  latitude: number;
  longitude: number;
}

export interface DemoPoliceAlert {
  id: string;
  status: 'CREATED' | 'SENT (SIMULATED)' | 'ACKNOWLEDGED (SIMULATED)';
  corridor: string;
  timestamp: string;
  acknowledgedAt?: string;
}

export interface DemoHospitalNotification {
  id: string;
  status: 'PREPARING' | 'SENT (SIMULATED)' | 'RECEIVED (SIMULATED)';
  timestamp: string;
  acknowledgedAt?: string;
  summary: string;
}

export interface DemoTimelineEvent {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  state: 'done' | 'active' | 'pending';
}

export interface DemoGpsPoint {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: string;
}

export interface DemoEmergencyFormDraft {
  emergencyType: string;
  locationId: string;
  locationDescription: string;
  patientCount: number;
  patientAge: string;
  consciousness: string;
  breathingStatus: string;
  injuries: string;
  severity: IncidentSeverity;
  additionalInfo: string;
}

export interface DemoEmergencyState {
  incidentId: string;
  incidentNumber: string;
  status: 'ACTIVE' | 'CLOSED';
  createdAt: string;
  closedAt?: string;
  emergencyType: string;
  locationId: string;
  locationName: string;
  severity: IncidentSeverity;
  patientCount: number;
  patientAge: number | null;
  consciousness: string;
  breathingStatus: string;
  injuries: string[];
  additionalInfo: string;
  ambulance: {
    vehicleNumber: string;
    vehicleType: string;
    driverName: string;
  };
  demoSpeedKmh: number;
  gpsMode: 'DEMO GPS' | 'LIVE GPS';
  incidentLocation: { latitude: number; longitude: number };
  currentLocation: DemoGpsPoint;
  isTracking: boolean;
  locationHistory: DemoGpsPoint[];
  hospitals: DemoHospital[];
  assignedHospitalId: string;
  route: {
    points: Array<[number, number]>;
    totalDistanceKm: number;
    remainingDistanceKm: number;
    etaMinutes: number;
    initialEtaMinutes: number;
    progress: number; // 0 to 1
    routeSource?: 'GOOGLE_ROUTES' | 'SIMULATED';
  };
  policeAlert: DemoPoliceAlert;
  signals: DemoTrafficSignal[];
  hospitalNotification: DemoHospitalNotification;
  timeline: DemoTimelineEvent[];
}

export const DEMO_STATE_STORAGE_KEY = 'sertos_demo_emergency_state_v1';
export const DEMO_COUNTER_STORAGE_KEY = 'sertos_demo_incident_counter_v1';

export function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const straightKm = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((straightKm * 1.28).toFixed(2));
}

export function estimateEtaMinutes(distanceKm: number, speedKmh = 42): number {
  if (distanceKm <= 0.05) return 1;
  return Math.max(1, Math.round((distanceKm / Math.max(10, speedKmh)) * 60));
}

export function rankHospitals(
  originLat: number,
  originLng: number,
  speedKmh = 42
): DemoHospital[] {
  return DEMO_BENGALURU_HOSPITALS.map((h) => {
    const distance_km = haversineDistanceKm(originLat, originLng, h.latitude, h.longitude);
    const eta_minutes = estimateEtaMinutes(distance_km, speedKmh);
    return { ...h, distance_km, eta_minutes };
  }).sort((a, b) => {
    if (a.is_available !== b.is_available) return a.is_available ? -1 : 1;
    return (a.distance_km ?? 999) - (b.distance_km ?? 999);
  });
}

export function buildSimulatedRoutePoints(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  steps = 24
): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  const dLat = destLat - originLat;
  const dLng = destLng - originLng;
  const curveOffset = Math.min(0.0045, Math.hypot(dLat, dLng) * 0.14);

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const arch = Math.sin(t * Math.PI) * curveOffset;
    const lat = Number((originLat + dLat * t + arch * 0.6).toFixed(6));
    const lng = Number((originLng + dLng * t - arch * 0.4).toFixed(6));
    points.push([lat, lng]);
  }
  return points;
}

export function buildCorridorSignals(routePoints: Array<[number, number]>): DemoTrafficSignal[] {
  const names = [
    'Majestic Junction Signal',
    'Central Corridor Crossing',
    'Hospital Approach Signal',
  ];
  const indices = [
    Math.max(1, Math.floor(routePoints.length * 0.25)),
    Math.max(2, Math.floor(routePoints.length * 0.55)),
    Math.max(3, Math.floor(routePoints.length * 0.85)),
  ];

  return names.map((name, idx) => {
    const pt = routePoints[Math.min(indices[idx], routePoints.length - 1)] || routePoints[0];
    return {
      id: `sig-demo-${idx + 1}`,
      name,
      normalStatus: 'Normal Cycle (Simulated)',
      emergencyStatus: 'Corridor Preemption Ready',
      currentLight: 'RED',
      countdownSeconds: 18 + idx * 7,
      latitude: pt[0],
      longitude: pt[1],
    };
  });
}

export function matchBengaluruLocation(text: string): BengaluruLocation {
  const lower = text.toLowerCase();
  const matched = BENGALURU_LOCATIONS.find((loc) => lower.includes(loc.name.toLowerCase()));
  return matched || BENGALURU_LOCATIONS[0]; // Default to Majestic if unspecified
}

export function extractDemoEmergencyInfo(
  transcript: string,
  prior?: ExtractedEmergencyData | null
): {
  assistant_message: string;
  extracted_emergency_data: ExtractedEmergencyData;
  missing_information: string[];
  needs_confirmation: boolean;
  matchedLocation: BengaluruLocation;
  patientCount: number;
  severity: IncidentSeverity;
} {
  const text = transcript.trim();
  const lower = text.toLowerCase();

  let emergencyType = prior?.emergency_type || '';
  if (/accident|collision|crash|hit|pileup/.test(lower)) emergencyType = 'Road Accident';
  else if (/cardiac|heart|chest pain|arrest/.test(lower)) emergencyType = 'Cardiac Emergency';
  else if (/stroke|seizure|paralysis/.test(lower)) emergencyType = 'Neurological Emergency';
  else if (/fire|burn|smoke/.test(lower)) emergencyType = 'Burn / Fire Trauma';
  else if (/breath|asthma|choking/.test(lower)) emergencyType = 'Respiratory Distress';
  else if (!emergencyType && text.length > 0) emergencyType = 'Medical Emergency';

  const matchedLocation = matchBengaluruLocation(text);
  const hasLocationMention = BENGALURU_LOCATIONS.some((l) => lower.includes(l.name.toLowerCase())) || /near|at |in |road|circle|nagar|city/.test(lower);
  const locationDescription = hasLocationMention
    ? `${matchedLocation.name}, Bengaluru`
    : prior?.location_description || `${matchedLocation.name}, Bengaluru`;

  let patientCount = 1;
  const countMatch = lower.match(/\b(\d+)\s*(?:patient|patients|people|person|injured|victims?)\b/);
  if (countMatch) {
    patientCount = Math.max(1, parseInt(countMatch[1], 10));
  } else if (/\btwo\b/.test(lower)) patientCount = 2;
  else if (/\bthree\b/.test(lower)) patientCount = 3;
  else if (/\bfour\b/.test(lower)) patientCount = 4;

  let age: number | null = prior?.patient_details?.age ?? null;
  const ageMatch = lower.match(/\b(?:age|aged)\s*(\d{1,3})\b|\b(\d{1,3})\s*(?:year|years|yr|yrs)\s*old\b/);
  if (ageMatch) {
    const parsed = parseInt(ageMatch[1] || ageMatch[2], 10);
    if (parsed > 0 && parsed <= 120) age = parsed;
  }

  let consciousness = prior?.consciousness || 'UNKNOWN';
  if (/unconscious|unresponsive|passed out|fainted/.test(lower)) consciousness = 'UNCONSCIOUS';
  else if (/semi[- ]?conscious|drowsy|confused/.test(lower)) consciousness = 'ALTERED';
  else if (/\bconscious\b|\balert\b|\bawake\b/.test(lower)) consciousness = 'CONSCIOUS';

  let breathingStatus = prior?.breathing_status || 'UNKNOWN';
  if (/not breathing|no breathing|stopped breathing|apnea/.test(lower)) breathingStatus = 'NOT_BREATHING';
  else if (/labored|difficulty breathing|shortness of breath|gasping|struggling to breathe/.test(lower)) breathingStatus = 'LABORED';
  else if (/breathing/.test(lower)) breathingStatus = 'NORMAL';

  const injuries = new Set<string>(prior?.reported_injuries || []);
  if (/accident|collision|crash/.test(lower)) injuries.add('Collision trauma');
  if (/bleed|blood|hemorrhage/.test(lower)) injuries.add('Active bleeding');
  if (/fracture|broken|bone/.test(lower)) injuries.add('Suspected fracture');
  if (/head|skull/.test(lower)) injuries.add('Head injury');
  if (/chest/.test(lower)) injuries.add('Chest pain');
  if (/burn/.test(lower)) injuries.add('Burns');
  if (/injured|injury/.test(lower) && injuries.size === 0) injuries.add('Multiple trauma injuries');

  let severity: IncidentSeverity = 'MEDIUM';
  if (consciousness === 'UNCONSCIOUS' || breathingStatus === 'NOT_BREATHING') {
    severity = 'CRITICAL';
  } else if (emergencyType === 'Cardiac Emergency' || breathingStatus === 'LABORED' || patientCount >= 2) {
    severity = 'HIGH';
  }

  const missing: string[] = [];
  if (!emergencyType) missing.push('emergency_type');
  if (consciousness === 'UNKNOWN') missing.push('consciousness');
  if (breathingStatus === 'UNKNOWN') missing.push('breathing_status');

  const needsConfirmation = missing.length === 0;
  const notes = [...(prior?.additional_notes || [])];
  if (text && !notes.includes(text)) notes.push(text);

  const assistantMessage = needsConfirmation
    ? `Understood. ${emergencyType} near ${locationDescription} with ${patientCount} patient${patientCount > 1 ? 's' : ''}. Severity assessed as ${severity}. Please review and confirm emergency dispatch.`
    : `Recorded ${emergencyType} near ${locationDescription}. Please clarify ${missing.join(' and ')} or review details to confirm.`;

  return {
    assistant_message: assistantMessage,
    extracted_emergency_data: {
      emergency_type: emergencyType,
      location_description: locationDescription,
      consciousness,
      breathing_status: breathingStatus,
      reported_injuries: Array.from(injuries),
      additional_notes: notes,
      severity,
      patient_details: {
        name: prior?.patient_details?.name || (patientCount > 1 ? `Primary Patient (${patientCount} total)` : 'Emergency Patient'),
        age,
        gender: prior?.patient_details?.gender || 'UNKNOWN',
        blood_group: prior?.patient_details?.blood_group || null,
      },
    },
    missing_information: missing,
    needs_confirmation: needsConfirmation,
    matchedLocation,
    patientCount,
    severity,
  };
}

export function nextDemoIncidentNumber(): string {
  let nextNum = 1;
  try {
    const raw = window.localStorage.getItem(DEMO_COUNTER_STORAGE_KEY);
    if (raw) nextNum = Math.max(1, parseInt(raw, 10) + 1);
    window.localStorage.setItem(DEMO_COUNTER_STORAGE_KEY, String(nextNum));
  } catch {
    nextNum = Math.floor(Math.random() * 900) + 1;
  }
  return `SRT-2026-${String(nextNum).padStart(3, '0')}`;
}

export function createDemoEmergencyState(
  draft: DemoEmergencyFormDraft,
  driverUsername?: string,
  gpsOverride?: { latitude: number; longitude: number; accuracy: number; gpsMode: 'DEMO GPS' | 'LIVE GPS' }
): DemoEmergencyState {
  const loc = BENGALURU_LOCATIONS.find((l) => l.id === draft.locationId) || BENGALURU_LOCATIONS[0];
  const originLat = gpsOverride?.latitude ?? loc.latitude;
  const originLng = gpsOverride?.longitude ?? loc.longitude;
  const accuracy = gpsOverride?.accuracy ?? 12.0;
  const gpsMode = gpsOverride?.gpsMode ?? 'DEMO GPS';
  const speedKmh = 42;

  const ranked = rankHospitals(originLat, originLng, speedKmh);
  const assigned = ranked.find((h) => h.is_available) || ranked[0];
  const routePoints = buildSimulatedRoutePoints(originLat, originLng, assigned.latitude, assigned.longitude);
  const totalDistanceKm = assigned.distance_km ?? haversineDistanceKm(originLat, originLng, assigned.latitude, assigned.longitude);
  const etaMinutes = assigned.eta_minutes ?? estimateEtaMinutes(totalDistanceKm, speedKmh);
  const nowIso = new Date().toISOString();
  const incidentNumber = nextDemoIncidentNumber();
  const injuriesList = draft.injuries
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const initialGps: DemoGpsPoint = {
    latitude: originLat,
    longitude: originLng,
    accuracy,
    timestamp: nowIso,
  };

  return {
    incidentId: `demo-inc-${Date.now()}`,
    incidentNumber,
    status: 'ACTIVE',
    createdAt: nowIso,
    emergencyType: draft.emergencyType || 'Road Accident',
    locationId: loc.id,
    locationName: draft.locationDescription || `${loc.name}, Bengaluru`,
    severity: draft.severity,
    patientCount: Math.max(1, draft.patientCount || 1),
    patientAge: draft.patientAge ? parseInt(draft.patientAge, 10) || null : null,
    consciousness: draft.consciousness || 'UNKNOWN',
    breathingStatus: draft.breathingStatus || 'UNKNOWN',
    injuries: injuriesList.length ? injuriesList : ['Trauma assessment pending'],
    additionalInfo: draft.additionalInfo || '',
    ambulance: {
      vehicleNumber: 'KA-01-EQ-9110',
      vehicleType: 'Advanced Life Support (ALS)',
      driverName: driverUsername || 'Demo Driver',
    },
    demoSpeedKmh: speedKmh,
    gpsMode,
    incidentLocation: { latitude: originLat, longitude: originLng },
    currentLocation: initialGps,
    isTracking: true,
    locationHistory: [initialGps],
    hospitals: ranked,
    assignedHospitalId: assigned.id,
    route: {
      points: routePoints,
      totalDistanceKm,
      remainingDistanceKm: totalDistanceKm,
      etaMinutes,
      initialEtaMinutes: etaMinutes,
      progress: 0,
      routeSource: 'SIMULATED',
    },
    policeAlert: {
      id: `pol-${Date.now()}`,
      status: 'CREATED',
      corridor: `${loc.corridorHint} → ${assigned.name}`,
      timestamp: nowIso,
    },
    signals: buildCorridorSignals(routePoints),
    hospitalNotification: {
      id: `hnot-${Date.now()}`,
      status: 'PREPARING',
      timestamp: nowIso,
      summary: `${draft.emergencyType} · ${draft.patientCount} patient(s) · ${draft.consciousness} · ETA ${etaMinutes} min`,
    },
    timeline: [
      {
        id: `ev-1-${Date.now()}`,
        title: 'Emergency Incident Created',
        detail: `${incidentNumber} (${draft.severity}) activated`,
        timestamp: nowIso,
        state: 'done',
      },
      {
        id: `ev-2-${Date.now()}`,
        title: `${gpsMode} Active`,
        detail: `${loc.name} (${originLat.toFixed(4)}, ${originLng.toFixed(4)})`,
        timestamp: nowIso,
        state: 'done',
      },
      {
        id: `ev-3-${Date.now()}`,
        title: 'Nearest Hospital Assigned',
        detail: `${assigned.name} (${totalDistanceKm} km · ${etaMinutes} min DEMO ETA)`,
        timestamp: nowIso,
        state: 'active',
      },
    ],
  };
}

export function saveDemoState(state: DemoEmergencyState | null): void {
  try {
    if (!state) {
      window.localStorage.removeItem(DEMO_STATE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(DEMO_STATE_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDemoState(): DemoEmergencyState | null {
  try {
    const raw = window.localStorage.getItem(DEMO_STATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoEmergencyState;
    if (!parsed || !parsed.incidentNumber) return null;
    return parsed;
  } catch {
    return null;
  }
}
