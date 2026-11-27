import { Navigate, Route, Routes } from "react-router-dom";

import { ThemeProvider } from "./context/ThemeContext";
import Layout, { nav } from "./components/layout/Layout";

import Overview from "./pages/Overview";
import Fleet from "./pages/Fleet";
import Voyages from "./pages/Voyages";
import CargoRequests from "./pages/CargoRequests";
import CargoManagement from "./pages/CargoManagement";
import Shipments from "./pages/Shipments";
import PortCoordination from "./pages/PortCoordination";
import VesselTracking from "./pages/VesselTracking";
import RoutePlanning from "./pages/RoutePlanning";
import RiskWeather from "./pages/RiskWeather";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Soon from "./pages/Soon";

const BUILT = new Set([
  "",
  "fleet",
  "voyages",
  "cargo-requests",
  "cargo",
  "shipments",
  "ports",
  "tracking",
  "routes",
  "risk",
  "reports",
  "settings",
]);

export default function App() {
  return (
    <ThemeProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Overview />} />
          <Route path="dashboard" element={<Navigate to="/shipping-company" replace />} />
          <Route path="fleet" element={<Fleet />} />
          <Route path="voyages" element={<Voyages />} />
          <Route path="cargo-requests" element={<CargoRequests />} />
          <Route path="cargo" element={<CargoManagement />} />
          <Route path="shipments" element={<Shipments />} />
          <Route path="ports" element={<PortCoordination />} />
          <Route path="tracking" element={<VesselTracking />} />
          <Route path="routes" element={<RoutePlanning />} />
          <Route path="risk" element={<RiskWeather />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<Settings />} />

          {nav
            .filter(([, to]) => !BUILT.has(to))
            .map(([, to]) => (
              <Route
                key={to}
                path={to}
                element={<Soon />}
              />
            ))}

          <Route path="*" element={<Navigate to="/shipping-company" replace />} />
        </Route>
      </Routes>
    </ThemeProvider>
  );
}
