import type { VercelRequest, VercelResponse } from '@vercel/node';

const BROWSER_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

interface ParsedPlace {
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  googleMapsUrl?: string;
}

function extractListId(url: string): string | null {
  const placelistMatch = url.match(/placelists\/list\/([A-Za-z0-9_-]+)/);
  if (placelistMatch) return placelistMatch[1];
  const dataMatch = url.match(/!2s([A-Za-z0-9_-]+)/);
  if (dataMatch) return dataMatch[1];
  return null;
}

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
  const jsonText = text.replace(/^\)\]\}'?\n?/, '');

  try {
    const data = JSON.parse(jsonText);
    return parseGetlistResponse(data);
  } catch {
    return [];
  }
}

function parseGetlistResponse(data: unknown): ParsedPlace[] {
  const places: ParsedPlace[] = [];
  if (!Array.isArray(data)) return places;

  function search(arr: unknown[]): void {
    for (const item of arr) {
      if (!Array.isArray(item)) continue;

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
          name, address, lat, lng,
          googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
        });
      }

      search(item);
    }
  }

  search(data);
  return places;
}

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

  const pbMatch = html.match(/entitylist\/getlist\?[^"]*pb=([^"&]+)/);
  if (pbMatch) {
    const pb = decodeURIComponent(pbMatch[1].replace(/\\u003d/g, '=').replace(/\\u0026/g, '&'));
    const apiUrl = `https://www.google.com/maps/preview/entitylist/getlist?authuser=0&hl=en&gl=us&pb=${encodeURIComponent(pb)}`;
    try {
      const apiResponse = await fetch(apiUrl, {
        headers: { 'User-Agent': BROWSER_UA, 'Accept': '*/*', 'Referer': mapsUrl },
      });
      const text = await apiResponse.text();
      const jsonText = text.replace(/^\)\]\}'?\n?/, '');
      const data = JSON.parse(jsonText);
      const apiPlaces = parseGetlistResponse(data);
      if (apiPlaces.length > 0) return apiPlaces;
    } catch {
      // Fall through
    }
  }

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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const url = req.query.url as string;
  if (!url) {
    return res.status(400).json({ error: 'Missing url parameter' });
  }

  if (!url.includes('google.com/maps')) {
    return res.status(400).json({ error: 'Not a valid Google Maps URL' });
  }

  try {
    let places: ParsedPlace[] = [];

    const listId = extractListId(url);
    if (listId) {
      places = await fetchViaGetlistApi(listId);
    }

    if (places.length === 0) {
      places = await fetchViaHtmlScraping(url);
    }

    if (places.length === 0) {
      return res.status(200).json({
        places: [],
        message: "Couldn't extract places from this URL. The list may be private or empty. Try CSV import instead.",
      });
    }

    return res.status(200).json({ places, count: places.length });
  } catch (e) {
    console.error('Import error:', e);
    return res.status(500).json({
      error: 'Failed to fetch or parse the Google Maps list. Try CSV import instead.',
    });
  }
}
