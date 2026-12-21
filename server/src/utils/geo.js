const EARTH_RADIUS_METERS = 6371000;

export const DEFAULT_GPS_CONFIG = {
  restaurantLat: 16.5507533,
  restaurantLng: 80.6548983,
  allowedRadiusMeters: 60000,
  gpsGeofenceEnabled: true,
};

function parseEnvNumber(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return NaN;
  return Number(raw);
}

/**
 * Read GPS geofence configuration from environment variables with safe defaults.
 */
export function getEnvGpsConfig() {
  const lat = parseEnvNumber(process.env.RESTAURANT_LAT);
  const lng = parseEnvNumber(process.env.RESTAURANT_LNG);
  const radius = parseEnvNumber(process.env.ALLOWED_RADIUS_METERS);
  const enabledEnv = process.env.GPS_GEOFENCE_ENABLED;

  return {
    restaurantLat: Number.isFinite(lat) ? lat : DEFAULT_GPS_CONFIG.restaurantLat,
    restaurantLng: Number.isFinite(lng) ? lng : DEFAULT_GPS_CONFIG.restaurantLng,
    allowedRadiusMeters:
      Number.isFinite(radius) && radius > 0 ? radius : DEFAULT_GPS_CONFIG.allowedRadiusMeters,
    gpsGeofenceEnabled:
      enabledEnv !== undefined && String(enabledEnv).trim() !== ''
        ? String(enabledEnv).toLowerCase() !== 'false'
        : DEFAULT_GPS_CONFIG.gpsGeofenceEnabled,
  };
}

export function formatRadiusLabel(meters) {
  const value = Number(meters) || DEFAULT_GPS_CONFIG.allowedRadiusMeters;
  if (value >= 1000) {
    const km = Number((value / 1000).toFixed(2));
    return `${value.toLocaleString()}m (${km}km)`;
  }
  return `${value}m`;
}

function toRadians(deg) {
  return (Number(deg) * Math.PI) / 180;
}

export function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const rLat1 = toRadians(lat1);
  const rLat2 = toRadians(lat2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(rLat1) * Math.cos(rLat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}
