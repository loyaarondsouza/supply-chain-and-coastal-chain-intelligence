import { useLocation } from 'react-router-dom'
import { nav } from '../components/layout/Layout'
export default function Soon() {
  const { pathname } = useLocation()
  const segment = pathname.replace(/^\/shipping-company\/?/, '')
  const name = nav.find(n => n[1] === segment)?.[0] || 'Module'
  return <div className="card"><h1 className="text-xl font-semibold">{name}</h1><p className="text-muted mt-2">This module is not built yet. It will use the same data service as Fleet Management.</p></div>
}
