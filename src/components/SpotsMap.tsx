import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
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

function ClickCapture({ onPick }: { onPick: (lat: number, lon: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export function SpotsMap({
  spots,
  activeSpotId,
  onSelect,
  pickMode,
  onPick,
  center,
}: {
  spots: Spot[];
  activeSpotId: string | null;
  onSelect: (id: string) => void;
  pickMode?: boolean;
  onPick?: (lat: number, lon: number) => void;
  center?: [number, number];
}) {
  const defaultCenter: [number, number] = center ?? (spots[0] ? [spots[0].coords.lat, spots[0].coords.lon] : [27.9506, -82.4572]);

  return (
    <div className="h-64 w-full overflow-hidden rounded-xl border border-deep-700">
      <MapContainer center={defaultCenter} zoom={11} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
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
      </MapContainer>
    </div>
  );
}
