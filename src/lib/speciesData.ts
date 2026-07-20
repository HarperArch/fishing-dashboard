import type { Species } from '../types';

export interface SpeciesInfo {
  id: Species;
  commonName: string;
  emoji: string;
  behavior: string;
  bestTides: string;
  goToBaits: string;
}

export const SPECIES_LIST: SpeciesInfo[] = [
  {
    id: 'redfish',
    commonName: 'Redfish (Red Drum)',
    emoji: '🐟',
    behavior: 'Tails on shallow flats when feeding on crabs/shrimp. Loves moving water near oyster bars, docks, and mangrove edges. Schools up more in fall.',
    bestTides: 'Moving water, especially the last 2 hours of an incoming tide onto flats.',
    goToBaits: 'Live shrimp or cut mullet on the bottom; gold spoons and paddle-tail jigs for sight-casting.',
  },
  {
    id: 'snook',
    commonName: 'Snook',
    emoji: '🐠',
    behavior: 'Ambush predator that holds tight to structure — dock pilings, bridge shadows, mangrove points — waiting for current to sweep bait past.',
    bestTides: 'Strong moving tide, dawn/dusk, especially around new/full moon current.',
    goToBaits: 'Live pilchards or greenbacks free-lined near structure; white bucktails at night under lit docks.',
  },
  {
    id: 'spotted-seatrout',
    commonName: 'Spotted Seatrout',
    emoji: '🎣',
    behavior: 'Holds over grass flats and potholes. More tolerant of slower water than redfish/snook — often bites well even on slower tide stages.',
    bestTides: 'Moving water over grass flats; early morning topwater bite in calm conditions.',
    goToBaits: 'Popping cork with live shrimp; soft plastic jerkbaits worked over grass.',
  },
  {
    id: 'tarpon',
    commonName: 'Tarpon',
    emoji: '🐋',
    behavior: 'Migratory and current-oriented — stages at passes, inlets, and beaches to intercept bait pushed by tide. Rolls on the surface to gulp air.',
    bestTides: 'Strong tide movement at passes/inlets, particularly the last few hours before/after a high.',
    goToBaits: 'Live crabs or large pinfish drifted with the current; large swimbaits for migrating beach fish.',
  },
  {
    id: 'flounder',
    commonName: 'Flounder',
    emoji: '🐡',
    behavior: 'Ambushes from the bottom near current breaks — inlets, troughs, sandbars. Bites can be subtle; needs a slow presentation.',
    bestTides: 'Moving water near structure or current breaks; fall run brings big numbers near passes.',
    goToBaits: 'Bucktail jig tipped with Gulp or live mud minnow, bounced slowly along the bottom.',
  },
  {
    id: 'sheepshead',
    commonName: 'Sheepshead',
    emoji: '🦓',
    behavior: 'Structure-obsessed — docks, jetties, bridge pilings, anything barnacle-covered. Notoriously light-biting; needs a quick hookset.',
    bestTides: 'Any moving tide works; best around pilings when current is present to activate feeding.',
    goToBaits: 'Live fiddler crabs or shrimp fished tight to pilings with minimal weight.',
  },
  {
    id: 'mangrove-snapper',
    commonName: 'Mangrove Snapper',
    emoji: '🐟',
    behavior: 'Wary and structure-oriented. Holds under docks, mangroves, and bridges; often needs light leader and a stealthy approach.',
    bestTides: 'Moving water, dusk/night bite around lit docks is often best.',
    goToBaits: 'Live shrimp on light leader with minimal weight; chum helps pull them out from structure.',
  },
  {
    id: 'spanish-mackerel',
    commonName: 'Spanish Mackerel',
    emoji: '🐬',
    behavior: 'Fast-moving schooling fish that chases bait near the surface. Look for diving birds and nervous bait as a giveaway.',
    bestTides: 'Moving tide near passes and nearshore bait schools; most active early morning.',
    goToBaits: 'Silver spoons or small flashy jigs retrieved fast; wire or heavy fluorocarbon leader to survive their teeth.',
  },
  {
    id: 'pompano',
    commonName: 'Pompano',
    emoji: '🐟',
    behavior: 'Cruises the surf zone and troughs looking for sand fleas and small crustaceans stirred up by wave action.',
    bestTides: 'Moving tide with some wave action to stir up the bottom; incoming tide often productive on beaches.',
    goToBaits: 'Sand fleas on a pompano rig; small yellow/pink jigs (jigging spoons) worked along the trough.',
  },
  {
    id: 'black-drum',
    commonName: 'Black Drum',
    emoji: '🥁',
    behavior: 'Bottom feeder around docks, bridges, and oyster bars, often in the same spots as redfish/sheepshead. Bigger fish tend to be more solitary.',
    bestTides: 'Moving water around structure; bites well on both incoming and outgoing near pilings.',
    goToBaits: 'Live or fresh-cut shrimp and crab on the bottom, patience required — bites can be slow and deliberate.',
  },
];

export function getSpeciesInfo(id: Species): SpeciesInfo | undefined {
  return SPECIES_LIST.find((s) => s.id === id);
}
