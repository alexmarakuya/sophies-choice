export interface ParsedPlace {
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  googleMapsUrl?: string;
}

/**
 * Parse Google Maps list HTML response to extract place data.
 * Google embeds place data as deeply nested arrays in the page HTML.
 * This is fragile and may break when Google changes their format.
 */
export function parseGoogleMapsListHtml(html: string): ParsedPlace[] {
  const places: ParsedPlace[] = [];

  try {
    // Strategy 1: Look for the embedded data arrays that contain place info.
    // Google Maps embeds data in script tags as nested arrays.
    // Place entries typically contain: [name, address, [null, null, lat, lng], ...]

    // Collect coordinate blocks: [null,null,lat,lng]
    const coordPattern = /\[null,null,(-?\d+\.\d+),(-?\d+\.\d+)\]/g;
    const coords: { lat: number; lng: number }[] = [];
    let coordMatch;
    while ((coordMatch = coordPattern.exec(html)) !== null) {
      const lat = parseFloat(coordMatch[1]);
      const lng = parseFloat(coordMatch[2]);
      // Filter out obviously wrong coordinates
      if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        // Avoid duplicates
        if (!coords.some((c) => c.lat === lat && c.lng === lng)) {
          coords.push({ lat, lng });
        }
      }
    }

    // Strategy 2: Extract place names from the known pattern.
    // In Google Maps list HTML, place names appear in patterns like:
    // ["placeName",["address",...],null,[null,null,lat,lng]]
    // or in the page title/metadata

    // Try to find names near coordinate data. Google embeds them as:
    // ...,"PlaceName",null,null,...[null,null,lat,lng]...
    // Let's look for quoted strings followed by coordinate blocks
    const nameCoordPattern =
      /"([^"]{2,80})"\s*,\s*(?:(?:null|"[^"]*")\s*,\s*)*\[null,null,(-?\d+\.\d+),(-?\d+\.\d+)\]/g;
    let ncMatch;
    while ((ncMatch = nameCoordPattern.exec(html)) !== null) {
      const name = ncMatch[1];
      const lat = parseFloat(ncMatch[2]);
      const lng = parseFloat(ncMatch[3]);
      // Filter out internal Google identifiers and URLs
      if (
        !name.startsWith('http') &&
        !name.startsWith('0x') &&
        !name.includes('\\u') &&
        name.length > 1 &&
        name.length < 80 &&
        Math.abs(lat) <= 90 &&
        Math.abs(lng) <= 180
      ) {
        // Avoid duplicates
        if (!places.some((p) => p.name === name)) {
          places.push({
            name,
            address: '',
            lat,
            lng,
            googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
          });
        }
      }
    }

    // Strategy 3: If strategy 2 didn't find much, try extracting from
    // the page's structured data or aria labels
    if (places.length === 0) {
      // Look for place data in a different format commonly used in 2025
      // Google sometimes embeds data as: [["0x...",lat,lng],"PlaceName","Address",...]
      const altPattern =
        /\["0x[0-9a-f]+(?::[0-9a-f]+)?",(-?\d+\.\d+),(-?\d+\.\d+)\](?:\s*,\s*"([^"]{2,80})")?(?:\s*,\s*"([^"]{2,200})")?/g;
      let altMatch;
      while ((altMatch = altPattern.exec(html)) !== null) {
        const lat = parseFloat(altMatch[1]);
        const lng = parseFloat(altMatch[2]);
        const name = altMatch[3] || '';
        const address = altMatch[4] || '';

        if (name && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
          if (!places.some((p) => p.name === name)) {
            places.push({
              name,
              address,
              lat,
              lng,
              googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
            });
          }
        }
      }
    }

    // Strategy 4: Look for place names in the common Google Maps list format
    // where names appear between specific delimiters
    if (places.length === 0) {
      // Try parsing the window.__INIT_DATA__ or similar embedded data
      const initDataMatch = html.match(/window\.__[A-Z_]+__\s*=\s*(\[[\s\S]*?\]);\s*<\/script>/);
      if (initDataMatch) {
        try {
          const data = JSON.parse(initDataMatch[1]);
          extractFromNestedArray(data, places);
        } catch {
          // JSON parse failed, try a more lenient approach
        }
      }
    }

    // If we found coords but no names, create unnamed entries
    if (places.length === 0 && coords.length > 0) {
      coords.forEach((c, i) => {
        places.push({
          name: `Place ${i + 1}`,
          address: '',
          lat: c.lat,
          lng: c.lng,
          googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`,
        });
      });
    }
  } catch (e) {
    console.error('Failed to parse Google Maps HTML:', e);
  }

  return places;
}

function extractFromNestedArray(data: unknown, places: ParsedPlace[]): void {
  if (!Array.isArray(data)) return;

  for (const item of data) {
    if (Array.isArray(item)) {
      // Check if this looks like a place entry: has a string name and coordinate pair
      const hasName = typeof item[0] === 'string' || typeof item[1] === 'string';
      const hasCoords = item.some(
        (sub: unknown) =>
          Array.isArray(sub) &&
          sub.length >= 4 &&
          sub[0] === null &&
          sub[1] === null &&
          typeof sub[2] === 'number' &&
          typeof sub[3] === 'number'
      );

      if (hasName && hasCoords) {
        const name = typeof item[0] === 'string' ? item[0] : typeof item[1] === 'string' ? item[1] : '';
        const coordArr = item.find(
          (sub: unknown) =>
            Array.isArray(sub) &&
            sub.length >= 4 &&
            sub[0] === null &&
            sub[1] === null &&
            typeof sub[2] === 'number' &&
            typeof sub[3] === 'number'
        );

        if (name && coordArr && !places.some((p) => p.name === name)) {
          places.push({
            name,
            address: '',
            lat: coordArr[2],
            lng: coordArr[3],
          });
        }
      }

      extractFromNestedArray(item, places);
    }
  }
}

/**
 * Resolve a short Google Maps URL to its full form.
 * e.g., https://maps.app.goo.gl/xxx → https://www.google.com/maps/placelists/list/xxx
 */
export async function resolveGoogleMapsUrl(shortUrl: string): Promise<string> {
  const response = await fetch(shortUrl, { redirect: 'follow' });
  return response.url;
}
