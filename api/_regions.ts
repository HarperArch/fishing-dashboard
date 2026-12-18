export interface Region {
  id: string;
  name: string;
  /** Points along the region's coast. A spot belongs to whichever region has
   * the nearest one. */
  anchors: [lat: number, lon: number][];
}

export const REGIONS: Region[] = [
  { id: 'northeast', name: 'Northeast Florida', anchors: [[30.67, -81.43], [30.29, -81.39], [29.89, -81.31]] },
  { id: 'space-coast', name: 'Space Coast', anchors: [[29.08, -80.92], [28.41, -80.6], [27.86, -80.45]] },
  { id: 'southeast', name: 'Southeast Florida', anchors: [[27.2, -80.16], [26.77, -80.03], [25.76, -80.13]] },
  { id: 'keys', name: 'Florida Keys', anchors: [[25.09, -80.44], [24.71, -81.09], [24.55, -81.78]] },
  { id: 'southwest', name: 'Southwest Florida', anchors: [[25.86, -81.38], [26.14, -81.8], [26.45, -82.02], [26.75, -82.26]] },
  { id: 'tampa-bay', name: 'Tampa Bay and Sarasota', anchors: [[27.33, -82.58], [27.6, -82.7], [28.15, -82.8]] },
  { id: 'big-bend', name: 'Big Bend', anchors: [[28.9, -82.7], [29.14, -83.04], [29.67, -83.4], [30.08, -84.2]] },
  { id: 'panhandle', name: 'Florida Panhandle', anchors: [[29.72, -84.98], [30.13, -85.73], [30.39, -86.5], [30.33, -87.3]] },
];

// Roomy enough for spots well offshore or up a river, but not another state.
const MAX_MILES = 100;

function milesBetween(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 2 * 3958.8 * Math.asin(Math.sqrt(a));
}

export function regionFor(lat: number, lon: number): Region | null {
  let best: Region | null = null;
  let bestMiles = MAX_MILES;
  for (const region of REGIONS) {
    for (const [aLat, aLon] of region.anchors) {
      const miles = milesBetween(lat, lon, aLat, aLon);
      if (miles <= bestMiles) {
        bestMiles = miles;
        best = region;
      }
    }
  }
  return best;
}
