export interface Coordinates {
  lat: number;
  lon: number;
}

export interface Spot {
  id: string;
  name: string;
  type: 'jetty' | 'dock' | 'surf' | 'flats' | 'inlet' | 'bridge' | 'other';
  coords: Coordinates;
  notes: string;
  createdAt: string;
}

export type Species =
  | 'redfish'
  | 'snook'
  | 'spotted-seatrout'
  | 'tarpon'
  | 'flounder'
  | 'sheepshead'
  | 'mangrove-snapper'
  | 'spanish-mackerel'
  | 'pompano'
  | 'black-drum';

export interface CatchLogEntry {
  id: string;
  species: Species;
  sizeInches?: number;
  weightLbs?: number;
  spotId?: string;
  date: string;
  notes?: string;
  photoDataUrl?: string;
  gearListId?: string;
}

export interface GearItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface GearList {
  id: string;
  name: string;
  preset: 'inshore-flats' | 'surf' | 'intercoastal-dock' | 'offshore-inlet' | 'tarpon-big-game' | 'custom';
  items: GearItem[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: { title: string; url: string }[];
  createdAt: string;
}
