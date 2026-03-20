import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const BROWSER_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

interface ParsedPlace {
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  googleMapsUrl?: string;
}

/**
 * Extract the list ID from a Google Maps placelists URL.
 * Supports formats:
 *   - /maps/placelists/list/XXXXX
 *   - /maps/@/data=!...!2sXXXXX
 */
function extractListId(url: string): string | null {
  // /maps/placelists/list/XXXXX
  const placelistMatch = url.match(/placelists\/list\/([A-Za-z0-9_-]+)/);
  if (placelistMatch) return placelistMatch[1];

  // data=...!2sXXXXX (the list ID is after !2s in the data parameter)
  const dataMatch = url.match(/!2s([A-Za-z0-9_-]+)/);
  if (dataMatch) return dataMatch[1];

  return null;
}

/**
 * Try to fetch places via Google Maps internal getlist API.
 * This returns a JSON-like array with place data when the list is public.
 */
async function fetchViaGetlistApi(listId: string): Promise<ParsedPlace[]> {
  const pb = `!1m1!1s${listId}!2e2!3e2!4i500!16b1`;
  const apiUrl = `https://www.google.com/maps/preview/entitylist/getlist?authuser=0&hl=en&gl=us&pb=${encodeURIComponent(pb)}`;

  const response = await fetch(apiUrl, {
    headers: {
      'User-Agent': BROWSER_UA,
      'Accept': '*/*',
      'Accept-Language': 'en-US,en;q=0.5',
      'Referer': `https://www.google.com/maps/placelists/list/${listId}`,
    },
  });

  const text = await response.text();
  // Response starts with )]}\n to prevent JSON hijacking
  const jsonText = text.replace(/^\)\]\}'?\n?/, '');

  try {
    const data = JSON.parse(jsonText);
    return parseGetlistResponse(data);
  } catch {
    return [];
  }
}

/**
 * Parse the getlist API response into places.
 * The response is a nested array structure. Place data is typically at:
 * [0][X] where each entry has name, address, coordinates etc.
 */
function parseGetlistResponse(data: unknown): ParsedPlace[] {
  const places: ParsedPlace[] = [];

  if (!Array.isArray(data)) return places;

  // Recursively search for place-like entries in the nested arrays
  function search(arr: unknown[]): void {
    for (const item of arr) {
      if (!Array.isArray(item)) continue;

      // Look for entries that have a string (name) and coordinate sub-array
      // Google Maps internal format: [..., "PlaceName", ..., [null, null, lat, lng], ...]
      let name = '';
      let address = '';
      let lat: number | null = null;
      let lng: number | null = null;

      for (const sub of item) {
        if (typeof sub === 'string' && sub.length > 1 && sub.length < 100 &&
            !sub.startsWith('http') && !sub.startsWith('0x') && !sub.startsWith('/') &&
            !name) {
          name = sub;
        }
        if (typeof sub === 'string' && sub.length > 5 && sub.includes(',') &&
            name && !address) {
          address = sub;
        }
        if (Array.isArray(sub) && sub.length >= 4 &&
            sub[0] === null && sub[1] === null &&
            typeof sub[2] === 'number' && typeof sub[3] === 'number') {
          lat = sub[2];
          lng = sub[3];
        }
      }

      if (name && lat !== null && lng !== null &&
          Math.abs(lat) <= 90 && Math.abs(lng!) <= 180 &&
          !places.some(p => p.name === name)) {
        places.push({
          name,
          address,
          lat,
          lng,
          googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
        });
      }

      search(item);
    }
  }

  search(data);
  return places;
}

/**
 * Fallback: fetch the page HTML and try to extract places from embedded data.
 */
