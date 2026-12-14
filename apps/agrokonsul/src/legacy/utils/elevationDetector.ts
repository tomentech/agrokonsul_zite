export interface ParsedMapCoordinates {
  lat: number;
  lng: number;
  earthAltitudeMeters?: number;
  isShortLink?: boolean;
  source: 'google_earth' | 'google_maps_pin' | 'google_maps_viewport' | 'query_param' | 'coordinates';
}

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Extracts latitude, longitude, and optional Google Earth altitude (meters)
 * from Google Maps URLs, Google Earth URLs, or raw coordinate strings.
 */
export function parseLocationFromMapsUrl(rawInput: string): ParsedMapCoordinates | null {
  const input = rawInput.trim();
  if (!input) return null;

  if (/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|earth\.app\.goo\.gl)\//i.test(input)) {
    return {
      lat: 0,
      lng: 0,
      isShortLink: true,
      source: 'google_maps_viewport',
    };
  }

  // 1. Google Earth Web URL: .../@lat,lng,altitudea,distanced,...
  const earthMatch = input.match(
    /earth\.google\.com\/web\/[^@]*@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)a/i
  );
  if (earthMatch) {
    const lat = Number(earthMatch[1]);
    const lng = Number(earthMatch[2]);
    const alt = Number(earthMatch[3]);
    if (isValidLatLng(lat, lng)) {
      return {
        lat,
        lng,
        earthAltitudeMeters: Number.isFinite(alt) ? Math.round(alt) : undefined,
        source: 'google_earth',
      };
    }
  }

  // 2. Google Maps exact place pin: !3dLAT!4dLNG
  const pinMatch = input.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (pinMatch) {
    const lat = Number(pinMatch[1]);
    const lng = Number(pinMatch[2]);
    if (isValidLatLng(lat, lng)) {
      return { lat, lng, source: 'google_maps_pin' };
    }
  }

  // 3. Google Maps viewport or Earth without 'a' suffix: @LAT,LNG
  const atMatch = input.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidLatLng(lat, lng)) {
      return { lat, lng, source: 'google_maps_viewport' };
    }
  }

  // 4. Query parameter style: ?q=LAT,LNG / &query=LAT,LNG / ?ll=LAT,LNG / ?center=LAT,LNG
  const queryMatch = input.match(
    /[?&](?:q|query|ll|center|sll)=(-?\d+(?:\.\d+)?)(?:%2C|,)\s*(-?\d+(?:\.\d+)?)/i
  );
  if (queryMatch) {
    const lat = Number(queryMatch[1]);
    const lng = Number(queryMatch[2]);
    if (isValidLatLng(lat, lng)) {
      return { lat, lng, source: 'query_param' };
    }
  }

  // 5. Raw coordinates: "-7.6012, 111.9485"
  const rawMatch = input.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (rawMatch) {
    const lat = Number(rawMatch[1]);
    const lng = Number(rawMatch[2]);
    if (isValidLatLng(lat, lng)) {
      return { lat, lng, source: 'coordinates' };
    }
  }

  return null;
}

export function buildLandMapHref(rawLink?: string): string {
  const trimmed = (rawLink ?? '').trim();
  if (!trimmed) return 'https://www.google.com/maps';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
}
