import { useEffect } from 'react';
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import { portById } from '../../data/ports';
import { pointAt, travelled } from '../../utils/geo';

const vesselIcon = L.divIcon({ className: '', html: '<div class="vessel-pin"></div>', iconSize: [22, 22], iconAnchor: [11, 11] });
const portIcon = L.divIcon({ className: '', html: '<div class="port-pin"></div>', iconSize: [12, 12], iconAnchor: [6, 6] });

function Fit({ route, id }) {
  const map = useMap();
  useEffect(() => { map.fitBounds(L.latLngBounds(route), { padding: [40, 40] }); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setTimeout(() => map.invalidateSize(), 100); }, [map]);
  return null;
}

export default function ShipmentMap({ shipment }) {
  const pos = pointAt(shipment.route, shipment.progress);
  const src = portById(shipment.source), dst = portById(shipment.destination);
  return (
    <MapContainer center={pos} zoom={6} className="h-[420px] w-full rounded-xl" scrollWheelZoom>
      <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Fit route={shipment.route} id={shipment.id} />
      <Polyline positions={shipment.route} pathOptions={{ color: '#799bb9', weight: 3, dashArray: '6 8' }} />
      <Polyline positions={travelled(shipment.route, shipment.progress)} pathOptions={{ color: '#b89f47', weight: 4 }} />
      <Marker position={[src.lat, src.lng]} icon={portIcon}><Tooltip permanent direction="top">{src.city}</Tooltip></Marker>
      <Marker position={[dst.lat, dst.lng]} icon={portIcon}><Tooltip permanent direction="top">{dst.city}</Tooltip></Marker>
      <Marker position={pos} icon={vesselIcon}><Tooltip direction="right">{shipment.vessel}</Tooltip></Marker>
    </MapContainer>
  );
}
