import { useEffect, useState } from 'react';
import { CircleMarker, MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';

/* Shape differs as well as colour: triangle = incoming, square = docked, diamond = departing. */
const SHAPES = {
  incoming: ['M12 3 21 20H3Z', 'var(--accent)'], waiting: ['M12 3 21 20H3Z', 'var(--warn)'],
  docked: ['M5 5h14v14H5Z', 'var(--good)'], departing: ['M12 2 22 12 12 22 2 12Z', 'var(--series-2)'],
};
export const VesselGlyph = ({ status, size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={SHAPES[status][0]} fill={SHAPES[status][1]} stroke="var(--surface)" strokeWidth="2" /></svg>
);
const icon = (status, selected) => {
  const [d, fill] = SHAPES[status];
  const s = selected ? 30 : 20;
  return L.divIcon({
    className: 'map-marker', iconSize: [s, s], iconAnchor: [s / 2, s / 2],
    html: `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path d="${d}" fill="${fill}" stroke="${selected ? 'var(--text)' : 'var(--surface)'}" stroke-width="2"/></svg>`,
  });
};

function Behaviour({ focus }) {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  const key = focus ? focus.key : null;
  useEffect(() => { if (focus) map.flyTo(focus.position, Math.max(map.getZoom(), 7), { duration: 0.6 }); }, [map, key]);
  return null;
}

/**
 * vessels: [{id,name,status,position}], lines: [{id,path,color,dashed,weight,label,onClick}], ports: [{id,name,lat,lng,color,label}]
 */
export default function PortMap({ center, zoom = 6, vessels = [], lines = [], ports = [], selectedId, onSelect, focus, height = 460, label }) {
  const [tileError, setTileError] = useState(false);
  return (
    <div role="region" aria-label={label} className="relative isolate">
      <MapContainer center={center} zoom={zoom} style={{ height }} scrollWheelZoom>
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' eventHandlers={{ tileerror: () => setTileError(true), tileload: () => setTileError(false) }} />
        {lines.map((l) => (
          <Polyline key={`${l.id}-${l.color}-${l.weight}`} positions={l.path} pathOptions={{ color: l.color || 'var(--accent)', weight: l.weight || 2, dashArray: l.dashed ? '6 6' : undefined }} eventHandlers={l.onClick ? { click: l.onClick } : undefined}>
            {l.label && <Tooltip sticky>{l.label}</Tooltip>}
          </Polyline>
        ))}
        {ports.map((p) => (
          <CircleMarker key={`${p.id}-${p.color}`} center={[p.lat, p.lng]} radius={6} pathOptions={{ color: p.color || 'var(--accent)', fillColor: 'var(--surface)', fillOpacity: 1, weight: 3 }}>
            <Tooltip>{p.label || p.name}</Tooltip>
          </CircleMarker>
        ))}
        {vessels.map((v) => (
          <Marker key={v.id} position={v.position} icon={icon(v.status, v.id === selectedId)} title={`${v.name}, ${v.status}`} alt={`${v.name}, ${v.status}`} eventHandlers={{ click: () => onSelect?.(v.id) }}>
            <Tooltip>{v.name} ({v.status})</Tooltip>
          </Marker>
        ))}
        <Behaviour focus={focus} />
      </MapContainer>
      {tileError && <p role="status" className="absolute top-2 left-1/2 z-[500] -translate-x-1/2 rounded border border-line bg-surface px-3 py-1">Base map tiles are unavailable. Positions and routes are still shown.</p>}
    </div>
  );
}
