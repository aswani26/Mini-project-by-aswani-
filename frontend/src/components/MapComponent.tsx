"use client";

import { useEffect, useRef, useState } from "react";
import { Shield, AlertTriangle, MapPin, Navigation, ExternalLink, RefreshCw } from "lucide-react";

declare global {
  interface Window {
    google?: any;
    gm_authFailure?: any;
  }
}

interface IncidentMarker {
  id: string;
  title: string;
  category: string;
  lat: number;
  lng: number;
  status: string;
  description?: string;
}

interface MapComponentProps {
  center?: { lat: number; lng: number };
  zoom?: number;
  markers?: IncidentMarker[];
  height?: string;
  title?: string;
}

const DEFAULT_CENTER = { lat: 9.9312, lng: 76.2673 }; // Central Police Command / Kochi Jurisdiction
const DEFAULT_ZOOM = 13;

const DEFAULT_MARKERS: IncidentMarker[] = [
  {
    id: "hq-1",
    title: "Central Police Command & Dispatch HQ",
    category: "Police HQ",
    lat: 9.9312,
    lng: 76.2673,
    status: "Operational",
    description: "Jurisdictional Police Headquarters & 24/7 SOS Radar Hub",
  },
  {
    id: "inc-1",
    title: "Snatching Incident at Metro Exit",
    category: "Theft & Burglary",
    lat: 9.9380,
    lng: 76.2730,
    status: "Investigating",
    description: "Patrol team dispatched to CCTV grid",
  },
  {
    id: "inc-2",
    title: "Commercial Cyber Fraud Alert",
    category: "Cybercrime",
    lat: 9.9654,
    lng: 76.2981,
    status: "Pending Review",
    description: "Financial phishing unit investigating suspect numbers",
  },
  {
    id: "sos-1",
    title: "Live Emergency SOS Distress Signal",
    category: "Emergency SOS",
    lat: 9.9400,
    lng: 76.2800,
    status: "Active SOS",
    description: "Citizen emergency beacon triggered. Nearest patrol unit en route.",
  },
];