async function fetchViaHtmlScraping(mapsUrl: string): Promise<ParsedPlace[]> {
  const response = await fetch(mapsUrl, {
    redirect: 'follow',
    headers: {
      'User-Agent': BROWSER_UA,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
    },
  });

  const html = await response.text();
  const places: ParsedPlace[] = [];

  // Try to find the getlist pb parameter in the page and call the API
  const pbMatch = html.match(/entitylist\/getlist\?[^"]*pb=([^"&]+)/);
  if (pbMatch) {
    const pb = decodeURIComponent(pbMatch[1].replace(/\\u003d/g, '=').replace(/\\u0026/g, '&'));
    const apiUrl = `https://www.google.com/maps/preview/entitylist/getlist?authuser=0&hl=en&gl=us&pb=${encodeURIComponent(pb)}`;
    try {
      const apiResponse = await fetch(apiUrl, {
        headers: {
          'User-Agent': BROWSER_UA,
          'Accept': '*/*',
          'Referer': mapsUrl,
        },
      });
      const text = await apiResponse.text();
      const jsonText = text.replace(/^\)\]\}'?\n?/, '');
      const data = JSON.parse(jsonText);
      const apiPlaces = parseGetlistResponse(data);
      if (apiPlaces.length > 0) return apiPlaces;
    } catch {
      // Fall through to HTML parsing
    }
  }

  // Regex-based HTML parsing as last resort
  const nameCoordPattern =
    /"([^"]{2,80})"\s*,\s*(?:(?:null|"[^"]*")\s*,\s*)*\[null,null,(-?\d+\.\d+),(-?\d+\.\d+)\]/g;
  let ncMatch;
  while ((ncMatch = nameCoordPattern.exec(html)) !== null) {
    const name = ncMatch[1];
    const lat = parseFloat(ncMatch[2]);
    const lng = parseFloat(ncMatch[3]);
    if (!name.startsWith('http') && !name.startsWith('0x') && !name.includes('\\u') &&
        name.length > 1 && name.length < 80 &&
        Math.abs(lat) <= 90 && Math.abs(lng) <= 180 &&
        !places.some(p => p.name === name)) {
      places.push({
        name, address: '', lat, lng,
        googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
      });
    }
  }

  return places;
}

function googleMapsImportPlugin(): Plugin {
  return {
    name: 'google-maps-import',
    configureServer(server) {
      server.middlewares.use('/api/import', async (req, res) => {
        const url = new URL(req.url!, `http://${req.headers.host}`);
        const mapsUrl = url.searchParams.get('url');

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Access-Control-Allow-Origin', '*');

        if (req.method === 'OPTIONS') {
          res.statusCode = 200;
          res.end();
          return;
        }

        if (!mapsUrl) {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'Missing url parameter' }));
          return;
        }

        if (!mapsUrl.includes('google.com/maps')) {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'Not a valid Google Maps URL' }));
          return;
        }

        try {
          let places: ParsedPlace[] = [];

          // Strategy 1: Extract list ID and call getlist API directly
          const listId = extractListId(mapsUrl);
          if (listId) {
            console.log(`[import] Trying getlist API for list: ${listId}`);
            places = await fetchViaGetlistApi(listId);
          }

          // Strategy 2: Fall back to HTML scraping
          if (places.length === 0) {
            console.log('[import] Falling back to HTML scraping');
            places = await fetchViaHtmlScraping(mapsUrl);
          }

          if (places.length === 0) {
            res.statusCode = 200;
            res.end(JSON.stringify({
              places: [],
              message: "Couldn't extract places from this URL. The list may be private or empty. Try CSV import instead.",
            }));
            return;
          }

          res.statusCode = 200;
          res.end(JSON.stringify({ places, count: places.length }));
        } catch (e) {
          console.error('Import error:', e);
          res.statusCode = 500;
          res.end(JSON.stringify({
            error: 'Failed to fetch or parse the Google Maps list. Try CSV import instead.',
          }));
        }
      });
    },
  };
}

export default defineConfig({
  base: '/studio/playground/sophies-choice/',
  plugins: [react(), tailwindcss(), googleMapsImportPlugin()],
})
