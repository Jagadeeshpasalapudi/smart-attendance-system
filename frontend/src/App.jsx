
import { Routes, Route, Navigate } from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import Camera from "./pages/Camera";
import History from "./pages/History";
import Reports from "./pages/Reports";
import Sidebar from "./components/Sidebar";

export default function App() {
  return (
    <div className="min-h-screen w-full bg-[#080b14] md:flex">
      <Sidebar />

      <main className="min-w-0 flex-1 w-full p-3 sm:p-5 lg:p-8">
        <div className="mx-auto w-full max-w-[1600px]">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/camera" element={<Camera />} />
            <Route path="/history" element={<History />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
