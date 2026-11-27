import { LayoutDashboard, Package, FileText, Ship, MapPinned, Warehouse, TrendingUp, Scale, Bell, BarChart3, Settings } from 'lucide-react';
export const NAV = [
  { to: '', label: 'Overview', icon: LayoutDashboard },
  { to: 'cargo', label: 'My Cargo', icon: Package },
  { to: 'requests', label: 'Transportation Requests', icon: FileText },
  { to: 'shipments', label: 'My Shipments', icon: Ship },
  { to: 'track', label: 'Track Shipments', icon: MapPinned },
  { to: 'inventory', label: 'Inventory', icon: Warehouse },
  { to: 'forecast', label: 'Demand Forecast', icon: TrendingUp },
  { to: 'compare', label: 'Transportation Comparison', icon: Scale },
  { to: 'notifications', label: 'Notifications', icon: Bell },
  { to: 'reports', label: 'Analytics & Reports', icon: BarChart3 },
  { to: 'settings', label: 'Settings', icon: Settings },
];
