import type { GearList } from '../types';
import { newId } from './storage';

type PresetTemplate = { name: string; preset: GearList['preset']; items: string[] };

const TEMPLATES: PresetTemplate[] = [
  {
    name: 'Inshore / Flats',
    preset: 'inshore-flats',
    items: [
      '7ft medium spinning rod',
      '2500-3000 series reel, 10-15lb braid',
      '20-30lb fluorocarbon leader',
      'Live shrimp / pilchards or paddle-tail jigs',
      'Push pole or trolling motor charged',
      'Polarized sunglasses',
      'Wading boots (if wading flats)',
      'Landing net',
    ],
  },
  {
    name: 'Surf Fishing',
    preset: 'surf',
    items: [
      '9-12ft surf rod + spinning reel',
      'Pyramid sinkers (2-5oz)',
      'Pompano rigs / fish-finder rigs',
      'Sand flea rake or live shrimp',
      'Sand spike (rod holder)',
      'Cooler with ice for catch',
      'Beach cart for gear',
      'Sunscreen / hat',
    ],
  },
  {
    name: 'Intercoastal / Dock',
    preset: 'intercoastal-dock',
    items: [
      '7ft medium-light spinning rod',
      '20lb braid, 20lb fluoro leader',
      'Jig heads + soft plastics',
      'Live shrimp bucket + aerator',
      'Small landing net',
      'Headlamp (for night dock fishing)',
      'Pliers / dehooker',
    ],
  },
  {
    name: 'Offshore / Inlet',
    preset: 'offshore-inlet',
    items: [
      '30-50lb conventional or spinning setup',
      'Heavy jigs / bucktails for current',
      'Wire or heavy fluoro leader',
      'Gaff or large net',
      'Life jackets / PFDs for all aboard',
      'VHF radio',
      'Bilge check + fuel plan',
      'Chum block (if planned)',
    ],
  },
  {
    name: 'Tarpon / Big Game',
    preset: 'tarpon-big-game',
    items: [
      '7-8ft heavy rod, 6000-8000 reel',
      '50-80lb braid, 60-100lb fluoro leader',
      '6/0-8/0 circle hooks',
      'Live crabs or large pinfish',
      'Bump board / measuring tape',
      'Fighting belt/harness',
      'Camera ready for quick release photo',
    ],
  },
];

export function buildPresetGearLists(): GearList[] {
  return TEMPLATES.map((t) => ({
    id: newId(),
    name: t.name,
    preset: t.preset,
    items: t.items.map((label) => ({ id: newId(), label, checked: false })),
  }));
}
