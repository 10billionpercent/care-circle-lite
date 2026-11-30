import { BrowserRouter, Routes, Route } from "react-router-dom";

import { CaregiverProvider } from "./context/CaregiverContext";
import { Navbar } from "./components/Navbar";

import TasksPage from "./pages/TasksPage";
import LogsPage from "./pages/LogsPage";
import LogDetailPage from "./pages/LogDetailPage";

function AppContent() {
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