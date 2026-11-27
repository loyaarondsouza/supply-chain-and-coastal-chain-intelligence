import React from 'react'
import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Polyline, CircleMarker, Popup } from 'react-leaflet'
import { api } from '../services/api'
import { buildRoutes, pointAt, pathLen, hash } from '../data/geo'
export default function VesselTracking() {
  const [vy, setVy] = useState(null), [prog, setProg] = useState(null), [sel, setSel] = useState(null), [fs, setFs] = useState('All')
  const load = () => api.getVoyages().then(setVy)
  useEffect(() => { load(); api.getProgress().then(setProg) }, [])
  useEffect(() => { if (!vy || !prog) return; const t = setInterval(() => setProg(p => { const n = { ...p }; vy.filter(v => v.status === 'In transit').forEach(v => { n[v.id] = Math.min(1, (n[v.id] ?? 0.1) + 0.01) }); return n }), 2000); return () => clearInterval(t) }, [vy, Boolean(prog)])
  useEffect(() => { if (!prog) return; api.saveProgress(prog)
    vy?.filter(v => v.status === 'In transit' && (prog[v.id] ?? 0) >= 1).forEach(v => api.setVoyageStatus(v.id, 'Arrived').then(load)) }, [prog, vy])
  if (!vy || !prog) return <p className="text-muted">Loading vessel positions…</p>
  const items = vy.filter(v => !['Completed', 'Cancelled'].includes(v.status)).map(v => {
    const path = (buildRoutes(v.from, v.to)[0]?.pts || []).map(p => p.pos)
    const moving = ['In transit', 'Delayed'].includes(v.status), f = ['Arrived', 'Unloading'].includes(v.status) ? 1 : moving ? (prog[v.id] ?? 0.1) : 0
    if (path.length < 2) return null
    const { pos, heading } = pointAt(path, f), dev = moving && hash(v.id) % 4 === 3 ? 0.22 : 0
    const speed = v.status === 'In transit' ? 10 + hash(v.id) % 3 : v.status === 'Delayed' ? 5 : 0
    const hrs = speed ? pathLen(path) * (1 - f) / speed : null
    return { ...v, path, pos: [pos[0] + dev, pos[1]], heading, speed, devNm: Math.round(dev * 60), f,
      trail: Array.from({ length: 12 }, (_, i) => pointAt(path, f * i / 11).pos),
      eta: hrs == null ? v.eta : new Date(Date.now() + hrs * 36e5).toISOString().slice(0, 16).replace('T', ' ') } }).filter(Boolean)
  const shown = items.filter(i => fs === 'All' || i.status === fs)
  return (<div className="space-y-4">
    <h1 className="text-2xl font-semibold">Vessel tracking</h1>
    <p className="text-sm text-muted">Positions are simulated from each voyage's route until live AIS data is connected.</p>
    <select className="input max-w-xs" value={fs} onChange={e => setFs(e.target.value)} aria-label="Filter by status"><option>All</option>{[...new Set(items.map(i => i.status))].map(s => <option key={s}>{s}</option>)}</select>
    <div className="grid lg:grid-cols-3 gap-4">
      <div className="space-y-2">{shown.length === 0 && <div className="card text-sm text-muted">No active voyages match this filter.</div>}
        {shown.map(i => <button key={i.id} onClick={() => setSel(i.id)} className={`card w-full text-left text-sm ${sel === i.id ? 'border-brand' : ''}`}><div className="font-medium">{i.vessel} · {i.id}</div><div className="text-muted">{i.status} to {i.to}</div><div>{i.speed} kn · heading {i.heading}° · ETA {i.eta}</div>{i.devNm > 8 && <div className="text-bad">Off planned route by {i.devNm} nm</div>}</button>)}</div>
      <div className="card p-0 overflow-hidden h-[32rem] lg:col-span-2"><MapContainer center={[14, 77]} zoom={5} className="h-full w-full">
        <TileLayer attribution="&copy; OpenStreetMap" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"/>
        {shown.map(i => <React.Fragment key={i.id}><Polyline positions={i.path} pathOptions={{ color: '#3d5f8f', weight: sel === i.id ? 4 : 2, dashArray: '6 6' }}/><Polyline positions={i.trail} pathOptions={{ color: '#b89f47', weight: 3 }}/>
          <CircleMarker center={i.pos} radius={sel === i.id ? 10 : 7} eventHandlers={{ click: () => setSel(i.id) }} pathOptions={{ color: i.devNm > 8 ? '#be3c32' : '#3d5f8f', fillOpacity: 0.9 }}>
            <Popup><b>{i.vessel}</b><br/>{i.speed} kn, heading {i.heading}°<br/>To {i.to}<br/>ETA {i.eta}</Popup></CircleMarker></React.Fragment>)}
      </MapContainer></div></div>
  </div>)
}
