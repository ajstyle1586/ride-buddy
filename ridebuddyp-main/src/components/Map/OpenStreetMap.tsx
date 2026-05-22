import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, useMapEvents } from "react-leaflet";
import L, { LatLngExpression } from "leaflet";
import "leaflet/dist/leaflet.css";
import { Loader2, Search, RefreshCw, MapPin, AlertCircle, Navigation } from "lucide-react";

type OpenStreetMapMode = "view" | "select-pickup" | "select-drop";

interface LocationResult {
  display_name: string;
  lat: string;
  lon: string;
}

interface OpenStreetMapProps {
  pickupLat?: number;
  pickupLng?: number;
  dropLat?: number;
  dropLng?: number;
  riderLat?: number;
  riderLng?: number;
  onPickupSelect?: (lat: number, lng: number, address: string) => void;
  onDropSelect?: (lat: number, lng: number, address: string) => void;
  mode?: OpenStreetMapMode;
  className?: string;
}

const defaultCenter: LatLngExpression = [22.2946, 73.2270];

const createMarkerIcon = (color: string, label: string) =>
  L.divIcon({
    className: "custom-marker",
    html: `
      <div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;background:${color};border:2px solid white;box-shadow:0 4px 12px rgba(0,0,0,0.18);">
        <span style="color:white;font-size:14px;font-weight:700;">${label}</span>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });

const riderIcon = L.divIcon({
  className: "rider-marker",
  html: `
    <div style="width:42px;height:42px;border-radius:50%;background:#0d9488;border:3px solid white;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(13,148,136,0.35);">
      <svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" fill=\"none\" stroke=\"white\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">
        <path d=\"M12 2C8.686 2 6 4.686 6 8c0 3.314 2.686 6 6 6s6-2.686 6-6c0-3.314-2.686-6-6-6z\" />
        <path d=\"M6 20c0-2.21 2.686-4 6-4s6 1.79 6 4\" />
      </svg>
    </div>
  `,
  iconSize: [42, 42],
  iconAnchor: [21, 21],
});

const userIcon = L.divIcon({
  className: "user-location-marker",
  html: `
    <div style="width:24px;height:24px;border-radius:50%;background:#2563eb;border:2px solid white;box-shadow:0 3px 10px rgba(37,99,235,0.4);"></div>
  `,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const tileLayerUrl = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

const MapViewUpdater = ({ center, zoom }: { center: LatLngExpression; zoom: number }) => {
  const map = useMap();

  useEffect(() => {
    map.setView(center, zoom, { animate: true });
  }, [center, zoom, map]);

  return null;
};

const MapClickHandler = ({
  mode,
  onPickupSelect,
  onDropSelect,
  onLocalSelect,
  setBusy,
  setError,
}: {
  mode: OpenStreetMapMode;
  onPickupSelect?: (lat: number, lng: number, address: string) => void;
  onDropSelect?: (lat: number, lng: number, address: string) => void;
  onLocalSelect?: (lat: number, lng: number, address: string) => void;
  setBusy: (value: boolean) => void;
  setError: (value: string | null) => void;
}) => {
  useMapEvents({
    click: async (event) => {
      if (mode === "view") return;
      const { lat, lng } = event.latlng;
      const callback = mode === "select-pickup" ? onPickupSelect : onDropSelect;
      if (!callback) return;

      try {
        setBusy(true);
        const reverseUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat.toFixed(6)}&lon=${lng.toFixed(6)}&zoom=18&addressdetails=1`;
        const response = await fetch(reverseUrl, {
          headers: { "Accept": "application/json" },
        });
        const data = await response.json();
        const address = data?.display_name || `Lat ${lat.toFixed(5)}, Lon ${lng.toFixed(5)}`;
        onLocalSelect?.(lat, lng, address);
        callback(lat, lng, address);
      } catch (error) {
        setError("Unable to resolve the selected location. Try again or use search.");
      } finally {
        setBusy(false);
      }
    },
  });

  return null;
};

