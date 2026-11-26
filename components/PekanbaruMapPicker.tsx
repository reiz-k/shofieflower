'use client';

import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Perbaikan ikon default Leaflet di Next.js
const storeIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const destIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const STORE_COORDS: [number, number] = [0.4665, 101.3562];

function MapClickHandler({ onSelect }: { onSelect: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onSelect(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

function RecenterMap({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom());
  }, [lat, lng, map]);
  return null;
}

export default function PekanbaruMapPicker({
  destLat,
  destLng,
  onLocationChange,
}: {
  destLat: number;
  destLng: number;
  onLocationChange: (lat: number, lng: number) => void;
}) {
  return (
    <div className="w-full h-72 rounded-2xl overflow-hidden border border-[#1E463A]/20 z-0 relative">
      <MapContainer
        center={[destLat, destLng]}
        zoom={13}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickHandler onSelect={onLocationChange} />
        <RecenterMap lat={destLat} lng={destLng} />

        {/* Pin Toko Asal: UIN Suska Riau */}
        <Marker position={STORE_COORDS} icon={storeIcon}>
          <Popup>
            <strong>Toko ShofieFlower</strong>
            <br />
            Area UIN Suska Riau, Panam
          </Popup>
        </Marker>

        {/* Pin Tujuan Customer */}
        <Marker position={[destLat, destLng]} icon={destIcon}>
          <Popup>
            <strong>Titik Antar Pesanan</strong>
            <br />
            {destLat.toFixed(4)}, {destLng.toFixed(4)}
          </Popup>
        </Marker>

        {/* Garis Rute Estimasi */}
        <Polyline
          positions={[STORE_COORDS, [destLat, destLng]]}
          pathOptions={{ color: '#D96B8A', weight: 3, dashArray: '6, 8' }}
        />
      </MapContainer>
    </div>
  );
}