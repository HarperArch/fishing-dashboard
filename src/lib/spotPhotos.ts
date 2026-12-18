import type { Spot } from '../types';
import jetty from '../assets/spots/jetty.webp';
import dock from '../assets/spots/dock.webp';
import surf from '../assets/spots/surf.webp';
import flats from '../assets/spots/flats.webp';
import inlet from '../assets/spots/inlet.webp';
import bridge from '../assets/spots/bridge.webp';
import other from '../assets/spots/other.webp';

// Sources and licenses: src/assets/spots/CREDITS.md
export const SPOT_PHOTOS: Record<Spot['type'], string> = { jetty, dock, surf, flats, inlet, bridge, other };
