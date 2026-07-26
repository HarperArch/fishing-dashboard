import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { LocateFixed, Loader2 } from 'lucide-react';
import type { Spot } from '../types';
import { useGulfStream } from '../lib/useGulfStream';
import { useBuoys, type Buoy } from '../lib/useBuoys';
import { haversineMiles } from '../lib/geo';

const BUOY_RADIUS_MILES = 75;
const mToFt = (m: number) => m * 3.28084;
const cToF = (c: number) => (c * 9) / 5 + 32;
const msToMph = (ms: number) => ms * 2.23694;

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

const buoyIcon = () =>
  L.divIcon({
    className: '',
    html: `<div style="
      width:11px;height:11px;
      background:#7fe7c4;
      border:1.5px solid #041418;
      box-shadow:0 0 0 1.5px rgba(127,231,196,0.4);
    "></div>`,
    iconSize: [11, 11],
    iconAnchor: [5, 5],
  });

function BuoyPopup({ buoy }: { buoy: Buoy }) {
  const time = new Date(buoy.time).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  return (
    <div className="space-y-0.5 text-xs">
      <p className="font-display text-sm">Buoy {buoy.id}</p>
      {buoy.waveHeightM !== null && <p>Wave height: {mToFt(buoy.waveHeightM).toFixed(1)} ft</p>}
      {buoy.dominantPeriodS !== null && <p>Wave period: {buoy.dominantPeriodS}s</p>}
      {buoy.waterTempC !== null && <p>Water temp: {cToF(buoy.waterTempC).toFixed(0)}°F</p>}
      {buoy.airTempC !== null && <p>Air temp: {cToF(buoy.airTempC).toFixed(0)}°F</p>}
      {buoy.windSpeedMs !== null && (
        <p>
          Wind: {msToMph(buoy.windSpeedMs).toFixed(0)} mph
          {buoy.windGustMs !== null && ` (gust ${msToMph(buoy.windGustMs).toFixed(0)})`}
        </p>
      )}
      {buoy.pressureHpa !== null && <p>Pressure: {Math.round(buoy.pressureHpa)} mb</p>}
      <p className="text-sand-200/50">As of {time}</p>
    </div>
  );
}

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

// Floating "locate me" control — flies the map to the browser's current GPS
// position, and (when actively picking a spot location) drops/updates the
// pending pin there too, same as tapping that spot on the map would.
function LocateButton({ pickMode, onPick }: { pickMode?: boolean; onPick?: (lat: number, lon: number) => void }) {
  const map = useMap();
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState(false);

  const locate = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!navigator.geolocation) {
      setError(true);
      return;
    }
    setLocating(true);
    setError(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        map.flyTo([latitude, longitude], Math.max(map.getZoom(), 15), { duration: 0.75 });
        if (pickMode && onPick) onPick(latitude, longitude);
        setLocating(false);
      },
      () => {
        setError(true);
        setLocating(false);
      },
      { timeout: 8000, maximumAge: 60000 }
    );
  };

  return (
    <button
      onClick={locate}
      title="Use my current location"
      disabled={locating}
      className="absolute bottom-2 left-2 z-[1000] flex h-9 w-9 items-center justify-center rounded-full border border-deep-700 bg-deep-950/90 text-teal-300 shadow-lg backdrop-blur hover:border-teal-400 disabled:opacity-50"
    >
      {locating ? <Loader2 size={16} className="animate-spin" /> : <LocateFixed size={16} />}
      {error && (
        <span className="absolute bottom-full left-0 mb-1.5 whitespace-nowrap rounded-md bg-deep-950/95 px-2 py-1 text-xs text-sun-400">
          Couldn't get your location
        </span>
      )}
    </button>
  );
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
  const { points: gulfStreamPoints, asOf: gulfStreamAsOf } = useGulfStream();
  const { buoys } = useBuoys();
  const defaultCenter: [number, number] =
    center ??
    (pendingPin
      ? [pendingPin.lat, pendingPin.lon]
      : activeSpot
        ? [activeSpot.coords.lat, activeSpot.coords.lon]
        : spots[0]
          ? [spots[0].coords.lat, spots[0].coords.lon]
          : [30.502, -81.436]);
  const nearbyBuoys = buoys.filter((b) => haversineMiles(defaultCenter[0], defaultCenter[1], b.lat, b.lon) <= BUOY_RADIUS_MILES);

  return (
    <div className="space-y-1.5">
      <div className="relative h-[50vh] min-h-[300px] max-h-[500px] w-full overflow-hidden rounded-xl border border-deep-700">
        <MapContainer center={defaultCenter} zoom={11} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {activeSpot && <RecenterOnActive lat={activeSpot.coords.lat} lon={activeSpot.coords.lon} />}
          {pickMode && onPick && <ClickCapture onPick={onPick} />}
          <LocateButton pickMode={pickMode} onPick={onPick} />
          {gulfStreamPoints.length > 0 && (
            <Polyline positions={gulfStreamPoints} pathOptions={{ color: '#ffb84d', weight: 3, opacity: 0.75, dashArray: '6 6' }} />
          )}
          {nearbyBuoys.map((b) => (
            <Marker key={b.id} position={[b.lat, b.lon]} icon={buoyIcon()}>
              <Popup>
                <BuoyPopup buoy={b} />
              </Popup>
            </Marker>
          ))}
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
            <Marker
              position={[pendingPin.lat, pendingPin.lon]}
              icon={pendingPinIcon()}
              draggable={!!onPick}
              eventHandlers={
                onPick
                  ? {
                      dragend: (e) => {
                        const pos = (e.target as L.Marker).getLatLng();
                        onPick(pos.lat, pos.lng);
                      },
                    }
                  : undefined
              }
            >
              <Popup>Drag to fine-tune the location</Popup>
            </Marker>
          )}
        </MapContainer>
        {(gulfStreamPoints.length > 0 || nearbyBuoys.length > 0) && (
          <div className="pointer-events-none absolute right-2 top-2 z-[1000] space-y-1 rounded-md bg-deep-950/80 px-2 py-1.5 text-xs text-sand-200/90 backdrop-blur">
            {gulfStreamPoints.length > 0 && (
              <div className="flex items-center gap-1.5">
                <svg width="16" height="8" viewBox="0 0 16 8" className="shrink-0">
                  <line x1="0" y1="4" x2="16" y2="4" stroke="#ffb84d" strokeWidth="2" strokeDasharray="3 2" />
                </svg>
                Gulf Stream
              </div>
            )}
            {nearbyBuoys.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 shrink-0" style={{ background: '#7fe7c4', border: '1.5px solid #041418' }} />
                Buoy
              </div>
            )}
          </div>
        )}
      </div>
      {gulfStreamAsOf && (
        <p className="text-xs text-sand-200/40">Gulf Stream position (NAVO, as of {gulfStreamAsOf})</p>
      )}
    </div>
  );
}
