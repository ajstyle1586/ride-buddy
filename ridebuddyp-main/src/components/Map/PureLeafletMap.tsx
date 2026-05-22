import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface PureLeafletMapProps {
  pickupLat?: number;
  pickupLng?: number;
  dropLat?: number;
  dropLng?: number;
  riderLat?: number;
  riderLng?: number;
  className?: string;
  showRoute?: boolean;
}

// Create custom marker icons
const createMarkerIcon = (color: string, size: number = 20) => {
  return L.divIcon({
    className: "custom-marker",
    html: `<div style="
      width: ${size}px;
      height: ${size}px;
      background-color: ${color};
      border: 3px solid white;
      border-radius: 50%;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    "></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

const riderMarkerIcon = L.divIcon({
  className: "rider-marker",
  html: `<div style="
    width: 40px;
    height: 40px;
    background-color: #0d9488;
    border: 3px solid white;
    border-radius: 50%;
    box-shadow: 0 4px 12px rgba(13, 148, 136, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
  ">
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="18.5" cy="17.5" r="3.5"/>
      <circle cx="5.5" cy="17.5" r="3.5"/>
      <circle cx="15" cy="5" r="1"/>
      <path d="M12 17.5V14l-3-3 4-3 2 3h2"/>
    </svg>
  </div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

const PureLeafletMap = ({
  pickupLat,
  pickupLng,
  dropLat,
  dropLng,
  riderLat,
  riderLng,
  className = "",
  showRoute = true,
}: PureLeafletMapProps) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{
    pickup?: L.Marker;
    drop?: L.Marker;
    rider?: L.Marker;
  }>({});
  const polylinesRef = useRef<L.Polyline[]>([]);
  const [mounted, setMounted] = useState(false);

  // Default center - Parul University
  const defaultCenter: L.LatLngTuple = [22.2946, 73.2270];

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: defaultCenter,
      zoom: 15,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    mapRef.current = map;
    setMounted(true);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update markers and routes when props change
  useEffect(() => {
    if (!mapRef.current || !mounted) return;

    const map = mapRef.current;

    // Clear existing markers
    Object.values(markersRef.current).forEach((marker) => marker?.remove());
    markersRef.current = {};

    // Clear existing polylines
    polylinesRef.current.forEach((line) => line.remove());
    polylinesRef.current = [];

    const points: L.LatLngTuple[] = [];

    // Add pickup marker
    if (pickupLat && pickupLng) {
      const marker = L.marker([pickupLat, pickupLng], {
        icon: createMarkerIcon("#22c55e", 20),
      }).addTo(map);
      markersRef.current.pickup = marker;
      points.push([pickupLat, pickupLng]);
    }

    // Add drop marker
    if (dropLat && dropLng) {
      const marker = L.marker([dropLat, dropLng], {
        icon: createMarkerIcon("#ef4444", 20),
      }).addTo(map);
      markersRef.current.drop = marker;
      points.push([dropLat, dropLng]);
    }

    // Add rider marker
    if (riderLat && riderLng) {
      const marker = L.marker([riderLat, riderLng], {
        icon: riderMarkerIcon,
      }).addTo(map);
      markersRef.current.rider = marker;
      points.push([riderLat, riderLng]);
    }

    // Draw routes if enabled
    if (showRoute) {
      // Rider to pickup route (blue dashed)
      if (riderLat && riderLng && pickupLat && pickupLng) {
        const line = L.polyline(
          [
            [riderLat, riderLng],
            [pickupLat, pickupLng],
          ],
          {
            color: "#3b82f6",
            weight: 4,
            opacity: 0.8,
            dashArray: "8, 8",
          }
        ).addTo(map);
        polylinesRef.current.push(line);
      }

      // Pickup to drop route (teal solid)
      if (pickupLat && pickupLng && dropLat && dropLng) {
        const line = L.polyline(
          [
            [pickupLat, pickupLng],
            [dropLat, dropLng],
          ],
          {
            color: "#0d9488",
            weight: 4,
            opacity: 0.9,
          }
        ).addTo(map);
        polylinesRef.current.push(line);
      }
    }

    // Fit bounds to all points
    if (points.length > 0) {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    }
  }, [mounted, pickupLat, pickupLng, dropLat, dropLng, riderLat, riderLng, showRoute]);

  return (
    <div className={`relative ${className}`}>
      <div
        ref={mapContainerRef}
        className="w-full h-full rounded-xl"
        style={{ minHeight: "300px" }}
      />
      
      {/* Live indicator when rider is being tracked */}
      {riderLat && riderLng && (
        <div className="absolute top-3 left-3 z-[1000]">
          <div className="flex items-center gap-2 bg-card/90 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-md">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            <span className="text-xs font-medium text-foreground">Live Tracking</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default PureLeafletMap;
