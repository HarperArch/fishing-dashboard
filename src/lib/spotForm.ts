import { useRef } from 'react';
import type { Spot } from '../types';

export const SPOT_TYPES: { value: Spot['type']; label: string }[] = [
  { value: 'jetty', label: 'Jetty' },
  { value: 'dock', label: 'Dock' },
  { value: 'surf', label: 'Surf break' },
  { value: 'flats', label: 'Flats' },
  { value: 'inlet', label: 'Inlet/Pass' },
  { value: 'bridge', label: 'Bridge' },
  { value: 'other', label: 'Other' },
];

export interface SpotFormValue {
  name: string;
  type: Spot['type'];
  lat: string;
  lon: string;
  notes: string;
}

export const emptySpotForm = (): SpotFormValue => ({ name: '', type: 'dock', lat: '', lon: '', notes: '' });

export function useScrollToMap() {
  const mapRef = useRef<HTMLDivElement>(null);
  const scrollToMap = () => mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  return { mapRef, scrollToMap };
}
