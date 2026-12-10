import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Building2,
  Check,
  ChevronRight,
  Clock3,
  Eye,
  EyeOff,
  Hospital,
  Loader2,
  LocateFixed,
  MapPin,
  Menu,
  Mic,
  Navigation,
  Route,
  Send,
  ShieldCheck,
  Siren,
  UserRound,
  X,
  Zap,
} from 'lucide-react';
import { api, ApiError } from './api';
import { useAuth } from './context/AuthContext';
import { useBackend } from './context/BackendContext';
import type { ExtractedEmergencyData, IncidentSeverity, VoiceConfirmEmergencyResponse } from './types';
import {
  BENGALURU_LOCATIONS,
  DEMO_BENGALURU_HOSPITALS,
  createDemoEmergencyState,
  extractDemoEmergencyInfo,
  loadDemoState,
  matchBengaluruLocation,
  saveDemoState,
  type DemoEmergencyFormDraft,
  type DemoEmergencyState,
} from './demo/demoEngine';
import EmergencyProcessingDashboard from './components/EmergencyProcessingDashboard';
import { DriverDashboard } from './components/DriverDashboard';

type Panel = 'login' | 'hospital' | 'route' | 'tracking' | 'emergency' | null;
type VoiceState = 'idle' | 'listening' | 'processing' | 'activated';

const EMERGENCY_TYPE_OPTIONS = [
  'Medical Emergency',
  'Road Accident',
  'Cardiac Emergency',
  'Fire Emergency',
  'Other',
] as const;

function normalizeEmergencyType(raw?: string | null): string {
  if (!raw) return 'Road Accident';
  if ((EMERGENCY_TYPE_OPTIONS as readonly string[]).includes(raw)) return raw;
  const lower = raw.toLowerCase();
  if (/accident|collision|crash/.test(lower)) return 'Road Accident';
  if (/cardiac|heart/.test(lower)) return 'Cardiac Emergency';
  if (/fire|burn/.test(lower)) return 'Fire Emergency';
  if (/medical|respiratory|neurological/.test(lower)) return 'Medical Emergency';
  return 'Other';
}

const DEFAULT_DRAFT: DemoEmergencyFormDraft = {
  emergencyType: 'Road Accident',
  locationId: BENGALURU_LOCATIONS[0].id,
  locationDescription: `${BENGALURU_LOCATIONS[0].name}, Bengaluru`,
  patientCount: 1,
  patientAge: '',
  consciousness: 'UNKNOWN',
  breathingStatus: 'UNKNOWN',
  injuries: '',
  severity: 'HIGH',
  additionalInfo: '',
};

