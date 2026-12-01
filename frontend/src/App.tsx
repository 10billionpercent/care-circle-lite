import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { useEffect } from "react";

import { CaregiverProvider } from "./context/CaregiverContext";
import { Navbar } from "./components/Navbar";

import TasksPage from "./pages/TasksPage";
import LogsPage from "./pages/LogsPage";
import LogDetailPage from "./pages/LogDetailPage";

function AppContent() {
  const location = useLocation();

  useEffect(() => {
    document.title = location.pathname.startsWith("/logs")
      ? "CareCircle Lite Logs"
      : "CareCircle Lite";
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Routes>
          <Route path="/" element={<TasksPage />} />
          <Route path="/logs" element={<LogsPage />} />
          <Route path="/logs/:id" element={<LogDetailPage />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <CaregiverProvider>
        <AppContent />
      </CaregiverProvider>
    </BrowserRouter>
  );
}

export default App;