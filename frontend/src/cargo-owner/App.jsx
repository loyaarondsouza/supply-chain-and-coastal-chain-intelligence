import { Navigate, Route, Routes, useNavigate } from "react-router-dom";

import { ThemeProvider } from "./context/ThemeContext";
import { AppProvider } from "./context/AppContext";
import AppLayout from "./components/layout/AppLayout";

import Overview from "./pages/Overview/Overview";
import MyCargo from "./pages/MyCargo/MyCargo";
import TransportationRequests from "./pages/TransportationRequests/TransportationRequests";
import MyShipments from "./pages/MyShipments/MyShipments";
import TrackShipments from "./pages/TrackShipments/TrackShipments";
import Notifications from "./pages/Notifications/Notifications";
import Inventory from "./pages/Inventory/Inventory";
import DemandForecast from "./pages/DemandForecast/DemandForecast";
import TransportationComparison from "./pages/TransportationComparison/TransportationComparison";
import Reports from "./pages/Reports/Reports";
import Settings from "./pages/Settings/Settings";

function CargoRoutes() {
  const navigate = useNavigate();

  return (
    <Routes>
      <Route element={<AppLayout onLogout={() => navigate("/login")} />}>
        <Route index element={<Overview />} />
        <Route path="dashboard" element={<Navigate to="/cargo-owner" replace />} />
        <Route path="cargo" element={<MyCargo />} />
        <Route path="requests" element={<TransportationRequests />} />
        <Route path="shipments" element={<MyShipments />} />
        <Route path="track" element={<TrackShipments />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="inventory" element={<Inventory />} />
        <Route path="forecast" element={<DemandForecast />} />
        <Route path="compare" element={<TransportationComparison />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />

        <Route
          path="*"
          element={<Navigate to="/cargo-owner" replace />}
        />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <CargoRoutes />
      </AppProvider>
    </ThemeProvider>
  );
}