const OpenStreetMap = ({
  pickupLat,
  pickupLng,
  dropLat,
  dropLng,
  riderLat,
  riderLng,
  onPickupSelect,
  onDropSelect,
  mode = "view",
  className = "",
}: OpenStreetMapProps) => {
  const [mapCenter, setMapCenter] = useState<LatLngExpression>(defaultCenter);
  const [zoom, setZoom] = useState(13);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<LocationResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [routeInfo, setRouteInfo] = useState<{ distance: number; duration: number; coordinates: LatLngExpression[] } | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [geolocationError, setGeolocationError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedPin, setSelectedPin] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const effectiveRiderLocation = useMemo(() => {
    if (riderLat !== undefined && riderLng !== undefined) {
      return { lat: riderLat, lng: riderLng };
    }
    return userLocation;
  }, [riderLat, riderLng, userLocation]);

  const pickupPosition = pickupLat !== undefined && pickupLng !== undefined ? [pickupLat, pickupLng] as LatLngExpression : null;
  const dropPosition = dropLat !== undefined && dropLng !== undefined ? [dropLat, dropLng] as LatLngExpression : null;
  const riderPosition = effectiveRiderLocation ? [effectiveRiderLocation.lat, effectiveRiderLocation.lng] as LatLngExpression : null;
  const selectionPosition =
    mode !== "view"
      ? ((mode === "select-pickup" ? pickupPosition : dropPosition) ||
          (selectedPin ? [selectedPin.lat, selectedPin.lng] as LatLngExpression : null))
      : null;

  const locationMessage = useMemo(() => {
    if (geolocationError) return geolocationError;
    if (!navigator.geolocation) return "Geolocation is not supported by your browser.";
    return null;
  }, [geolocationError]);

  const centerMap = useCallback((lat: number, lng: number, zoomLevel = 14) => {
    setMapCenter([lat, lng]);
    setZoom(zoomLevel);
  }, []);

  const executeSearch = useCallback(async () => {
    if (!searchTerm.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      setSearchError(null);
      setSearchLoading(true);
      const searchUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=6&q=${encodeURIComponent(searchTerm.trim())}`;
      const response = await fetch(searchUrl, {
        headers: { "Accept": "application/json" },
      });
      const results: LocationResult[] = await response.json();
      setSearchResults(results || []);
      if (!results || results.length === 0) {
        setSearchError("No matching locations found.");
      }
    } catch (error) {
      setSearchError("Location search failed. Try again in a moment.");
    } finally {
      setSearchLoading(false);
    }
  }, [searchTerm]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (searchTerm.trim().length >= 3) {
        executeSearch();
      } else {
        setSearchResults([]);
        setSearchError(null);
      }
    }, 450);

    return () => window.clearTimeout(timeout);
  }, [searchTerm, executeSearch]);

  const fetchRoute = useCallback(async () => {
    if (!pickupPosition || !dropPosition) {
      setRouteInfo(null);
      setRouteError(null);
      return;
    }

    try {
      setRouteError(null);
      const url = `https://router.project-osrm.org/route/v1/driving/${pickupLng},${pickupLat};${dropLng},${dropLat}?overview=full&geometries=geojson&annotations=distance,duration`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("Route service unavailable.");
      const data = await response.json();
      if (data.code !== "Ok" || !data.routes?.length) {
        throw new Error("No valid route found.");
      }
      const route = data.routes[0];
      const coordinates = route.geometry.coordinates.map((coordinate: [number, number]) => [coordinate[1], coordinate[0]] as LatLngExpression);
      setRouteInfo({
        distance: route.distance,
        duration: route.duration,
        coordinates,
      });
    } catch (error) {
      setRouteInfo(null);
      setRouteError("Unable to load route. Please verify pickup and drop locations.");
    }
  }, [pickupLat, pickupLng, dropLat, dropLng, pickupPosition, dropPosition]);

  useEffect(() => {
    fetchRoute();
  }, [fetchRoute]);

  useEffect(() => {
    if (!navigator.geolocation) {
      setGeolocationError("Geolocation is not supported by your browser.");
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setGeolocationError("Location permission denied. Allow location access for live tracking.");
        } else {
          setGeolocationError("Unable to retrieve your location.");
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 10000,
      },
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (riderPosition) {
      centerMap(riderPosition[0], riderPosition[1], 14);
    } else if (pickupPosition) {
      centerMap(pickupPosition[0], pickupPosition[1], 13);
    }
  }, [riderPosition, pickupPosition, centerMap]);

  const handleSearchSelect = (result: LocationResult) => {
    const lat = Number(result.lat);
    const lng = Number(result.lon);
    centerMap(lat, lng, 15);
    setSearchResults([]);
    setSearchTerm(result.display_name);
    setSelectedPin({ lat, lng, address: result.display_name });

    if (mode === "select-pickup" && onPickupSelect) {
      onPickupSelect(lat, lng, result.display_name);
    }
    if (mode === "select-drop" && onDropSelect) {
      onDropSelect(lat, lng, result.display_name);
    }
  };

  const handleLocateClick = () => {
    if (effectiveRiderLocation) {
      centerMap(effectiveRiderLocation.lat, effectiveRiderLocation.lng, 15);
      return;
    }
    if (!userLocation) {
      setGeolocationError("Waiting for location access...");
      return;
    }
    centerMap(userLocation.lat, userLocation.lng, 15);
  };

  const hasSelectionMode = mode !== "view";

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div className="absolute left-4 top-4 z-30 w-[calc(100%-2rem)] max-w-xl rounded-2xl border border-slate-200 bg-white/90 shadow-lg backdrop-blur-md p-4 text-sm text-slate-700">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-slate-900 font-semibold">
              <Search className="w-4 h-4" />
              <span>{hasSelectionMode ? "Search a pickup or drop location" : "Search a location"}</span>
            </div>
            <button
              type="button"
              onClick={handleLocateClick}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-slate-700 transition hover:bg-slate-200"
            >
              <RefreshCw className="w-4 h-4" />
              Locate
            </button>
          </div>

          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setSearchError(null);
              }}
              placeholder="Enter address, campus landmark, or street"
              className="w-full bg-transparent outline-none text-sm text-slate-800"
            />
          </label>

          {searchLoading && (
            <div className="flex items-center gap-2 text-slate-600">
              <Loader2 className="w-4 h-4 animate-spin" /> Searching...
            </div>
          )}

          {searchError && (
            <div className="flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="w-4 h-4" />
              {searchError}
            </div>
          )}

          {searchResults.length > 0 && (
            <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-inner">
              {searchResults.map((result) => (
                <button
                  key={`${result.lat}-${result.lon}`}
                  type="button"
                  onClick={() => handleSearchSelect(result)}
                  className="w-full rounded-xl px-3 py-2 text-left text-sm text-slate-800 transition hover:bg-slate-100"
                >
                  <div className="font-medium">{result.display_name}</div>
                  <div className="text-xs text-slate-500">{Number(result.lat).toFixed(5)}, {Number(result.lon).toFixed(5)}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="absolute right-4 top-4 z-20 flex flex-col items-end gap-2">
        {(routeInfo || routeError || locationMessage || busy) && (
          <div className="rounded-2xl border border-slate-200 bg-white/90 p-3 text-left text-sm text-slate-800 shadow-lg backdrop-blur-md max-w-xs">
            {busy && (
              <div className="flex items-center gap-2 text-slate-700">
                <Loader2 className="w-4 h-4 animate-spin" />
                Updating map...
              </div>
            )}
            {routeInfo && !busy && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  <Navigation className="w-4 h-4 text-slate-900" />
                  Route info
                </div>
                <div className="text-slate-600">Distance: {(routeInfo.distance / 1000).toFixed(1)} km</div>
                <div className="text-slate-600">ETA: {Math.ceil(routeInfo.duration / 60)} min</div>
              </div>
            )}
            {routeError && (
              <div className="text-sm text-destructive">{routeError}</div>
            )}
            {locationMessage && !busy && (
              <div className="text-sm text-slate-600">{locationMessage}</div>
            )}
          </div>
        )}
      </div>

      <div className="relative min-h-[320px] h-full w-full rounded-xl overflow-hidden border border-slate-200">
        <MapContainer center={mapCenter} zoom={zoom} scrollWheelZoom className="h-full w-full">
          <MapViewUpdater center={mapCenter} zoom={zoom} />
          <TileLayer url={tileLayerUrl} attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' />

          {pickupPosition && (
            <Marker position={pickupPosition} icon={createMarkerIcon("#22c55e", "P")}> 
              <Popup>Pickup location</Popup>
            </Marker>
          )}

          {dropPosition && (
            <Marker position={dropPosition} icon={createMarkerIcon("#ef4444", "D")}>
              <Popup>Drop location</Popup>
            </Marker>
          )}

          {riderPosition && (
            <Marker position={riderPosition} icon={riderIcon}>
              <Popup>Rider / current location</Popup>
            </Marker>
          )}

          {routeInfo && (
            <Polyline pathOptions={{ color: "#0d9488", weight: 5, opacity: 0.85 }} positions={routeInfo.coordinates} />
          )}

          {riderPosition && pickupPosition && (
            <Polyline pathOptions={{ color: "#3b82f6", weight: 3, dashArray: "8 8", opacity: 0.7 }} positions={[riderPosition, pickupPosition]} />
          )}

          {selectionPosition && (
            <Marker position={selectionPosition} icon={createMarkerIcon("#2563eb", mode === "select-pickup" ? "P" : "D")}>
              <Popup>{mode === "select-pickup" ? "Selected pickup" : "Selected drop"}</Popup>
            </Marker>
          )}

          {hasSelectionMode && (
            <MapClickHandler
              mode={mode}
              onPickupSelect={onPickupSelect}
              onDropSelect={onDropSelect}
              onLocalSelect={setSelectedPin}
              setBusy={setBusy}
              setError={setSearchError}
            />
          )}
        </MapContainer>
      </div>
    </div>
  );
};

export default OpenStreetMap;
