/** One module per interface. Shipping Company and Cargo Owner modules can be added beside this one. */
import { Anchor, ChartColumn, CloudRainWind, Container, LayoutDashboard, Route, Scale, Settings, Ship, TrafficCone, TrendingUp, Warehouse } from 'lucide-react';
import Overview from '../pages/Overview/Overview.jsx';
import VesselTraffic from '../pages/VesselTraffic/VesselTraffic.jsx';
import BerthManagement from '../pages/BerthManagement/BerthManagement.jsx';
import CargoOperations from '../pages/CargoOperations/CargoOperations.jsx';
import Inventory from '../pages/Inventory/Inventory.jsx';
import DemandForecast from '../pages/DemandForecast/DemandForecast.jsx';
import SupplyDemand from '../pages/SupplyDemand/SupplyDemand.jsx';
import Congestion from '../pages/Congestion/Congestion.jsx';
import RiskWeather from '../pages/RiskWeather/RiskWeather.jsx';
import CoastalRoutes from '../pages/CoastalRoutes/CoastalRoutes.jsx';
import Reports from '../pages/Reports/Reports.jsx';
import SettingsPage from '../pages/Settings/Settings.jsx';

export const PORT_AUTHORITY = {
  name: 'Port Authority',
  routes: [
    { path: '', label: 'Overview', icon: LayoutDashboard, page: Overview },
    { path: 'vessels', label: 'Vessel Traffic', icon: Ship, page: VesselTraffic },
    { path: 'berths', label: 'Berth Management', icon: Anchor, page: BerthManagement },
    { path: 'cargo', label: 'Cargo Operations', icon: Container, page: CargoOperations },
    { path: 'inventory', label: 'Inventory', icon: Warehouse, page: Inventory },
    { path: 'forecast', label: 'Demand Forecast', icon: TrendingUp, page: DemandForecast },
    { path: 'supply-demand', label: 'Supply-Demand Analysis', icon: Scale, page: SupplyDemand },
    { path: 'congestion', label: 'Port Congestion', icon: TrafficCone, page: Congestion },
    { path: 'risks', label: 'Risk & Weather', icon: CloudRainWind, page: RiskWeather },
    { path: 'routes', label: 'Coastal Routes', icon: Route, page: CoastalRoutes },
    { path: 'reports', label: 'Analytics & Reports', icon: ChartColumn, page: Reports },
    { path: 'settings', label: 'Settings', icon: Settings, page: SettingsPage },
  ],
};
