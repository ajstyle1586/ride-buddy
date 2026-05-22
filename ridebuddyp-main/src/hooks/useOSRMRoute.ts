import { useState, useEffect, useCallback } from "react";

interface RoutePoint {
  lat: number;
  lng: number;
}

interface RouteResult {
  coordinates: [number, number][];
  distance: number; // in meters
  duration: number; // in seconds
}

interface UseOSRMRouteResult {
  route: [number, number][] | null;
  distance: number | null;
  duration: number | null;
  eta: string | null;
  loading: boolean;
  error: string | null;
}

const AVERAGE_BIKE_SPEED_KMH = 25; // Average bike speed in km/h for fallback

export const formatETA = (seconds: number): string => {
  if (seconds < 60) {
    return "< 1 min";
  }
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
};

export const formatDistance = (meters: number): string => {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
};

const fetchRoute = async (
  from: RoutePoint,
  to: RoutePoint
): Promise<RouteResult | null> => {
  try {
    // OSRM public API - using bike profile
    const url = `https://router.project-osrm.org/route/v1/bike/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error("Failed to fetch route");
    }
    
    const data = await response.json();
    
    if (data.code !== "Ok" || !data.routes || data.routes.length === 0) {
      return null;
    }
    
    const route = data.routes[0];
    const coordinates = route.geometry.coordinates.map(
      (coord: [number, number]) => [coord[1], coord[0]] as [number, number]
    );
    
    return {
      coordinates,
      distance: route.distance,
      duration: route.duration,
    };
  } catch (error) {
    console.error("OSRM routing error:", error);
    return null;
  }
};

// Calculate straight-line distance using Haversine formula
const haversineDistance = (from: RoutePoint, to: RoutePoint): number => {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (from.lat * Math.PI) / 180;
  const φ2 = (to.lat * Math.PI) / 180;
  const Δφ = ((to.lat - from.lat) * Math.PI) / 180;
  const Δλ = ((to.lng - from.lng) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
};

export const useOSRMRoute = (
  from: RoutePoint | null,
  to: RoutePoint | null
): UseOSRMRouteResult => {
  const [route, setRoute] = useState<[number, number][] | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Memoize coordinates to prevent unnecessary recalculations
  const fromLat = from?.lat ?? null;
  const fromLng = from?.lng ?? null;
  const toLat = to?.lat ?? null;
  const toLng = to?.lng ?? null;

  useEffect(() => {
    let cancelled = false;

    const calculateRoute = async () => {
      if (fromLat === null || fromLng === null || toLat === null || toLng === null) {
        setRoute(null);
        setDistance(null);
        setDuration(null);
        return;
      }

      setLoading(true);
      setError(null);

      const fromPoint = { lat: fromLat, lng: fromLng };
      const toPoint = { lat: toLat, lng: toLng };

      const result = await fetchRoute(fromPoint, toPoint);

      if (cancelled) return;

      if (result) {
        setRoute(result.coordinates);
        setDistance(result.distance);
        setDuration(result.duration);
      } else {
        // Fallback to straight line with estimated values
        const straightDistance = haversineDistance(fromPoint, toPoint);
        const estimatedRoadDistance = straightDistance * 1.3;
        const estimatedDuration = (estimatedRoadDistance / 1000 / AVERAGE_BIKE_SPEED_KMH) * 3600;
        
        setRoute([
          [fromLat, fromLng],
          [toLat, toLng],
        ]);
        setDistance(estimatedRoadDistance);
        setDuration(estimatedDuration);
        setError("Using estimated route");
      }

      setLoading(false);
    };

    calculateRoute();

    return () => {
      cancelled = true;
    };
  }, [fromLat, fromLng, toLat, toLng]);

  const eta = duration !== null ? formatETA(duration) : null;

  return { route, distance, duration, eta, loading, error };
};

// Hook for multi-segment routing (rider -> pickup -> drop)
export const useMultiSegmentRoute = (
  riderLocation: RoutePoint | null,
  pickupLocation: RoutePoint | null,
  dropLocation: RoutePoint | null
) => {
  const toPickup = useOSRMRoute(riderLocation, pickupLocation);
  const toDrop = useOSRMRoute(pickupLocation, dropLocation);

  return {
    toPickup,
    toDrop,
    totalDistance: 
      (toPickup.distance || 0) + (toDrop.distance || 0) || null,
    totalDuration:
      (toPickup.duration || 0) + (toDrop.duration || 0) || null,
    totalEta:
      toPickup.duration !== null && toDrop.duration !== null
        ? formatETA(toPickup.duration + toDrop.duration)
        : null,
  };
};
