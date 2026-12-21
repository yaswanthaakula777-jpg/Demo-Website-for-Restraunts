const EARTH_RADIUS_METERS = 6371000;

export const DEFAULT_GPS_CONFIG = {
  restaurantLat: 16.5507533,
  restaurantLng: 80.6548983,
  allowedRadiusMeters: 60000,
  gpsGeofenceEnabled: true,
};

function parseNumericEnv(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return NaN;
  return Number(raw);
}

/**
 * Read Vite GPS geofence configuration from .env with safe fallbacks.
 */
export function getFrontendEnvGpsConfig() {
  const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  const lat = parseNumericEnv(env.VITE_RESTAURANT_LAT);
  const lng = parseNumericEnv(env.VITE_RESTAURANT_LNG);
  const radius = parseNumericEnv(env.VITE_ALLOWED_RADIUS_METERS);
  const enabledEnv = env.VITE_GPS_GEOFENCE_ENABLED;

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

export function formatRadiusDisplay(meters) {
  const value = Number(meters) || getFrontendEnvGpsConfig().allowedRadiusMeters;
  if (value >= 1000) {
    const km = Number((value / 1000).toFixed(2));
    return `${km}km`;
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

export function getCurrentCustomerPosition() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('GPS geolocation is not supported on this device/browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
      },
      (err) => {
        if (err.code === 1) {
          reject(
            new Error(
              'Location permission denied. Please allow GPS location to verify you are inside the restaurant.'
            )
          );
        } else if (err.code === 3) {
          reject(
            new Error(
              'GPS location timed out. Please move near a window or enable high-accuracy location and retry.'
            )
          );
        } else {
          reject(
            new Error(
              'Unable to determine your GPS location. Please turn on device location services and retry.'
            )
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 15000,
      }
    );
  });
}
