import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Incident } from '@/types/voiceshield';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { Ambulance, Plane, MapPin, Hospital, PhoneCall } from 'lucide-react';

interface LiveEmergencyMapProps {
  incident: Incident | null;
  className?: string;
  showBottomSheet?: boolean;
}

const DEMO_HOSPITALS = [
  { name: 'Apollo Emergency Centre', lat: 17.4320, lng: 78.4070, distance: '1.4 km' },
  { name: 'Care Hospital Banjara Hills', lat: 17.4150, lng: 78.4350, distance: '2.8 km' },
  { name: 'KIMS Hospital Secunderabad', lat: 17.4420, lng: 78.4890, distance: '4.2 km' },
];

export const LiveEmergencyMap: React.FC<LiveEmergencyMapProps> = ({
  incident,
  className = 'h-96',
  showBottomSheet = true,
}) => {
  const { theme } = useVoiceShieldStore();
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapError, setMapError] = useState(false);

  const centerLat = incident ? incident.latitude : 17.4483;
  const centerLng = incident ? incident.longitude : 78.3915;

  const activeAmbulance = incident?.ambulance_missions?.[incident.ambulance_missions.length - 1];
  const activeDrone = incident?.drone_missions?.[incident.drone_missions.length - 1];

  // Tile source: Positron (light) or Dark Matter (dark)
  const tileUrl =
    theme === 'dark'
      ? 'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png'
      : 'https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png';

  useEffect(() => {
    if (!mapContainer.current) return;

    try {
      const map = new maplibregl.Map({
        container: mapContainer.current,
        style: {
          version: 8,
          sources: {
            carto: {
              type: 'raster',
              tiles: [tileUrl],
              tileSize: 256,
              attribution: '© OpenStreetMap © CARTO',
            },
          },
          layers: [
            {
              id: 'carto-tiles',
              type: 'raster',
              source: 'carto',
              minzoom: 0,
              maxzoom: 19,
            },
          ],
        },
        center: [centerLng, centerLat],
        zoom: 13,
      });

      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

      map.on('error', (e) => {
        console.warn('MapLibre tile error; falling back to plain background:', e);
        setMapError(true);
      });

      mapRef.current = map;

      // 9.5: Hospitals are small gray squares
      DEMO_HOSPITALS.forEach((hosp) => {
        const el = document.createElement('div');
        el.className = 'w-3.5 h-3.5 bg-neutral-400 border border-neutral-600 rounded-none cursor-pointer';
        el.title = `${hosp.name} (Simulated)`;

        const popup = new maplibregl.Popup({ offset: 10, closeButton: false }).setHTML(`
          <div style="font-size: 11px; font-family: Inter, sans-serif; padding: 2px;">
            <div style="font-weight: 600; color: #0A0A0A;">${hosp.name}</div>
            <div style="color: #6B6B6B;">${hosp.distance} • Demo Hospital</div>
          </div>
        `);

        new maplibregl.Marker({ element: el })
          .setLngLat([hosp.lng, hosp.lat])
          .setPopup(popup)
          .addTo(map);
      });

      // 9.5: User is a black dot with a soft ring; Emergency is the red dot (the only color on the map)
      const emergencyEl = document.createElement('div');
      emergencyEl.className = 'relative flex items-center justify-center w-5 h-5 cursor-pointer';
      emergencyEl.innerHTML = `
        <div style="position: absolute; width: 18px; height: 18px; border-radius: 50%; background-color: var(--accent); opacity: 0.2;"></div>
        <div style="width: 10px; height: 10px; border-radius: 50%; background-color: var(--accent); border: 2px solid #FFFFFF;"></div>
      `;

      const emergencyPopup = new maplibregl.Popup({ offset: 12, closeButton: false }).setHTML(`
        <div style="font-size: 11px; font-family: Inter, sans-serif; padding: 2px;">
          <div style="font-weight: 600; color: #0A0A0A;">Emergency Location</div>
          <div style="color: #6B6B6B;">${incident?.address || 'HITEC City Demo'}</div>
          <div style="font-size: 10px; color: var(--accent); font-weight: 500; margin-top: 2px;">[SIMULATION]</div>
        </div>
      `);

      new maplibregl.Marker({ element: emergencyEl })
        .setLngLat([centerLng, centerLat])
        .setPopup(emergencyPopup)
        .addTo(map);

      // 9.5: Ambulance marker: black rounded square with white glyph
      if (activeAmbulance) {
        const ambEl = document.createElement('div');
        ambEl.className =
          'w-6 h-6 rounded-md bg-black text-white flex items-center justify-center border border-white text-[10px] font-bold shadow-sm';
        ambEl.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M10 17h4V5H2v12h3m11 0h3l3-3v-5h-6m-4 8a2 2 0 1 0 4 0 2 2 0 0 0-4 0m-9 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0"/></svg>`;

        new maplibregl.Marker({ element: ambEl })
          .setLngLat([activeAmbulance.current_lng, activeAmbulance.current_lat])
          .addTo(map);
      }

      // 9.5: Drone marker: white circle with black outline and glyph
      if (activeDrone) {
        const droneEl = document.createElement('div');
        droneEl.className =
          'w-6 h-6 rounded-full bg-white text-black flex items-center justify-center border-2 border-black text-[10px] font-bold shadow-sm';
        droneEl.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2"><path d="m2 12 5-3 5 3-5 3-5-3Zm10 0 5-3 5 3-5 3-5-3Z"/></svg>`;

        new maplibregl.Marker({ element: droneEl })
          .setLngLat([activeDrone.current_lng, activeDrone.current_lat])
          .addTo(map);
      }

      return () => {
        map.remove();
      };
    } catch (err) {
      console.warn('MapLibre failed, falling back to plain background:', err);
      setMapError(true);
    }
  }, [centerLat, centerLng, theme, activeAmbulance?.current_lat, activeDrone?.current_lat]);

  return (
    <div className={`relative w-full rounded-2xl border border-[var(--border)] overflow-hidden bg-[var(--surface)] ${className}`}>
      {/* 9.5: Map Canvas */}
      <div ref={mapContainer} className={`w-full h-full ${mapError ? 'hidden' : 'block'}`} />

      {/* 9.5: Plain-background fallback */}
      {mapError && (
        <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-[var(--surface)] text-[var(--text)]">
          <div className="relative w-64 h-64 border border-[var(--border)] rounded-full flex items-center justify-center">
            <div className="w-40 h-40 border border-[var(--border)] rounded-full flex items-center justify-center">
              <div className="w-20 h-20 border border-[var(--border)] rounded-full flex items-center justify-center">
                {/* Emergency center dot (only red) */}
                <div className="w-3 h-3 rounded-full bg-[var(--accent)]" />
              </div>
            </div>
          </div>
          <div className="mt-4 text-xs text-[var(--muted)] font-mono">
            Monochrome Vector Fallback Active
          </div>
        </div>
      )}

      {/* 9.5: Floating bottom sheet showing mission status */}
      {showBottomSheet && (
        <div className="absolute bottom-3 left-3 right-3 z-10 p-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] shadow-sm text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            {activeAmbulance ? (
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-black dark:bg-white" />
                <span className="font-semibold">{activeAmbulance.unit_code}</span>
                <span className="text-[var(--muted)] font-mono">{activeAmbulance.status}</span>
                <span className="font-mono text-[var(--muted)]">ETA {activeAmbulance.eta_seconds}s</span>
              </div>
            ) : (
              <div className="text-[var(--muted)] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full border border-[var(--muted)]" />
                Ambulance: Standby
              </div>
            )}

            <span className="text-[var(--border)]">|</span>

            {activeDrone ? (
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full border border-black dark:border-white" />
                <span className="font-semibold">Drone ({activeDrone.payload})</span>
                <span className="text-[var(--muted)] font-mono">{activeDrone.status}</span>
                <span className="font-mono text-[var(--muted)]">ETA {activeDrone.eta_seconds}s</span>
              </div>
            ) : (
              <div className="text-[var(--muted)] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full border border-[var(--muted)]" />
                Drone: Standby
              </div>
            )}
          </div>

          <div className="text-[11px] font-mono text-[var(--muted)]">
            SIMULATED TELEMETRY
          </div>
        </div>
      )}
    </div>
  );
};
