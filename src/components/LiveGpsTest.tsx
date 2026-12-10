import { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function LiveGpsTest() {
  const { user, isAuthenticated } = useAuth();
  const [tracking, setTracking] = useState(false);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number; accuracy: number } | null>(null);
  const [status, setStatus] = useState('Ready to capture GPS');
  const watchId = useRef<number | null>(null);

  const stopTracking = () => {
    if (watchId.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    setTracking(false);
    setStatus('GPS tracking stopped');
  };

  const startTracking = () => {
    if (!isAuthenticated) {
      setStatus('Please log in to SERTOS first.');
      return;
    }

    if (!navigator.geolocation) {
      setStatus('Geolocation is not supported by this browser.');
      return;
    }

    if (!window.isSecureContext) {
      setStatus('GPS requires HTTPS or localhost.');
      return;
    }

    setCoords(null);
    setStatus('Waiting for GPS signal...');
    setTracking(true);

    watchId.current = navigator.geolocation.watchPosition(
      (position) => {
        setCoords({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        setStatus('GPS location captured locally — not uploaded');
      },
      (error) => {
        setTracking(false);
        const messages: Record<number, string> = {
          1: 'Location permission denied. Allow location access in browser settings.',
          2: 'GPS position unavailable. Check device location services.',
          3: 'GPS request timed out. Try again.',
        };
        setStatus(messages[error.code] || error.message);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 15000,
      }
    );
  };

  return (
    <div style={{
      maxWidth: 480,
      margin: '24px auto',
      padding: 24,
      fontFamily: 'Arial, sans-serif',
      border: '1px solid #374151',
      borderRadius: 16,
      background: '#111827',
      color: '#f9fafb'
    }}>
      <h2>SERTOS Live GPS Test</h2>
      <p>Logged in as: <strong>{user?.username || 'Not logged in'}</strong></p>

      <div style={{
        background: '#064e3b',
        color: '#a7f3d0',
        padding: 12,
        borderRadius: 10,
        marginBottom: 16,
        fontSize: 14
      }}>
        ?? Capture-only mode. Your location is not uploaded to the backend.
      </div>

      {!tracking ? (
        <button onClick={startTracking} style={{
          padding: '12px 20px',
          cursor: 'pointer',
          background: '#10b981',
          color: '#06281d',
          border: 'none',
          borderRadius: 8,
          fontWeight: 'bold'
        }}>
          Start GPS Capture
        </button>
      ) : (
        <button onClick={stopTracking} style={{
          padding: '12px 20px',
          cursor: 'pointer',
          background: '#dc2626',
          color: 'white',
          border: 'none',
          borderRadius: 8
        }}>
          Stop GPS
        </button>
      )}

      <div style={{
        marginTop: 20,
        padding: 14,
        background: '#1f2937',
        color: '#f9fafb',
        borderRadius: 10
      }}>
        <strong>Status:</strong>
        <p>{status}</p>
        {coords && (
          <>
            <p><strong>Latitude:</strong> {coords.latitude.toFixed(6)}</p>
            <p><strong>Longitude:</strong> {coords.longitude.toFixed(6)}</p>
            <p><strong>Accuracy:</strong> ±{coords.accuracy.toFixed(1)} meters</p>
          </>
        )}
      </div>
    </div>
  );
}
