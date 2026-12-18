import { createHash } from 'node:crypto';
import { errorResponse, getSql, jsonResponse, parseImageDataUrl, requireUserId } from './_shared.js';
import { claimDailyUse } from './_ai-limits.js';

// Node runtime (not edge): uses node:crypto for the upload checksum.
export const config = { runtime: 'nodejs' };

const KNOWN_SPECIES_IDS = [
  'redfish',
  'snook',
  'spotted-seatrout',
  'tarpon',
  'flounder',
  'sheepshead',
  'mangrove-snapper',
  'spanish-mackerel',
  'pompano',
  'black-drum',
] as const;

type KnownSpeciesId = (typeof KNOWN_SPECIES_IDS)[number];

export interface IdentifyFishResult {
  commonName: string | null;
  scientificName: string;
  regsId: string | null;
  matchedSpeciesId: KnownSpeciesId | 'unknown';
  confidence: 'high' | 'medium' | 'low';
  notes: string;
}

// Fishial's API returns scientific names; map the app's 10 tracked species
// to their binomial names so a match can be resolved back to a Species id.
const SCIENTIFIC_NAME_TO_SPECIES: Record<string, { id: KnownSpeciesId; commonName: string }> = {
  'sciaenops ocellatus': { id: 'redfish', commonName: 'Redfish (Red Drum)' },
  'centropomus undecimalis': { id: 'snook', commonName: 'Snook' },
  'cynoscion nebulosus': { id: 'spotted-seatrout', commonName: 'Spotted Seatrout' },
  'megalops atlanticus': { id: 'tarpon', commonName: 'Tarpon' },
  'paralichthys lethostigma': { id: 'flounder', commonName: 'Flounder' },
  'archosargus probatocephalus': { id: 'sheepshead', commonName: 'Sheepshead' },
  'lutjanus griseus': { id: 'mangrove-snapper', commonName: 'Mangrove Snapper' },
  'scomberomorus maculatus': { id: 'spanish-mackerel', commonName: 'Spanish Mackerel' },
  'trachinotus carolinus': { id: 'pompano', commonName: 'Florida Pompano' },
  'pogonias cromis': { id: 'black-drum', commonName: 'Black Drum' },
};

function confidenceFromAccuracy(accuracy: number): IdentifyFishResult['confidence'] {
  if (accuracy >= 0.85) return 'high';
  if (accuracy >= 0.5) return 'medium';
  return 'low';
}

interface FishialSpeciesMatch {
  name: string;
  accuracy: number;
}

interface FishialRecognitionResult {
  species: FishialSpeciesMatch[];
}

