/**
 * Google Maps JavaScript API Loader & Google Routes API v2 Client
 */

const ROUTES_ENDPOINT = 'https://routes.googleapis.com/directions/v2:computeRoutes';

let mapsLoadPromise: Promise<any> | null = null;

export function getGoogleMapsApiKey(): string {
  const key = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  if (!key || key === 'YOUR_KEY_HERE') return '';
  return key;
}

export function loadGoogleMapsScript(): Promise<any> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Maps can only load in a browser environment.'));
  }

  const win = window as any;
  if (win.google?.maps) {
    return Promise.resolve(win.google.maps);
  }

  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) {
    return Promise.reject(
      new Error('Google Maps API key is not configured. Set VITE_GOOGLE_MAPS_API_KEY in .env and restart the dev server.')
    );
  }

  if (mapsLoadPromise) return mapsLoadPromise;

  mapsLoadPromise = new Promise((resolve, reject) => {
    const prevAuthFailure = win.gm_authFailure;
    win.gm_authFailure = () => {
      mapsLoadPromise = null;
      if (typeof prevAuthFailure === 'function') prevAuthFailure();
      reject(new Error('Google Maps authentication failed. Verify VITE_GOOGLE_MAPS_API_KEY and enabled APIs in Google Cloud Console.'));
    };

    const existing = document.querySelector('script[data-sertos-gmaps="true"]') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => {
        if (win.google?.maps) resolve(win.google.maps);
        else reject(new Error('Google Maps script loaded without google.maps object.'));
      });
      existing.addEventListener('error', () => {
        mapsLoadPromise = null;
        reject(new Error('Failed to load Google Maps JavaScript API script.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.setAttribute('data-sertos-gmaps', 'true');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=geometry`;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      if (win.google?.maps) {
        resolve(win.google.maps);
      } else {
        mapsLoadPromise = null;
        reject(new Error('Google Maps loaded, but google.maps is unavailable.'));
      }
    };

    script.onerror = () => {
      mapsLoadPromise = null;
      reject(new Error('Network error while loading Google Maps JavaScript API.'));
    };

    document.head.appendChild(script);
  });

  return mapsLoadPromise;
}

export function decodeGooglePolyline(encoded: string): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index < encoded.length);
    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index < encoded.length);
    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}

export interface GoogleRouteResult {
  distanceMeters: number;
  distanceKm: number;
  durationSeconds: number;
  durationMinutes: number;
  encodedPolyline: string;
  points: Array<[number, number]>;
}

export async function computeGoogleRoute(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): Promise<GoogleRouteResult> {
  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) {
    throw new Error('VITE_GOOGLE_MAPS_API_KEY is not configured in .env.');
  }

  const response = await fetch(ROUTES_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline',
    },
    body: JSON.stringify({
      origin: {
        location: {
          latLng: { latitude: originLat, longitude: originLng },
        },
      },
      destination: {
        location: {
          latLng: { latitude: destLat, longitude: destLng },
        },
      },
      travelMode: 'DRIVE',
      routingPreference: 'TRAFFIC_AWARE',
    }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const errMsg = payload?.error?.message || `Google Routes API error (HTTP ${response.status})`;
    throw new Error(errMsg);
  }

  const route = payload?.routes?.[0];
  if (!route) {
    throw new Error('Google Routes API returned no driving routes between these coordinates.');
  }

  const distanceMeters = Number(route.distanceMeters || 0);
  const durationRaw = String(route.duration || '0s');
  const durationSeconds = parseInt(durationRaw.replace(/[^0-9]/g, ''), 10) || 0;
  const encodedPolyline = String(route.polyline?.encodedPolyline || '');
  const points = encodedPolyline ? decodeGooglePolyline(encodedPolyline) : [];

  return {
    distanceMeters,
    distanceKm: Number((distanceMeters / 1000).toFixed(2)),
    durationSeconds,
    durationMinutes: Math.max(1, Math.ceil(durationSeconds / 60)),
    encodedPolyline,
    points,
  };
}
