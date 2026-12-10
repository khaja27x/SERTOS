import React, { useEffect, useRef, useState } from 'react';
import { loadGoogleMapsScript } from '../services/googleMaps';

export interface MapHospitalMarker {
  id: string;
  name: string;
  lat: number;
  lng: number;
  available_beds?: number;
  is_available?: boolean;
  isAssigned?: boolean;
}

interface MapViewProps {
  ambulancePos?: { lat: number; lng: number; vehicleNumber?: string };
  hospitalPos?: { lat: number; lng: number; name?: string };
  originPos?: { lat: number; lng: number; label?: string };
  polylinePoints?: Array<[number, number]>;
  signals?: Array<{ id: string; lat: number; lng: number; name: string; light: 'RED' | 'YELLOW' | 'GREEN' }>;
  hospitals?: MapHospitalMarker[];
  onSelectHospital?: (hospitalId: string) => void;
  height?: string;
  zoom?: number;
}

const SERTOS_DARK_MAP_STYLES = [
  { elementType: 'geometry', stylers: [{ color: '#071b18' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#071b18' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#7ea89d' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#a7f3d0' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#6b9086' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#0b2923' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#10352e' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#0a241f' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#164d42' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#10b981' }, { lightness: -55 }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#041016' }] },
];

export const MapView: React.FC<MapViewProps> = ({
  ambulancePos,
  hospitalPos,
  originPos,
  polylinePoints,
  signals,
  hospitals,
  onSelectHospital,
  height = '440px',
  zoom = 13,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const gmapsRef = useRef<any>(null);
  const ambulanceMarkerRef = useRef<any>(null);
  const overlaysRef = useRef<any[]>([]);
  const signalMarkersRef = useRef<Record<string, any>>({});
  const onSelectHospitalRef = useRef(onSelectHospital);
  onSelectHospitalRef.current = onSelectHospital;
  const lastFitKeyRef = useRef<string>('');

  const [mapState, setMapState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [mapError, setMapError] = useState('');

  // Initialize Google Map once
  useEffect(() => {
    let cancelled = false;
    setMapState('loading');
    setMapError('');

    loadGoogleMapsScript()
      .then((gmaps) => {
        if (cancelled || !containerRef.current) return;
        gmapsRef.current = gmaps;

        if (!mapRef.current) {
          const center = ambulancePos
            ? { lat: ambulancePos.lat, lng: ambulancePos.lng }
            : hospitalPos
              ? { lat: hospitalPos.lat, lng: hospitalPos.lng }
              : { lat: 12.9716, lng: 77.5946 };

          mapRef.current = new gmaps.Map(containerRef.current, {
            center,
            zoom,
            styles: SERTOS_DARK_MAP_STYLES,
            gestureHandling: 'cooperative',
            zoomControl: true,
            mapTypeControl: true,
            streetViewControl: false,
            fullscreenControl: true,
          });
        }
        setMapState('ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setMapState('error');
        setMapError(err instanceof Error ? err.message : 'Failed to load Google Maps.');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Update Ambulance Marker smoothly on every GPS tick
  useEffect(() => {
    const gmaps = gmapsRef.current;
    const map = mapRef.current;
    if (mapState !== 'ready' || !gmaps || !map) return;

    if (!ambulancePos || Number.isNaN(ambulancePos.lat) || Number.isNaN(ambulancePos.lng)) {
      if (ambulanceMarkerRef.current) {
        ambulanceMarkerRef.current.setMap(null);
        ambulanceMarkerRef.current = null;
      }
      return;
    }

    const pos = { lat: ambulancePos.lat, lng: ambulancePos.lng };
    if (!ambulanceMarkerRef.current) {
      ambulanceMarkerRef.current = new gmaps.Marker({
        position: pos,
        map,
        title: `Ambulance ${ambulancePos.vehicleNumber || ''}`,
        zIndex: 100,
        label: {
          text: '🚑',
          fontSize: '18px',
        },
        icon: {
          path: gmaps.SymbolPath.CIRCLE,
          scale: 16,
          fillColor: '#ef4444',
          fillOpacity: 0.95,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
      });
    } else {
      ambulanceMarkerRef.current.setPosition(pos);
    }
  }, [mapState, ambulancePos?.lat, ambulancePos?.lng, ambulancePos?.vehicleNumber]);

  // Update Route Polyline, Incident, Hospital, and Signal Overlays
  useEffect(() => {
    const gmaps = gmapsRef.current;
    const map = mapRef.current;
    if (mapState !== 'ready' || !gmaps || !map) return;

    overlaysRef.current.forEach((item) => item.setMap(null));
    overlaysRef.current = [];

    const bounds = new gmaps.LatLngBounds();
    let hasBounds = false;

    const extend = (lat: number, lng: number) => {
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        bounds.extend({ lat, lng });
        hasBounds = true;
      }
    };

    if (ambulancePos) extend(ambulancePos.lat, ambulancePos.lng);

    // 1. Incident Origin Marker
    if (originPos && !Number.isNaN(originPos.lat) && !Number.isNaN(originPos.lng)) {
      const originMarker = new gmaps.Marker({
        position: { lat: originPos.lat, lng: originPos.lng },
        map,
        title: `Incident: ${originPos.label || 'Emergency Scene'}`,
        zIndex: 60,
        icon: {
          path: gmaps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: '#f59e0b',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
      });
      overlaysRef.current.push(originMarker);
      extend(originPos.lat, originPos.lng);
    }

    // 2. Hospitals (Selected + Alternatives)
    if (hospitals && hospitals.length > 0) {
      hospitals.forEach((h) => {
        const isAssigned = Boolean(h.isAssigned);
        const marker = new gmaps.Marker({
          position: { lat: h.lat, lng: h.lng },
          map,
          title: `${h.name}${h.available_beds !== undefined ? ` (${h.available_beds} beds sim)` : ''}`,
          zIndex: isAssigned ? 90 : 40,
          label: isAssigned
            ? { text: '🏥', fontSize: '16px' }
            : { text: '+', color: '#ffffff', fontWeight: '700', fontSize: '12px' },
          icon: {
            path: gmaps.SymbolPath.CIRCLE,
            scale: isAssigned ? 15 : 10,
            fillColor: isAssigned ? '#10b981' : h.is_available === false ? '#64748b' : '#0ea5e9',
            fillOpacity: isAssigned ? 1 : 0.85,
            strokeColor: '#ffffff',
            strokeWeight: isAssigned ? 2.5 : 1.5,
          },
        });
        if (onSelectHospitalRef.current) {
          marker.addListener('click', () => onSelectHospitalRef.current?.(h.id));
        }
        overlaysRef.current.push(marker);
        if (isAssigned) extend(h.lat, h.lng);
      });
    } else if (hospitalPos && !Number.isNaN(hospitalPos.lat) && !Number.isNaN(hospitalPos.lng)) {
      const hospMarker = new gmaps.Marker({
        position: { lat: hospitalPos.lat, lng: hospitalPos.lng },
        map,
        title: hospitalPos.name || 'Assigned Hospital',
        zIndex: 90,
        label: { text: '🏥', fontSize: '16px' },
        icon: {
          path: gmaps.SymbolPath.CIRCLE,
          scale: 15,
          fillColor: '#10b981',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2.5,
        },
      });
      overlaysRef.current.push(hospMarker);
      extend(hospitalPos.lat, hospitalPos.lng);
    }

    // 3. Route Polyline
    const path =
      polylinePoints && polylinePoints.length > 1
        ? polylinePoints.map(([lat, lng]) => {
            extend(lat, lng);
            return { lat, lng };
          })
        : ambulancePos && hospitalPos
          ? [
              { lat: ambulancePos.lat, lng: ambulancePos.lng },
              { lat: hospitalPos.lat, lng: hospitalPos.lng },
            ]
          : [];

    if (path.length > 1) {
      const line = new gmaps.Polyline({
        path,
        geodesic: true,
        strokeColor: '#10b981',
        strokeOpacity: 0.92,
        strokeWeight: 5,
        map,
      });
      overlaysRef.current.push(line);
    }

    // Fit bounds only when route/hospital/origin changes (not on every 2s ambulance tick)
    const fitKey = `${originPos?.lat ?? ''},${originPos?.lng ?? ''}|${hospitalPos?.lat ?? ''},${hospitalPos?.lng ?? ''}|${polylinePoints?.length ?? 0}`;
    if (hasBounds && fitKey !== lastFitKeyRef.current) {
      lastFitKeyRef.current = fitKey;
      map.fitBounds(bounds, 55);
    }
  }, [mapState, hospitalPos?.lat, hospitalPos?.lng, hospitalPos?.name, originPos?.lat, originPos?.lng, polylinePoints, hospitals]);

  // Update Traffic Signal Markers independently without rebuilding route/hospital overlays
  useEffect(() => {
    const gmaps = gmapsRef.current;
    const map = mapRef.current;
    if (mapState !== 'ready' || !gmaps || !map) return;

    const currentIds = new Set((signals || []).map((s) => s.id));
    Object.entries(signalMarkersRef.current).forEach(([id, marker]) => {
      if (!currentIds.has(id)) {
        marker.setMap(null);
        delete signalMarkersRef.current[id];
      }
    });

    (signals || []).forEach((sig) => {
      const fill = sig.light === 'GREEN' ? '#22c55e' : sig.light === 'YELLOW' ? '#f59e0b' : '#ef4444';
      const existing = signalMarkersRef.current[sig.id];
      const icon = {
        path: gmaps.SymbolPath.CIRCLE,
        scale: 7,
        fillColor: fill,
        fillOpacity: 0.95,
        strokeColor: '#03121a',
        strokeWeight: 2,
      };
      if (existing) {
        existing.setPosition({ lat: sig.lat, lng: sig.lng });
        existing.setTitle(`${sig.name} — ${sig.light} (Simulated)`);
        existing.setIcon(icon);
      } else {
        signalMarkersRef.current[sig.id] = new gmaps.Marker({
          position: { lat: sig.lat, lng: sig.lng },
          map,
          title: `${sig.name} — ${sig.light} (Simulated)`,
          zIndex: 70,
          icon,
        });
      }
    });
  }, [mapState, signals]);

  return (
    <div className="map-view-wrapper" style={{ height, position: 'relative', background: '#071b18' }}>
      <div ref={containerRef} style={{ height: '100%', width: '100%' }} />

      {mapState === 'loading' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            background: 'rgba(5, 22, 19, 0.88)',
            color: '#9fb8b0',
            fontSize: 13,
            zIndex: 10,
          }}
        >
          Loading Google Maps…
        </div>
      )}

      {mapState === 'error' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            textAlign: 'center',
            background: 'rgba(5, 22, 19, 0.94)',
            color: '#cbd5e1',
            fontSize: 12,
            zIndex: 10,
          }}
        >
          <div style={{ maxWidth: 380 }}>
            <strong style={{ color: '#f87171', display: 'block', marginBottom: 6, fontSize: 14 }}>
              Google Maps Unavailable
            </strong>
            <p style={{ margin: 0, lineHeight: 1.5 }}>{mapError}</p>
          </div>
        </div>
      )}
    </div>
  );
};