export async function POST(req: Request): Promise<Response> {
  const userId = await requireUserId(req);
  if (typeof userId !== 'string') return userId;

  const clientId = process.env.FISHIAL_CLIENT_ID;
  const clientSecret = process.env.FISHIAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return errorResponse('Server is not configured with FISHIAL_CLIENT_ID/FISHIAL_CLIENT_SECRET.', 500);
  }

  let body: { imageDataUrl?: unknown } | null;
  try {
    body = await req.json();
  } catch {
    return errorResponse('Invalid JSON body', 400);
  }

  const imageDataUrl = body?.imageDataUrl;
  if (typeof imageDataUrl !== 'string' || !imageDataUrl) {
    return errorResponse('imageDataUrl is required', 400);
  }

  const parsed = parseImageDataUrl(imageDataUrl);
  if (!parsed) {
    return errorResponse('imageDataUrl must be a base64 jpeg/png/gif/webp data URL', 400);
  }
  const { mediaType, extension, buffer: fileBuffer } = parsed;
  const checksum = createHash('md5').update(fileBuffer).digest('base64');

  const limited = await claimDailyUse(userId, 'photo-id');
  if (limited) return limited;

  try {
    // 1. Exchange API credentials for a short-lived bearer token.
    const authRes = await fetch('https://api-users.fishial.ai/v1/auth/token', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ client_id: clientId, client_secret: clientSecret }),
    });
    if (!authRes.ok) {
      throw new Error(`Fishial auth failed: ${authRes.status}`);
    }
    const { access_token: accessToken } = (await authRes.json()) as { access_token: string };
    const authHeader = { authorization: `Bearer ${accessToken}` };

    // 2. Request a signed upload URL for the image.
    const uploadUrlRes = await fetch('https://api.fishial.ai/v1/recognition/upload', {
      method: 'POST',
      headers: { ...authHeader, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        blob: {
          filename: `catch.${extension}`,
          content_type: mediaType,
          byte_size: fileBuffer.length,
          checksum,
        },
      }),
    });
    if (!uploadUrlRes.ok) {
      throw new Error(`Fishial upload URL request failed: ${uploadUrlRes.status}`);
    }
    const uploadData = (await uploadUrlRes.json()) as {
      'signed-id': string;
      'direct-upload': { url: string; headers: Record<string, string> };
    };
    const signedId = uploadData['signed-id'];
    const directUpload = uploadData['direct-upload'];

    // 3. Upload the raw image bytes directly to cloud storage.
    const putRes = await fetch(directUpload.url, {
      method: 'PUT',
      headers: directUpload.headers,
      body: Uint8Array.from(fileBuffer),
    });
    if (!putRes.ok) {
      throw new Error(`Fishial image upload failed: ${putRes.status}`);
    }

    // 4. Run recognition against the uploaded image.
    const recognizeRes = await fetch(
      `https://api.fishial.ai/v1/recognition/image?q=${encodeURIComponent(signedId)}`,
      { headers: authHeader }
    );
    if (!recognizeRes.ok) {
      throw new Error(`Fishial recognition request failed: ${recognizeRes.status}`);
    }
    const recognizeData = (await recognizeRes.json()) as { results: FishialRecognitionResult[] };

    const topResult = recognizeData.results?.[0];
    const topSpecies = topResult?.species?.slice().sort((a, b) => b.accuracy - a.accuracy)[0];

    if (!topSpecies) {
      const result: IdentifyFishResult = {
        commonName: null,
        scientificName: '',
        regsId: null,
        matchedSpeciesId: 'unknown',
        confidence: 'low',
        notes: "Didn't detect a recognizable fish in that photo — try a clearer, well-lit shot of the whole fish.",
      };
      return jsonResponse(result);
    }

    const known = SCIENTIFIC_NAME_TO_SPECIES[topSpecies.name.toLowerCase()];

    // Look up a real common name (and, if unambiguous, the exact regulations
    // row to autoselect) against the regs table's scientific names — this is
    // a separate, more general lookup than the curated-10 map above, since
    // it covers all 91 tracked species rather than just 10.
    const sql = getSql();
    let regMatches = (await sql`
      select id, species from regulations where lower(scientific_name) = lower(${topSpecies.name})
    `) as { id: string; species: string }[];

    // Some regulations cover a whole genus rather than one species (e.g.
    // Florida's "Flounder" rule applies to all Paralichthys species at once,
    // stored as "Paralichthys spp."), so a specific Fishial match like
    // "Paralichthys lethostigma" won't exact-match above. Fall back to a
    // genus-level match in that case.
    if (regMatches.length === 0) {
      const genus = topSpecies.name.split(' ')[0];
      regMatches = (await sql`
        select id, species from regulations where lower(scientific_name) = lower(${genus + ' spp.'})
      `) as { id: string; species: string }[];
    }

    const result: IdentifyFishResult = {
      commonName: regMatches[0]?.species ?? null,
      scientificName: topSpecies.name,
      regsId: regMatches.length === 1 ? regMatches[0].id : null,
      matchedSpeciesId: known?.id ?? 'unknown',
      confidence: confidenceFromAccuracy(topSpecies.accuracy),
      notes: known
        ? `Matched via Fishial recognition (${Math.round(topSpecies.accuracy * 100)}% confidence).`
        : `Matched scientific name "${topSpecies.name}" via Fishial recognition — not one of this app's tracked species.`,
    };

    return jsonResponse(result);
  } catch (err) {
    console.error('identify-fish error', err);
    return errorResponse('Something went wrong identifying the fish. Please try again.', 502);
  }
}