export function MapComponent({
  center = DEFAULT_CENTER,
  zoom = DEFAULT_ZOOM,
  markers = DEFAULT_MARKERS,
  height = "440px",
  title = "Live Jurisdictional Safety & Incident Map",
}: MapComponentProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<IncidentMarker | null>(null);

  const apiKey =
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "";

  useEffect(() => {
    let isMounted = true;

    if (!apiKey) {
      setMapError("Google Maps API key is not configured in environment variables.");
      return;
    }

    // Function to initialize map once google.maps is loaded
    const initializeGoogleMap = () => {
      if (!mapContainerRef.current || !window.google || !window.google.maps) {
        return;
      }

      try {
        const map = new window.google.maps.Map(mapContainerRef.current, {
          center: center,
          zoom: zoom,
          mapTypeId: "roadmap",
          disableDefaultUI: false,
          zoomControl: true,
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: true,
          styles: [
            { elementType: "geometry", stylers: [{ color: "#0f172a" }] },
            { elementType: "labels.text.stroke", stylers: [{ color: "#0f172a" }] },
            { elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
            { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#f8fafc" }] },
            { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#64748b" }] },
            { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#1e293b" }] },
            { featureType: "road", elementType: "geometry", stylers: [{ color: "#334155" }] },
            { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#1e293b" }] },
            { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#dc2626" }] },
            { featureType: "transit", elementType: "geometry", stylers: [{ color: "#1e293b" }] },
            { featureType: "water", elementType: "geometry", stylers: [{ color: "#020617" }] },
          ],
        });

        const infoWindow = new window.google.maps.InfoWindow();

        // Add markers
        markers.forEach((item) => {
          const markerColor =
            item.category === "Emergency SOS"
              ? "#dc2626"
              : item.category === "Police HQ"
              ? "#2563eb"
              : "#f59e0b";

          const googleMarker = new window.google.maps.Marker({
            position: { lat: item.lat, lng: item.lng },
            map: map,
            title: item.title,
            animation: item.category === "Emergency SOS" ? window.google.maps.Animation.BOUNCE : undefined,
          });

          googleMarker.addListener("click", () => {
            if (isMounted) setSelectedMarker(item);

            const contentString = `
              <div style="padding: 8px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 240px; color: #0f172a;">
                <div style="font-size: 10px; font-weight: 800; color: ${markerColor}; text-transform: uppercase; margin-bottom: 2px;">
                  ${item.category} • ${item.status}
                </div>
                <h4 style="font-size: 13px; font-weight: 700; margin: 0 0 4px 0; color: #0f172a;">
                  ${item.title}
                </h4>
                <p style="font-size: 11px; margin: 0 0 6px 0; color: #475569;">
                  ${item.description || "GPS coordinates tracked."}
                </p>
                <a href="https://maps.google.com/?q=${item.lat},${item.lng}" target="_blank" rel="noopener noreferrer" style="font-size: 11px; font-weight: 600; color: #2563eb; text-decoration: none;">
                  Get Directions →
                </a>
              </div>
            `;
            infoWindow.setContent(contentString);
            infoWindow.open(map, googleMarker);
          });
        });

        if (isMounted) {
          setMapLoaded(true);
          setMapError(null);
        }
      } catch (err: any) {
        console.warn("Google Maps Initialization notice:", err);
        if (isMounted) {
          setMapError("Failed to initialize Google Maps API on this device.");
        }
      }
    };

    // Load Google Maps Script if not already present
    const existingScript = document.getElementById("google-maps-script");

    if (window.google && window.google.maps) {
      initializeGoogleMap();
    } else if (!existingScript) {
      const script = document.createElement("script");
      script.id = "google-maps-script";
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places,geometry`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if (isMounted) initializeGoogleMap();
      };
      script.onerror = () => {
        if (isMounted) {
          setMapError("Could not connect to Google Maps service. Please check internet connection.");
        }
      };
      document.head.appendChild(script);
    } else {
      existingScript.addEventListener("load", () => {
        if (isMounted) initializeGoogleMap();
      });
    }

    // Google Maps Auth Failure Global Hook
    (window as any).gm_authFailure = () => {
      if (isMounted) {
        setMapError("Google Maps API key authorization pending or invalid.");
      }
    };

    return () => {
      isMounted = false;
    };
  }, [apiKey, center, zoom, markers]);

  return (
    <div className="relative w-full rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xl bg-slate-900" style={{ height }}>
      
      {/* Map Header Overlay */}
      <div className="absolute top-4 left-4 z-10 glass-card px-3.5 py-2 rounded-2xl flex items-center space-x-2 border border-slate-700/80 bg-slate-900/90 shadow-md">
        <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
        <span className="text-xs font-bold text-white tracking-wide">{title}</span>
      </div>

      {/* Google Maps Container */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Fallback View if API key is not ready or Map fails */}
      {mapError && !mapLoaded && (
        <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center p-6 text-center z-20 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-950/80 border border-red-800 flex items-center justify-center text-red-500">
            <MapPin className="w-6 h-6 animate-pulse" />
          </div>

          <div className="space-y-1 max-w-md">
            <h4 className="text-base font-bold text-white">Jurisdictional Radar Map</h4>
            <p className="text-xs text-slate-400">
              Center: {center.lat.toFixed(4)}° N, {center.lng.toFixed(4)}° E • Central Police Command
            </p>
          </div>

          {/* Quick Location Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-md text-left">
            {markers.slice(0, 2).map((m) => (
              <div key={m.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-red-400 uppercase font-mono">{m.category}</span>
                  <span className="text-[10px] text-slate-500 font-mono">{m.lat.toFixed(2)}N</span>
                </div>
                <div className="text-xs font-bold text-white truncate">{m.title}</div>
                <a
                  href={`https://maps.google.com/?q=${m.lat},${m.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-blue-400 hover:underline flex items-center space-x-1 pt-1"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>

          <a
            href={`https://maps.google.com/?q=${center.lat},${center.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center space-x-2 shadow-lg shadow-red-500/25 transition-all"
          >
            <Navigation className="w-4 h-4" />
            <span>Open Central Jurisdiction on Google Maps</span>
          </a>
        </div>
      )}

      {/* Selected Marker Detail Card Overlay (If Google Maps is active) */}
      {selectedMarker && mapLoaded && (
        <div className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-10 glass-card p-4 rounded-2xl max-w-sm border border-slate-700 bg-slate-900/95 shadow-2xl animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-950 text-red-400 border border-red-800">
                {selectedMarker.category}
              </span>
              <h4 className="text-sm font-bold text-white mt-1.5">{selectedMarker.title}</h4>
              <p className="text-xs text-slate-400 mt-0.5">{selectedMarker.description}</p>
            </div>
            <button
              onClick={() => setSelectedMarker(null)}
              className="text-slate-400 hover:text-white text-xs p-1"
            >
              ✕
            </button>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
            <span className="text-slate-400">Status: <strong className="text-white">{selectedMarker.status}</strong></span>
            <a
              href={`https://maps.google.com/?q=${selectedMarker.lat},${selectedMarker.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1 text-blue-400 hover:underline font-semibold"
            >
              <span>Get Directions</span>
              <Navigation className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

    </div>
  );
}
