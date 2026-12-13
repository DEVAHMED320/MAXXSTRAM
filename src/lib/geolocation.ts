/**
 * IP Geolocation Service
 * استخدام ipapi.co (مجاني - 1000 request/day) أو ip-api.com (مجاني بالكامل)
 */

interface GeolocationData {
  country?: string;
  city?: string;
  countryCode?: string;
  region?: string;
  timezone?: string;
  latitude?: number;
  longitude?: number;
}

const geoCache = new Map<string, GeolocationData>();
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Get geolocation from IP using ip-api.com (free, unlimited for non-commercial)
 */
export async function getGeolocation(ip: string): Promise<GeolocationData> {
  // Skip localhost/private IPs (IPv4 & IPv6)
  if (
    !ip ||
    ip === 'unknown' ||
    ip === '::1' ||
    ip.startsWith('::ffff:127.') ||
    ip.startsWith('127.') ||
    ip.startsWith('192.168.') ||
    ip.startsWith('10.')
  ) {
    return { country: 'Unknown', city: 'Unknown' };
  }

  // Check cache
  const cached = geoCache.get(ip);
  if (cached) {
    return cached;
  }

  try {
    // Using ip-api.com (free, no key required, 45 req/minute)
    const response = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,city,countryCode,regionName,timezone,lat,lon`, {
      signal: AbortSignal.timeout(3000),
    });

    if (!response.ok) {
      throw new Error('Geolocation API failed');
    }

    const data = await response.json();

    if (data.status === 'success') {
      const geo: GeolocationData = {
        country: data.country || 'Unknown',
        city: data.city || 'Unknown',
        countryCode: data.countryCode,
        region: data.regionName,
        timezone: data.timezone,
        latitude: data.lat,
        longitude: data.lon,
      };

      // Cache result
      geoCache.set(ip, geo);

      // Auto-cleanup cache after 24h
      setTimeout(() => geoCache.delete(ip), CACHE_DURATION);

      return geo;
    }

    return { country: 'Unknown', city: 'Unknown' };
  } catch (error) {
    console.error('Geolocation error:', error);
    return { country: 'Unknown', city: 'Unknown' };
  }
}

/**
 * Alternative: ipapi.co (requires API key for more than 1000/day)
 */
export async function getGeolocationIpApi(ip: string, apiKey?: string): Promise<GeolocationData> {
  if (!ip || ip === 'unknown' || ip.startsWith('127.') || ip.startsWith('192.168.')) {
    return { country: 'Unknown', city: 'Unknown' };
  }

  const cached = geoCache.get(ip);
  if (cached) return cached;

  try {
    const url = apiKey 
      ? `https://ipapi.co/${ip}/json/?key=${apiKey}`
      : `https://ipapi.co/${ip}/json/`;

    const response = await fetch(url, { timeout: 3000 } as any);

    if (!response.ok) throw new Error('ipapi.co failed');

    const data = await response.json();

    if (data.country_name) {
      const geo: GeolocationData = {
        country: data.country_name,
        city: data.city,
        countryCode: data.country_code,
        region: data.region,
        timezone: data.timezone,
        latitude: data.latitude,
        longitude: data.longitude,
      };

      geoCache.set(ip, geo);
      setTimeout(() => geoCache.delete(ip), CACHE_DURATION);

      return geo;
    }

    return { country: 'Unknown', city: 'Unknown' };
  } catch (error) {
    console.error('ipapi.co error:', error);
    return { country: 'Unknown', city: 'Unknown' };
  }
}

/**
 * Bulk geolocation for multiple IPs (rate-limited)
 */
export async function bulkGetGeolocation(ips: string[]): Promise<Map<string, GeolocationData>> {
  const results = new Map<string, GeolocationData>();
  
  // Process in batches to respect rate limits (45/minute for ip-api)
  const batchSize = 15;
  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  for (let i = 0; i < ips.length; i += batchSize) {
    const batch = ips.slice(i, i + batchSize);
    
    await Promise.all(
      batch.map(async (ip) => {
        const geo = await getGeolocation(ip);
        results.set(ip, geo);
      })
    );

    // Wait 1 second between batches to respect rate limit
    if (i + batchSize < ips.length) {
      await delay(1000);
    }
  }

  return results;
}
