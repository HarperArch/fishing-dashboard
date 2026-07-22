import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Spot } from '../types';

const pinIcon = (active: boolean) =>
  L.divIcon({
    className: '',
    html: `<div style="
      width:16px;height:16px;border-radius:50%;
      background:${active ? '#2fb6a8' : '#ff7a3d'};
      border:2px solid #f8ecd6;
      box-shadow:0 0 0 2px rgba(0,0,0,0.3);
    "></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });

const pendingPinIcon = () =>
  L.divIcon({
    className: '',
    html: `<svg width="30" height="40" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 3px rgba(0,0,0,0.45));">
      <path d="M15 0C6.716 0 0 6.716 0 15c0 10.5 15 25 15 25s15-14.5 15-25C30 6.716 23.284 0 15 0z" fill="#2fb6a8" stroke="#f8ecd6" stroke-width="2"/>
      <circle cx="15" cy="15" r="5.5" fill="#f8ecd6"/>
    </svg>`,
    iconSize: [30, 40],
    iconAnchor: [15, 40],
  });

function ClickCapture({ onPick }: { onPick: (lat: number, lon: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

// Pans the already-mounted map to the active spot whenever selection changes
// — MapContainer's own `center` prop only applies on first mount.
function RecenterOnActive({ lat, lon }: { lat: number; lon: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo([lat, lon], map.getZoom(), { duration: 0.75 });
  }, [lat, lon, map]);
  return null;
}

export function SpotsMap({
  spots,
  activeSpotId,
  onSelect,
  pickMode,
  onPick,
  center,
  pendingPin,
}: {
  spots: Spot[];
  activeSpotId: string | null;
  onSelect: (id: string) => void;
  pickMode?: boolean;
  onPick?: (lat: number, lon: number) => void;
  center?: [number, number];
  pendingPin?: { lat: number; lon: number } | null;
}) {
  const activeSpot = spots.find((s) => s.id === activeSpotId) ?? null;
  const defaultCenter: [number, number] =
    center ??
    (pendingPin
      ? [pendingPin.lat, pendingPin.lon]
      : activeSpot
        ? [activeSpot.coords.lat, activeSpot.coords.lon]
        : spots[0]
          ? [spots[0].coords.lat, spots[0].coords.lon]
          : [30.502, -81.436]);

  return (
    <div className="h-[50vh] min-h-[300px] max-h-[500px] w-full overflow-hidden rounded-xl border border-deep-700">
      <MapContainer center={defaultCenter} zoom={11} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {activeSpot && <RecenterOnActive lat={activeSpot.coords.lat} lon={activeSpot.coords.lon} />}
        {pickMode && onPick && <ClickCapture onPick={onPick} />}
        {spots.map((s) => (
          <Marker
            key={s.id}
            position={[s.coords.lat, s.coords.lon]}
            icon={pinIcon(s.id === activeSpotId)}
            eventHandlers={{ click: () => onSelect(s.id) }}
          >
            <Popup>{s.name}</Popup>
          </Marker>
        ))}
        {pendingPin && (
          <Marker position={[pendingPin.lat, pendingPin.lon]} icon={pendingPinIcon()}>
            <Popup>New spot location</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
