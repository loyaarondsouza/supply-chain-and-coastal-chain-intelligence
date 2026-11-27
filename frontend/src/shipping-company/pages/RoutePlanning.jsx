import { useState } from 'react'
import { MapContainer, TileLayer, Polyline, CircleMarker, Tooltip } from 'react-leaflet'
import { ports } from '../data/vessels'
import { buildRoutes, riskLabel } from '../data/geo'
import { shippingApi } from '../services/shippingApi'
const goals = [['dist', 'Shortest distance', 'dist'], ['time', 'Fastest', 'hours'], ['cost', 'Lowest cost', 'cost'], ['risk', 'Lowest weather risk', 'risk']]
export default function RoutePlanning() {
  const [from, setFrom] = useState(ports[0]), [to, setTo] = useState(ports[1]), [goal, setGoal] = useState('dist'), [chosen, setChosen] = useState(null), [saved, setSaved] = useState('')
  const routes = buildRoutes(from, to), key = goals.find(g => g[0] === goal)[2]
  const best = routes.length ? routes.reduce((a, b) => b[key] < a[key] ? b : a) : null
  const active = routes.find(r => r.id === (chosen || best?.id))
  const reset = (fn) => (e) => { fn(e.target.value); setChosen(null); setSaved('') }
  const save = async () => { await shippingApi.saveSelectedRoute({ from, to, route: active.id }); setSaved(`${active.name} saved for ${from} to ${to}.`) }
  return (<div className="space-y-4">
    <h1 className="text-2xl font-semibold">Route planning</h1>
    <div className="grid sm:grid-cols-3 gap-3">
      <label className="text-sm">Source port<select className="input mt-1" value={from} onChange={reset(setFrom)}>{ports.map(p => <option key={p}>{p}</option>)}</select></label>
      <label className="text-sm">Destination port<select className="input mt-1" value={to} onChange={reset(setTo)}>{ports.map(p => <option key={p}>{p}</option>)}</select></label>
      <label className="text-sm">Optimize for<select className="input mt-1" value={goal} onChange={reset(setGoal)}>{goals.map(g => <option key={g[0]} value={g[0]}>{g[1]}</option>)}</select></label></div>
    {from === to ? <div className="card text-muted text-sm">Choose two different ports to compare routes.</div> : <>
      <div className="card overflow-x-auto p-0"><table className="w-full text-sm"><thead className="text-left text-muted"><tr>{['Route', 'Distance (nm)', 'Duration (h)', 'Est. cost (USD)', 'Weather risk', ''].map(h => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{routes.map(r => <tr key={r.id} className={`border-t border-line ${r.id === active?.id ? 'bg-bg' : ''}`}><td className="p-3 font-medium">{r.name}{r.id === best.id && <span className="ml-2 text-xs text-accent">Recommended</span>}</td><td className="p-3">{r.dist.toLocaleString()}</td><td className="p-3">{r.hours}</td><td className="p-3">{r.cost.toLocaleString()}</td><td className="p-3">{riskLabel(r.risk)} ({r.risk})</td>
          <td className="p-3"><button className="btn-ghost" onClick={() => { setChosen(r.id); setSaved('') }}>View</button></td></tr>)}</tbody></table></div>
      <div className="flex items-center gap-3"><button className="btn" onClick={save}>Select {active.name}</button>{saved && <span role="status" className="text-sm text-ok">{saved}</span>}</div>
      <div className="card p-0 overflow-hidden h-[28rem]"><MapContainer key={from + to} bounds={active.pts.map(p => p.pos)} boundsOptions={{ padding: [40, 40] }} className="h-full w-full">
        <TileLayer attribution="&copy; OpenStreetMap" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"/>
        <Polyline positions={active.pts.map(p => p.pos)} pathOptions={{ color: '#3d5f8f', weight: 4 }}/>
        {active.pts.map(p => <CircleMarker key={p.name} center={p.pos} radius={p.port ? 8 : 5} pathOptions={{ color: p.port ? '#b89f47' : '#3d5f8f', fillOpacity: 0.9 }}><Tooltip>{p.name}{p.port ? '' : ' (waypoint)'}</Tooltip></CircleMarker>)}
      </MapContainer></div></>}
  </div>)
}
