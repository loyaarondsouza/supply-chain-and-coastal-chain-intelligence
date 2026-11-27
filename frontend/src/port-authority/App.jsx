import { Navigate, Route, Routes } from "react-router-dom";

import AppLayout from "./components/layout/AppLayout";
import { EmptyState } from "./components/common/ui";
import { PortProvider } from "./context/PortContext";
import { ThemeProvider } from "./context/ThemeContext";
import { PORT_AUTHORITY } from "./config/navigation";

function Screens() {
  return (
    <Routes>
      <Route element={<AppLayout module={PORT_AUTHORITY} />}>
        <Route path="dashboard" element={<Navigate to="/port-authority" replace />} />
        {PORT_AUTHORITY.routes.map((r) => (
          <Route
            key={r.path}
            path={r.path}
            element={<r.page />}
          />
        ))}

        <Route
          path="*"
          element={
            <EmptyState
              title="Page not found"
              hint="Choose a section from the sidebar."
            />
          }
        />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <PortProvider>
        <Screens />
      </PortProvider>
    </ThemeProvider>
  );
}