function App() {
  const { user, isAuthenticated, isDemoSession, isLoading: authLoading, login, loginDemoDriver, logout } = useAuth();
  const { isOnline, demoMode, toggleDemoMode } = useBackend();

  const [panel, setPanel] = useState<Panel>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const loginBusyRef = useRef(false);

  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regBadgeId, setRegBadgeId] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');
  const regBusyRef = useRef(false);

  const [voice, setVoice] = useState<VoiceState>('idle');
  const [selectedHospitalId, setSelectedHospitalId] = useState(DEMO_BENGALURU_HOSPITALS[0].id);
  const [mobileNav, setMobileNav] = useState(false);
  const [activeNav, setActiveNav] = useState('Home');
  const [notice, setNotice] = useState('');

  // Restore active demo state across page refreshes without auto-opening dashboard
  const [demoEmergency, setDemoEmergency] = useState<DemoEmergencyState | null>(() => {
    const saved = loadDemoState();
    return saved && saved.status === 'ACTIVE' ? saved : null;
  });
  const [dashboardOpen, setDashboardOpen] = useState<boolean>(false);
  const [driverDashboardOpen, setDriverDashboardOpen] = useState<boolean>(false);

  // Voice & Extraction State
  const [typedTranscript, setTypedTranscript] = useState('');
  const [lastTranscript, setLastTranscript] = useState('');
  const [showTypedInput, setShowTypedInput] = useState(false);
  const [voiceSessionId, setVoiceSessionId] = useState<string | null>(null);
  const [voiceSessionStatus, setVoiceSessionStatus] = useState<string | null>(null);
  const [agentReply, setAgentReply] = useState('');
  const [extractedData, setExtractedData] = useState<ExtractedEmergencyData | null>(null);
  const [missingInfo, setMissingInfo] = useState<string[]>([]);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [draft, setDraft] = useState<DemoEmergencyFormDraft>(DEFAULT_DRAFT);

  // Confirmation & Backend Emergency State
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const [confirmedEmergency, setConfirmedEmergency] = useState<VoiceConfirmEmergencyResponse | null>(null);
  const [driverLocation, setDriverLocation] = useState<{ latitude: number; longitude: number; accuracy?: number } | null>(null);

  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voiceBusyRef = useRef(false);
  const confirmBusyRef = useRef(false);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    recognitionRef.current?.stop?.();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakMessage = (text?: string) => {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore browser TTS errors
    }
  };

  const applyExtractedToDraft = (
    data: ExtractedEmergencyData,
    rawTranscript: string,
    matchedLocId?: string,
    patientCount?: number,
    severity?: IncidentSeverity
  ) => {
    const loc = matchedLocId
      ? BENGALURU_LOCATIONS.find((l) => l.id === matchedLocId) || BENGALURU_LOCATIONS[0]
      : matchBengaluruLocation(data.location_description || rawTranscript);

    setDraft((prev) => ({
      ...prev,
      emergencyType: normalizeEmergencyType(data.emergency_type || prev.emergencyType),
      locationId: loc.id,
      locationDescription: data.location_description || `${loc.name}, Bengaluru`,
      patientCount: patientCount ?? prev.patientCount,
      patientAge: data.patient_details?.age ? String(data.patient_details.age) : prev.patientAge,
      consciousness: data.consciousness || prev.consciousness,
      breathingStatus: data.breathing_status || prev.breathingStatus,
      injuries: data.reported_injuries?.length ? data.reported_injuries.join(', ') : prev.injuries,
      severity: severity || data.severity || prev.severity,
      additionalInfo: data.additional_notes?.join(' | ') || rawTranscript || prev.additionalInfo,
    }));
  };

  const processTranscript = async (transcript: string) => {
    const clean = transcript.trim();
    if (!clean) {
      setVoice('idle');
      setNotice('No speech detected. Tap the microphone or type details to try again.');
      return;
    }

    setLastTranscript(clean);
    voiceBusyRef.current = true;
    setVoice('processing');
    setNotice(`Heard: "${clean}" — extracting emergency details…`);

    const useBackendVoice = !demoMode && isOnline && isAuthenticated;

    if (useBackendVoice) {
      try {
        let sid = voiceSessionId;
        if (!sid || voiceSessionStatus !== 'ACTIVE') {
          const session = await api.createVoiceSession();
          sid = session.session_id || session.id || null;
          if (!sid) throw new Error('Missing session_id from backend.');
          setVoiceSessionId(sid);
          setVoiceSessionStatus(session.session_status || session.status || 'ACTIVE');
        }

        const turn = await api.sendVoiceTurn(sid, clean);
        if (turn.error?.message) {
          throw new Error(turn.error.message);
        }

        setAgentReply(turn.assistant_message);
        setExtractedData(turn.extracted_emergency_data || null);
        setMissingInfo(turn.missing_information || []);
        setNeedsConfirmation(Boolean(turn.needs_confirmation));
        setVoiceSessionStatus(turn.session_status);

        // Also enrich local draft for editable confirmation UI
        const localEnrich = extractDemoEmergencyInfo(clean, turn.extracted_emergency_data);
        applyExtractedToDraft(
          turn.extracted_emergency_data || localEnrich.extracted_emergency_data,
          clean,
          localEnrich.matchedLocation.id,
          localEnrich.patientCount,
          localEnrich.severity
        );

        const parts = [turn.assistant_message];
        if (turn.missing_information?.length) {
          parts.push(`Missing: ${turn.missing_information.join(', ')}`);
        } else if (turn.needs_confirmation) {
          setConfirmError('');
          setPanel('emergency');
        }
        setNotice(parts.filter(Boolean).join(' · '));
        setVoice('idle');
        speakMessage(turn.assistant_message);
        voiceBusyRef.current = false;
        return;
      } catch (err: unknown) {
        // Automatic fallback to local Demo Mode processing if backend fails
        const reason = err instanceof ApiError ? err.message : 'Backend unavailable';
        setNotice(`${reason} — switched to Demo Mode extraction.`);
      }
    }

    // Demo Mode / Local Fallback Processing
    const demoResult = extractDemoEmergencyInfo(clean, extractedData);
    setAgentReply(demoResult.assistant_message);
    setExtractedData(demoResult.extracted_emergency_data);
    setMissingInfo(demoResult.missing_information);
    setNeedsConfirmation(true); // Always allow user to review & confirm in Demo Mode
    applyExtractedToDraft(
      demoResult.extracted_emergency_data,
      clean,
      demoResult.matchedLocation.id,
      demoResult.patientCount,
      demoResult.severity
    );
    setNotice(demoResult.assistant_message);
    setVoice('idle');
    speakMessage(demoResult.assistant_message);
    setConfirmError('');
    setPanel('emergency');
    voiceBusyRef.current = false;
  };

  const onMic = async () => {
    if (voiceBusyRef.current || voice === 'processing') return;
    if (voice === 'listening') {
      recognitionRef.current?.stop?.();
      setVoice('idle');
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoice('idle');
      setShowTypedInput(true);
      setNotice('Browser speech recognition is unavailable. Type the emergency details below or use Chrome/Edge.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = async (event: any) => {
      const transcript = String(event.results?.[0]?.[0]?.transcript || '').trim();
      await processTranscript(transcript);
    };

    recognition.onerror = (event: any) => {
      voiceBusyRef.current = false;
      setVoice('idle');
      setShowTypedInput(true);
      const errCode = event?.error;
      if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
        setNotice('Microphone permission denied. Allow mic access and retry, or type your emergency below.');
      } else if (errCode === 'no-speech') {
        setNotice('No speech detected. Tap the microphone to retry, or type your emergency below.');
      } else {
        setNotice('Speech recognition error. Retry microphone or type your emergency below.');
      }
    };

    recognition.onend = () => setVoice((current) => (current === 'listening' ? 'idle' : current));

    try {
      setNotice('Listening… Describe the emergency, location, and patient condition.');
      setVoice('listening');
      recognition.start();
    } catch {
      setVoice('idle');
      setShowTypedInput(true);
      setNotice('Could not start speech recognition. Retry or type your emergency below.');
    }
  };

  const handleTypedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (voiceBusyRef.current || voice === 'processing') return;
    const text = typedTranscript.trim();
    if (!text) return;
    setTypedTranscript('');
    await processTranscript(text);
  };

  const openPanel = (next: Panel) => {
    setPanel(next);
    setAuthMode('login');
    setNotice('');
    setLoginError('');
    setRegError('');
    setRegSuccess('');
    setConfirmError('');
  };

  const closePanel = () => {
    setPanel(null);
    setAuthMode('login');
    setLoginError('');
    setRegError('');
    setRegSuccess('');
    setConfirmError('');
  };

  const switchAuthMode = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setLoginError('');
    setRegError('');
    setRegSuccess('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginBusyRef.current || authLoading) return;
    const username = loginUsername.trim();
    if (!username || !loginPassword) {
      setLoginError('Driver ID and password are required.');
      return;
    }

    loginBusyRef.current = true;
    setLoginError('');
    try {
      await login(username, loginPassword);
      setLoginPassword('');
      closePanel();
      setNotice(`Signed in as ${username}.`);
      setDriverDashboardOpen(true);
    } catch (err: unknown) {
      const msg = err instanceof ApiError
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Login failed. Please verify your credentials.';
      setLoginError(msg);
    } finally {
      loginBusyRef.current = false;
    }
  };

  const handleDemoLogin = () => {
    if (loginBusyRef.current || authLoading) return;
    const id = loginUsername.trim() || 'driver_ravi';
    loginDemoDriver(id);
    setLoginPassword('');
    closePanel();
    setNotice(`Signed in as ${id} (Demo Auth Mode).`);
    setDriverDashboardOpen(true);
  };

  const handleLogout = async () => {
    if (loginBusyRef.current || authLoading) return;
    loginBusyRef.current = true;
    try {
      await logout();
      setVoiceSessionId(null);
      setVoiceSessionStatus(null);
      closePanel();
      setNotice('Signed out successfully.');
    } finally {
      loginBusyRef.current = false;
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regBusyRef.current || regLoading) return;

    const username = regUsername.trim();
    const email = regEmail.trim();
    const phone_number = regPhone.trim();
    const badge_or_employee_id = regBadgeId.trim();

    if (!username || !email || !phone_number || !badge_or_employee_id || !regPassword || !regConfirmPassword) {
      setRegError('All fields are required.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegError('Password and Confirm Password do not match.');
      return;
    }

    regBusyRef.current = true;
    setRegLoading(true);
    setRegError('');
    setRegSuccess('');

    try {
      await api.register({
        username,
        email,
        phone_number,
        badge_or_employee_id,
        password: regPassword,
      });

      setRegSuccess(`Account "${username}" created. Awaiting administrative verification before login.`);
      setLoginUsername(username);
      setRegUsername('');
      setRegEmail('');
      setRegPhone('');
      setRegBadgeId('');
      setRegPassword('');
      setRegConfirmPassword('');
    } catch (err: unknown) {
      if (err instanceof ApiError && err.errors) {
        const formatted = Object.entries(err.errors)
          .map(([field, errs]) => `${field}: ${Array.isArray(errs) ? errs.join(', ') : errs}`)
          .join(' | ');
        setRegError(formatted || err.message);
      } else {
        setRegError(err instanceof Error ? err.message : 'Registration failed.');
      }
    } finally {
      regBusyRef.current = false;
      setRegLoading(false);
    }
  };

  const getDevicePosition = (): Promise<GeolocationPosition> =>
    new Promise((resolve, reject) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        reject(new Error('Geolocation unavailable'));
        return;
      }
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 6000,
        maximumAge: 0,
      });
    });

  const handleConfirmEmergency = async () => {
    if (confirmBusyRef.current || confirming) return;

    if (!draft.emergencyType.trim()) {
      setConfirmError('Please select an Emergency Type.');
      return;
    }
    if (!draft.locationId && !draft.locationDescription.trim()) {
      setConfirmError('Please select or confirm the Detected Location.');
      return;
    }

    confirmBusyRef.current = true;
    setConfirming(true);
    setConfirmError('');

    // Attempt real GPS if available, otherwise fall back cleanly to Demo GPS in Demo Mode
    let liveCoords: { latitude: number; longitude: number; accuracy: number } | null = null;
    try {
      const pos = await getDevicePosition();
      liveCoords = {
        latitude: Number(pos.coords.latitude.toFixed(6)),
        longitude: Number(pos.coords.longitude.toFixed(6)),
        accuracy: typeof pos.coords.accuracy === 'number' ? Number(pos.coords.accuracy.toFixed(2)) : 12,
      };
      setDriverLocation(liveCoords);
    } catch {
      liveCoords = null;
    }

    // Backend Mode path (only when explicitly in Backend Mode, online, authenticated, and with real GPS + session)
    if (!demoMode && isOnline && isAuthenticated && voiceSessionId && liveCoords) {
      try {
        const result = await api.confirmVoiceEmergency(voiceSessionId, {
          confirmation: true,
          hospital_id: null,
          latitude: liveCoords.latitude,
          longitude: liveCoords.longitude,
          accuracy: liveCoords.accuracy,
          severity: draft.severity,
        });
        setConfirmedEmergency(result);
        setDemoEmergency(null);
        saveDemoState(null);
        setPanel(null);
        setVoice('activated');
        setNotice(result.message || `Emergency ${result.incident_number} confirmed.`);
        setDashboardOpen(true);
        confirmBusyRef.current = false;
        setConfirming(false);
        return;
      } catch (err: unknown) {
        // Fall through to Demo Mode creation if backend confirmation fails so user is never stuck
        const msg = err instanceof ApiError ? err.message : 'Backend confirmation failed';
        setNotice(`${msg} — launched in Demo Simulation Mode.`);
      }
    }

    // Demo Mode creation (centralized state + localStorage persistence)
    const demoState = createDemoEmergencyState(
      draft,
      user?.username,
      liveCoords
        ? { ...liveCoords, gpsMode: 'LIVE GPS' }
        : undefined
    );
    saveDemoState(demoState);
    setDemoEmergency(demoState);
    setConfirmedEmergency(null);
    setPanel(null);
    setVoice('activated');
    setNotice(`Demo emergency ${demoState.incidentNumber} activated.`);
    setDashboardOpen(true);
    confirmBusyRef.current = false;
    setConfirming(false);
  };

  const resetAllDemo = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    saveDemoState(null);
    setDemoEmergency(null);
    setConfirmedEmergency(null);
    setDriverLocation(null);
    setDashboardOpen(false);
    setVoice('idle');
    setPanel(null);
    setVoiceSessionId(null);
    setVoiceSessionStatus(null);
    setAgentReply('');
    setLastTranscript('');
    setExtractedData(null);
    setMissingInfo([]);
    setNeedsConfirmation(false);
    setConfirmError('');
    setDraft(DEFAULT_DRAFT);
    setNotice('Demo reset. Ready for a new emergency simulation.');
  };

  const returnHome = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setDashboardOpen(false);
    setVoice('idle');
    setPanel(null);
  };

  // Protected Driver Dashboard Guard: prevent unauthenticated access when not in Demo Mode
  useEffect(() => {
    if ((dashboardOpen && !demoMode && !isAuthenticated) || (driverDashboardOpen && !isAuthenticated)) {
      setDashboardOpen(false);
      setDriverDashboardOpen(false);
      setPanel('login');
      setLoginError('Authentication required to access the Driver Dashboard.');
    }
  }, [dashboardOpen, driverDashboardOpen, demoMode, isAuthenticated]);

  if (driverDashboardOpen) {
    if (!isAuthenticated) {
      return null;
    }
    return (
      <DriverDashboard
        onBackToAccount={() => {
          setDriverDashboardOpen(false);
          setPanel('login');
        }}
        onLogout={async () => {
          await handleLogout();
          setDriverDashboardOpen(false);
        }}
      />
    );
  }

  if (dashboardOpen) {
    if (!demoMode && !isAuthenticated) {
      return null;
    }
    return (
      <EmergencyProcessingDashboard
        onEnd={returnHome}
        onHome={returnHome}
        onResetDemo={resetAllDemo}
        emergency={confirmedEmergency}
        initialLocation={driverLocation}
        demoState={demoEmergency}
        onDemoStateChange={(next) => {
          setDemoEmergency(next);
          saveDemoState(next);
        }}
      />
    );
  }

  const selectedBengaluruLoc = BENGALURU_LOCATIONS.find((l) => l.id === draft.locationId) || BENGALURU_LOCATIONS[0];
  const preferredHospital = DEMO_BENGALURU_HOSPITALS.find((h) => h.id === selectedHospitalId) || DEMO_BENGALURU_HOSPITALS[0];

  return <main className="home" id="home">
    <div className="scene" aria-hidden="true" />
    <div className="scene-shade" aria-hidden="true" />
    <header className="topbar">
      <a className="brand" href="#home" aria-label="SERTOS home">
        <div className="brand-mark"><Activity size={47} strokeWidth={1.65} /></div>
        <div className="brand-words"><strong>SERTOS</strong><span>Smart Emergency Response &amp; Traffic Optimization System</span></div>
      </a>
      <button className="nav-toggle" aria-label="Toggle navigation" onClick={() => setMobileNav(!mobileNav)}><Menu /></button>
      <nav className={mobileNav ? 'nav-links open' : 'nav-links'}>
        {[['Home', '#home'], ['Features', '#features'], ['How it Works', '#how-it-works'], ['About', '#about']].map(([label, href]) => (
          <a key={label} className={activeNav === label ? 'active' : ''} href={href} onClick={() => { setActiveNav(label); setMobileNav(false); }}>{label}</a>
        ))}
      </nav>
      <button className="login-button" onClick={() => openPanel('login')}>
        <UserRound size={22} strokeWidth={1.7} />
        <span>{isAuthenticated && user ? user.username : 'Login'}</span>
      </button>
    </header>

    <section className="hero-copy" id="about">
      <p className="eyebrow"><span className="eyebrow-dot" /> EMERGENCY RESPONSE, REIMAGINED</p>
      <h1>Clear Roads.<br /><em>Save Lives.</em></h1>
      <div className="title-rule" />
      <p className="intro">An intelligent emergency corridor system that gives ambulances a faster, safer, and uninterrupted journey to the hospital.</p>
      <a className="learn-link" href="#features">Discover SERTOS <ChevronRight size={15} /></a>
    </section>

    <section className="voice-hub" id="how-it-works">
      <div className={`wave wave-left ${voice === 'listening' ? 'live' : ''}`} aria-hidden="true">{Array.from({ length: 29 }, (_, i) => <i key={i} style={{ '--bar': `${7 + Math.abs(Math.sin(i * 1.6)) * 38}px`, '--delay': `${i * 22}ms` } as React.CSSProperties} />)}</div>
      <button className={`mic-button ${voice}`} onClick={onMic} aria-label={voice === 'listening' ? 'Stop listening' : 'Speak emergency'}>
        <span className="mic-halo" />{voice === 'processing' ? <span className="processing-ring" /> : <Mic size={42} strokeWidth={2.1} />}
      </button>
      <div className={`wave wave-right ${voice === 'listening' ? 'live' : ''}`} aria-hidden="true">{Array.from({ length: 29 }, (_, i) => <i key={i} style={{ '--bar': `${7 + Math.abs(Math.sin(i * 1.6)) * 38}px`, '--delay': `${i * 22}ms` } as React.CSSProperties} />)}</div>
      <h2>{voice === 'listening' ? 'Listening…' : voice === 'processing' ? 'Processing Emergency' : needsConfirmation ? 'Ready for Confirmation' : 'Speak Emergency'}</h2>
      <p>{voice === 'listening' ? 'Speak clearly: location, patient count, consciousness & breathing' : voice === 'processing' ? 'Extracting emergency details…' : agentReply || 'Activate emergency response with your voice or type below'}</p>

      {notice && (
        <div className="voice-notice" role="status" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
          <span>{lastTranscript && voice === 'idle' ? `"${lastTranscript}" → ` : ''}{notice}</span>
          {missingInfo.length > 0 && voice === 'idle' && (
            <button type="button" onClick={onMic}>Retry Mic</button>
          )}
          {needsConfirmation && (
            <button type="button" onClick={() => { setConfirmError(''); setPanel('emergency'); }}>
              Review &amp; Confirm
            </button>
          )}
          {(demoEmergency?.status === 'ACTIVE' || (confirmedEmergency && confirmedEmergency.status !== 'CLOSED' && confirmedEmergency.status !== 'CANCELLED')) && (
            <button type="button" onClick={() => setDashboardOpen(true)}>
              Resume Emergency ({demoEmergency ? demoEmergency.incidentNumber : confirmedEmergency?.incident_number})
            </button>
          )}
          <button type="button" onClick={() => setShowTypedInput((v) => !v)}>
            {showTypedInput ? 'Hide Text Input' : 'Type Instead'}
          </button>
        </div>
      )}

      {!notice && (
        <div className="voice-notice" style={{ marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          <span>{demoMode ? 'Demo Mode active (no login required)' : 'Backend Mode active'}</span>
          {(demoEmergency?.status === 'ACTIVE' || (confirmedEmergency && confirmedEmergency.status !== 'CLOSED' && confirmedEmergency.status !== 'CANCELLED')) && (
            <button type="button" onClick={() => setDashboardOpen(true)}>
              Resume Emergency ({demoEmergency ? demoEmergency.incidentNumber : confirmedEmergency?.incident_number})
            </button>
          )}
          <button type="button" onClick={() => setShowTypedInput((v) => !v)}>
            {showTypedInput ? 'Hide Text Input' : 'Type Emergency'}
          </button>
        </div>
      )}

      {showTypedInput && (
        <form onSubmit={handleTypedSubmit} style={{ display: 'flex', gap: 8, marginTop: 10, width: 'min(520px, 90vw)' }}>
          <input
            value={typedTranscript}
            onChange={(e) => setTypedTranscript(e.target.value)}
            placeholder="e.g. Road accident near Majestic. Two patients. One unconscious but breathing."
            style={{
              flex: 1,
              height: 40,
              padding: '0 12px',
              borderRadius: 10,
              border: '1px solid rgba(48, 230, 161, 0.35)',
              background: 'rgba(3, 19, 25, 0.85)',
              color: '#fff',
              fontSize: 12,
            }}
          />
          <button
            type="submit"
            disabled={voice === 'processing'}
            style={{
              height: 40,
              padding: '0 14px',
              borderRadius: 10,
              border: '1px solid #30e6a1',
              background: 'rgba(16, 185, 129, 0.25)',
              color: '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Send size={14} /> Send
          </button>
        </form>
      )}
    </section>

    <div className="scene-caption"><span className="caption-line" />A CLEARER PATH WHEN EVERY SECOND COUNTS</div>

    <section className="actions" id="features" aria-label="Driver actions">
      <button className="action-button" onClick={() => openPanel('hospital')}><Building2 size={24} /><span>Select Hospital</span></button>
      <button className="action-button" onClick={() => openPanel('route')}><Route size={24} /><span>Plan Route</span></button>
      <button className="action-button primary" onClick={() => openPanel('emergency')}><Zap size={25} fill="currentColor" /><span>Start Emergency</span></button>
      <button className="action-button" onClick={() => openPanel('tracking')}><MapPin size={24} fill="currentColor" /><span>Live Tracking</span></button>
    </section>

    <footer className="bottom-meta">
      <span>
        <span className="online-dot" style={!isOnline ? { background: '#f59e0b', boxShadow: '0 0 8px #f59e0b' } : undefined} />
        {isOnline ? 'BACKEND CONNECTED' : 'BACKEND OFFLINE'}
      </span>
      <span className="meta-divider" />
      <button
        type="button"
        onClick={toggleDemoMode}
        style={{ background: 'none', border: 0, color: demoMode ? '#30e6a1' : '#cbd5e1', cursor: 'pointer', font: 'inherit', padding: 0, textDecoration: 'underline' }}
      >
        {demoMode ? 'DEMO MODE (ACTIVE) · Switch to Backend' : isOnline ? 'BACKEND MODE · Switch to Demo Mode' : 'Backend unavailable — Switch to Demo Mode'}
      </button>
    </footer>

    {panel && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) closePanel(); }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header className="modal-head">
          <div className="modal-symbol">
            {panel === 'hospital' ? <Hospital /> : panel === 'route' ? <Route /> : panel === 'tracking' ? <LocateFixed /> : panel === 'emergency' ? <Siren /> : <ShieldCheck />}
          </div>
          <div>
            <span className="modal-kicker">SERTOS DRIVER PORTAL · {demoMode ? 'DEMO MODE' : 'BACKEND MODE'}</span>
            <h2 id="modal-title">
              {panel === 'hospital' ? 'Bengaluru Demo Hospitals' : panel === 'route' ? 'Simulated Route Preview' : panel === 'tracking' ? 'Demo GPS Location' : panel === 'emergency' ? 'Confirm Emergency Dispatch' : isAuthenticated ? 'Driver account' : authMode === 'register' ? 'Create account' : 'Driver login'}
            </h2>
          </div>
          <button className="close-button" onClick={closePanel} aria-label="Close"><X size={20} /></button>
        </header>

        {panel === 'hospital' && (
          <div className="modal-body" style={{ maxHeight: '65vh', overflowY: 'auto' }}>
            <p className="modal-description">Simulated Bengaluru hospital network. During emergency confirmation, SERTOS auto-assigns the nearest available facility.</p>
            <div className="hospital-list">
              {DEMO_BENGALURU_HOSPITALS.map((hospital) => (
                <button
                  key={hospital.id}
                  className={`hospital-option ${selectedHospitalId === hospital.id ? 'selected' : ''}`}
                  onClick={() => setSelectedHospitalId(hospital.id)}
                >
                  <span className="hospital-icon"><Hospital size={19} /></span>
                  <span className="hospital-copy">
                    <strong>{hospital.name}</strong>
                    <small>{hospital.availability_status} · {hospital.available_beds} beds (sim)</small>
                  </span>
                  <span className="hospital-eta">{hospital.hospital_code}<small>demo</small></span>
                  {selectedHospitalId === hospital.id && <Check size={17} className="check" />}
                </button>
              ))}
            </div>
            <button className="modal-cta" onClick={closePanel}>Done <ChevronRight size={17} /></button>
          </div>
        )}

        {panel === 'route' && (
          <div className="modal-body">
            <p className="modal-description">Simulated corridor preview from {selectedBengaluruLoc.name} to {preferredHospital.name}.</p>
            <div className="route-map">
              <div className="map-grid" />
              <div className="route-line" />
              <span className="map-pin start"><Navigation size={16} fill="currentColor" /></span>
              <span className="map-pin end"><Hospital size={16} /></span>
              <span className="map-label label-start">{selectedBengaluruLoc.name.toUpperCase()}</span>
              <span className="map-label label-end">{preferredHospital.hospital_code}</span>
              <div className="map-chip"><Clock3 size={14} /> SIMULATED ROUTE</div>
            </div>
            <div className="route-summary">
              <span><small>CORRIDOR</small><strong>{selectedBengaluruLoc.corridorHint}</strong></span>
              <span><small>STATUS</small><strong className="green-text">Demo Ready</strong></span>
            </div>
            <button className="modal-cta" onClick={closePanel}>Close <ChevronRight size={17} /></button>
          </div>
        )}

        {panel === 'tracking' && (
          <div className="modal-body">
            <p className="modal-description">Select a Bengaluru demo area for simulated GPS coordinates.</p>
            <div className="login-form" style={{ marginBottom: 12 }}>
              <label>
                Demo Area (Bengaluru)
                <select
                  value={draft.locationId}
                  onChange={(e) => {
                    const loc = BENGALURU_LOCATIONS.find((l) => l.id === e.target.value) || BENGALURU_LOCATIONS[0];
                    setDraft((prev) => ({ ...prev, locationId: loc.id, locationDescription: `${loc.name}, Bengaluru` }));
                  }}
                  style={{ height: 40, borderRadius: 10, padding: '0 10px', background: '#031319', color: '#fff', border: '1px solid rgba(195,226,210,0.2)' }}
                >
                  {BENGALURU_LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id}>{loc.name} ({loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)})</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="tracking-map">
              <div className="map-grid" />
              <div className="track-pulse"><span /></div>
              <div className="tracking-label"><span className="online-dot" /> DEMO GPS READY</div>
              <div className="tracking-coords">{selectedBengaluruLoc.latitude.toFixed(4)}° N&nbsp; {selectedBengaluruLoc.longitude.toFixed(4)}° E</div>
            </div>
            <button className="modal-cta" onClick={closePanel}>Use Location <Check size={17} /></button>
          </div>
        )}

        {panel === 'emergency' && (
          <div className="modal-body login-form">
            <div className="emergency-status">
              <span className="status-icon"><Check size={22} /></span>
              <div>
                <strong>Confirm Emergency</strong>
                <p>{agentReply || 'Verify the emergency type and location to activate dispatch.'}</p>
              </div>
            </div>

            <label>
              Emergency Type
              <select
                required
                value={draft.emergencyType}
                onChange={(e) => { setDraft({ ...draft, emergencyType: e.target.value }); if (confirmError) setConfirmError(''); }}
                style={{ height: 42, borderRadius: 11, padding: '0 12px', background: '#0313199c', color: '#fff', border: '1px solid #c3e2d226', fontSize: 12 }}
              >
                {EMERGENCY_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt} style={{ background: '#031319', color: '#fff' }}>{opt}</option>
                ))}
              </select>
            </label>

            <label>
              Detected Location
              <select
                required
                value={draft.locationId}
                onChange={(e) => {
                  const loc = BENGALURU_LOCATIONS.find((l) => l.id === e.target.value) || BENGALURU_LOCATIONS[0];
                  setDraft({ ...draft, locationId: loc.id, locationDescription: `${loc.name}, Bengaluru` });
                  if (confirmError) setConfirmError('');
                }}
                style={{ height: 42, borderRadius: 11, padding: '0 12px', background: '#0313199c', color: '#fff', border: '1px solid #c3e2d226', fontSize: 12 }}
              >
                {BENGALURU_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.id} style={{ background: '#031319', color: '#fff' }}>{loc.name}, Bengaluru</option>
                ))}
              </select>
            </label>

            {confirmError && <p className="login-hint" role="alert" style={{ color: '#f87171', marginTop: 8 }}>{confirmError}</p>}

            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button
                type="button"
                onClick={closePanel}
                style={{
                  flex: 1,
                  height: 44,
                  borderRadius: 12,
                  border: '1px solid rgba(195,226,210,0.25)',
                  background: 'transparent',
                  color: '#cbd5e1',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Cancel
              </button>
              <button className="modal-cta" type="button" onClick={handleConfirmEmergency} disabled={confirming} style={{ flex: 2, marginTop: 0 }}>
                {confirming ? 'Activating Emergency…' : 'Confirm Emergency'} <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}

        {panel === 'login' && (isAuthenticated && user ? (
          <div className="modal-body login-form">
            <p className="modal-description">
              {isDemoSession ? 'Demo Driver session active (for presentation only).' : 'Authenticated SERTOS session active.'}
            </p>
            <div className="route-summary">
              <span><small>DRIVER</small><strong>{user.username}</strong></span>
              <span><small>BADGE / ROLE</small><strong className="green-text">{user.badge_or_employee_id || user.role}</strong></span>
            </div>
            <button className="modal-cta" type="button" onClick={() => { closePanel(); setDriverDashboardOpen(true); }}>
              Open Driver Dashboard <ChevronRight size={17} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={authLoading}
              style={{
                width: '100%',
                height: 42,
                marginTop: 10,
                borderRadius: 12,
                border: '1px solid rgba(248, 113, 113, 0.35)',
                background: 'rgba(127, 29, 29, 0.25)',
                color: '#fca5a5',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              {authLoading ? 'Signing out…' : 'Logout'}
            </button>
            <p className="login-hint">{isDemoSession ? 'Demo session · Not production-authenticated' : user.is_verified ? 'Verified account · JWT active' : 'Verification pending'}</p>
          </div>
        ) : authMode === 'register' ? (
          <form className="modal-body login-form" onSubmit={handleRegisterSubmit} style={{ maxHeight: '68vh', overflowY: 'auto' }}>
            <p className="modal-description">Register a new SERTOS ambulance driver account.</p>
            <label>Username<input required value={regUsername} onChange={(e) => setRegUsername(e.target.value)} placeholder="Choose a username" autoComplete="username" disabled={regLoading} /></label>
            <label>Email<input required type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="driver@example.com" autoComplete="email" disabled={regLoading} /></label>
            <label>Phone Number<input required type="tel" value={regPhone} onChange={(e) => setRegPhone(e.target.value)} placeholder="+91 98765 43210" autoComplete="tel" disabled={regLoading} /></label>
            <label>Badge / Employee ID<input required value={regBadgeId} onChange={(e) => setRegBadgeId(e.target.value)} placeholder="e.g. EMP-042" disabled={regLoading} /></label>
            <label>
              Password
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input required type={showRegPassword ? 'text' : 'password'} value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Create a strong password" autoComplete="new-password" disabled={regLoading} style={{ width: '100%', paddingRight: 38 }} />
                <button type="button" onClick={() => setShowRegPassword((v) => !v)} aria-label={showRegPassword ? 'Hide password' : 'Show password'} style={{ position: 'absolute', right: 10, background: 'none', border: 0, color: '#9fb4ac', cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 2 }}>
                  {showRegPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            <label>
              Confirm Password
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input required type={showRegConfirmPassword ? 'text' : 'password'} value={regConfirmPassword} onChange={(e) => setRegConfirmPassword(e.target.value)} placeholder="Re-enter your password" autoComplete="new-password" disabled={regLoading} style={{ width: '100%', paddingRight: 38 }} />
                <button type="button" onClick={() => setShowRegConfirmPassword((v) => !v)} aria-label={showRegConfirmPassword ? 'Hide confirm password' : 'Show confirm password'} style={{ position: 'absolute', right: 10, background: 'none', border: 0, color: '#9fb4ac', cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 2 }}>
                  {showRegConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            {regError && <p className="login-hint" role="alert" style={{ color: '#f87171', marginTop: 10 }}>{regError}</p>}
            {regSuccess && <p className="login-hint" role="status" style={{ color: '#30e6a1', marginTop: 10 }}>{regSuccess}</p>}
            <button className="modal-cta" type="submit" disabled={regLoading}>
              {regLoading ? 'Creating Account…' : 'Register'} <ChevronRight size={17} />
            </button>
            <p className="login-hint">
              Already have an account?{' '}
              <button type="button" onClick={() => switchAuthMode('login')} style={{ background: 'none', border: 0, color: '#30e6a1', cursor: 'pointer', textDecoration: 'underline', padding: 0, font: 'inherit' }}>
                Login
              </button>
            </p>
          </form>
        ) : (
          <form className="modal-body login-form" noValidate onSubmit={handleLoginSubmit}>
            <p className="modal-description">Sign in to your SERTOS driver account.</p>
            <label>Driver ID<input required value={loginUsername} onChange={(e) => { setLoginUsername(e.target.value); if (loginError) setLoginError(''); }} placeholder="Enter your driver ID" autoComplete="username" disabled={authLoading} /></label>
            <label>Password<input required type="password" value={loginPassword} onChange={(e) => { setLoginPassword(e.target.value); if (loginError) setLoginError(''); }} placeholder="Enter your password" autoComplete="current-password" disabled={authLoading} /></label>
            {loginError && <p className="login-hint" role="alert" style={{ color: '#f87171', marginTop: 10 }}>{loginError}</p>}
            <button className="modal-cta" type="submit" disabled={authLoading}>
              {authLoading ? <><Loader2 size={17} style={{ animation: 'spin 0.9s linear infinite' }} /> Signing in…</> : <>Sign in <ChevronRight size={17} /></>}
            </button>
            {demoMode && (
              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={authLoading}
                style={{
                  width: '100%',
                  height: 38,
                  marginTop: 8,
                  borderRadius: 10,
                  border: '1px solid rgba(48, 230, 161, 0.35)',
                  background: 'rgba(16, 185, 129, 0.12)',
                  color: '#6ee7b7',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                Demo Driver Login (Presentation Mode)
              </button>
            )}
            <p className="login-hint">
              New driver?{' '}
              <button type="button" onClick={() => switchAuthMode('register')} style={{ background: 'none', border: 0, color: '#30e6a1', cursor: 'pointer', textDecoration: 'underline', padding: 0, font: 'inherit' }}>
                Create Account
              </button>
            </p>
          </form>
        ))}
      </section>
    </div>}
  </main>;
}

export default App;
