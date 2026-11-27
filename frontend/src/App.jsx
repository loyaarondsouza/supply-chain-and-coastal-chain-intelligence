
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Login from "./authentication/pages/Login";
import Register from "./authentication/pages/Register";

import PortAuthorityApp from "./port-authority/App";
import ShippingCompanyApp from "./shipping-company/App";
import CargoOwnerApp from "./cargo-owner/App";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/port-authority/*"
          element={<PortAuthorityApp />}
        />

        <Route
          path="/shipping-company/*"
          element={<ShippingCompanyApp />}
        />

        <Route
          path="/cargo-owner/*"
          element={<CargoOwnerApp />}
        />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
