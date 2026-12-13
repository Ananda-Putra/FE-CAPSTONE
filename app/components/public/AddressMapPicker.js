'use client';
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function AddressMapPicker({ onAddressSelect, initialLat = -7.9797, initialLng = 112.6304 }) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markerRef = useRef(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (mapInstance.current) return;

    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });

    const map = L.map(mapRef.current).setView([initialLat, initialLng], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const marker = L.marker([initialLat, initialLng], { draggable: true }).addTo(map);

    marker.on('dragend', () => {
      const { lat, lng } = marker.getLatLng();
      reverseGeocode(lat, lng);
    });

    map.on('click', (e) => {
      marker.setLatLng(e.latlng);
      reverseGeocode(e.latlng.lat, e.latlng.lng);
    });

    mapInstance.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, []);

  const reverseGeocode = async (lat, lng) => {
    setLoading(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1`
      );
      const data = await res.json();
      const addr = data.address || {};

      onAddressSelect({
      latitude: lat,
      longitude: lng,
      provinsi: addr.state || '',
      kota: addr.city || addr.county || addr.town || '',
      kecamatan: addr.city_district || addr.suburb || addr.town || '',
      kode_pos: addr.postcode || '',
      alamat_lengkap: data.display_name || '',
      });
    } catch (err) {
      console.error('Reverse geocode gagal:', err);
    } finally {
      setLoading(false);
    }
  };

  const searchAddress = async (query) => {
    if (!query) return;
    setLoading(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}&countrycodes=id&limit=1`
      );
      const data = await res.json();
      if (data.length > 0) {
        const { lat, lon } = data[0];
        mapInstance.current.setView([lat, lon], 16);
        markerRef.current.setLatLng([lat, lon]);
        reverseGeocode(lat, lon);
      } else {
        alert('Alamat tidak ditemukan');
      }
    } finally {
      setLoading(false);
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      alert('Browser tidak mendukung GPS');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        mapInstance.current.setView([latitude, longitude], 16);
        markerRef.current.setLatLng([latitude, longitude]);
        reverseGeocode(latitude, longitude);
      },
      (err) => {
        alert('Gagal mengambil lokasi: ' + err.message);
        setLoading(false);
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Cari alamat..."
          className="flex-1 border rounded-lg px-3 py-2 text-sm"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              searchAddress(e.target.value);
            }
          }}
        />
        <button
          type="button"
          onClick={useMyLocation}
          className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm whitespace-nowrap"
        >
          📍 Gunakan Lokasi Saya
        </button>
      </div>
      <div ref={mapRef} className="w-full h-72 rounded-lg border" />
      {loading && <p className="text-xs text-gray-500">Memuat alamat...</p>}
    </div>
  );
}