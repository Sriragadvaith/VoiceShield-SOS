import React, { useEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, NavigationControl, Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Hospital } from '@/types/voiceshield';
import { MapPin } from 'lucide-react';

interface MonochromeMapProps {
  centerLat: number;
  centerLng: number;
  userLat?: number | null;
  userLng?: number | null;
  hospitals?: Hospital[];
  selectedHospitalId?: string | null;
  onSelectHospital?: (hospital: Hospital) => void;
  heightClass?: string;
}

export function MonochromeMap({
  centerLat,
  centerLng,
  userLat,
  userLng,
  hospitals = [],
  selectedHospitalId,
  onSelectHospital,
  heightClass = 'h-[400px]',
}: MonochromeMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    try {
      const map = new MapLibreMap({
        container: containerRef.current,
        style: {
          version: 8,
          sources: {
            'osm-tiles': {
              type: 'raster',
              tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution: '© OpenStreetMap contributors',
            },
          },
          layers: [
            {
              id: 'osm-tiles-layer',
              type: 'raster',
              source: 'osm-tiles',
              paint: {
                'raster-saturation': -0.85,
                'raster-contrast': 0.05,
                'raster-brightness-min': 0.05,
              },
            },
          ],
        },
        center: [centerLng, centerLat],
        zoom: 11.5,
      });

      map.addControl(new NavigationControl(), 'top-right');
      map.on('error', () => {
        setMapError('Map tiles could not be loaded. Use the accessible list view below.');
      });

      mapRef.current = map;

      return () => {
        markersRef.current.forEach((m) => m.remove());
        markersRef.current = [];
        map.remove();
        mapRef.current = null;
      };
    } catch {
      setMapError('Interactive map is unavailable on this device. Use the list view below.');
    }
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.flyTo({ center: [centerLng, centerLat], zoom: 12, duration: 400 });

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (userLat !== null && userLat !== undefined && userLng !== null && userLng !== undefined) {
      const userEl = document.createElement('div');
      userEl.className = 'w-5 h-5 rounded-full bg-[#171717] border-4 border-white shadow-md';
      userEl.title = 'Your Location';
      const userMarker = new Marker({ element: userEl })
        .setLngLat([userLng, userLat])
        .addTo(map);
      markersRef.current.push(userMarker);
    }

    hospitals.forEach((h) => {
      const isSelected = h.id === selectedHospitalId;
      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `${h.name}, ${h.locality}`);
      el.className = `px-2.5 py-1 rounded-full text-xs font-bold border shadow-sm cursor-pointer transition-transform ${
        isSelected
          ? 'bg-[#171717] text-white border-[#171717] scale-110'
          : 'bg-white text-[#171717] border-[#171717] hover:bg-[#F5F5F4]'
      }`;
      el.textContent = 'H';
      el.onclick = () => {
        if (onSelectHospital) onSelectHospital(h);
      };

      const marker = new Marker({ element: el })
        .setLngLat([h.longitude, h.latitude])
        .addTo(map);
      markersRef.current.push(marker);
    });
  }, [centerLat, centerLng, userLat, userLng, hospitals, selectedHospitalId]);

  if (mapError) {
    return (
      <div className={`${heightClass} rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] flex flex-col items-center justify-center p-6 text-center gap-3`}>
        <MapPin className="w-8 h-8 text-[var(--text-secondary)]" aria-hidden="true" />
        <p className="text-base font-medium text-[var(--text)]">{mapError}</p>
        <p className="text-sm text-[var(--text-secondary)]">
          Center: {centerLat.toFixed(4)}, {centerLng.toFixed(4)}
        </p>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg-secondary)]`}>
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
