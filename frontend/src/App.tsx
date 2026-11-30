import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useEffect, useState } from "react";

import { CaregiverProvider } from "./context/CaregiverContext";
import { Navbar } from "./components/Navbar";
import { EncouragementCard } from "./components/EncouragementCard";
import { getEncouragement } from "./services/assistant";
import type { EncouragementResponse } from "./types";
import TasksPage from "./pages/TasksPage";

function AppContent() {
  const [encouragement, setEncouragement] =
    useState<EncouragementResponse | null>(null);

  useEffect(() => {
    async function fetchEncouragement() {
      try {
        const data = await getEncouragement();
        setEncouragement(data);
      } catch (error) {
        console.error("Failed to get encouragement:", error);
      }
    }

    fetchEncouragement();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {encouragement && (
          <div className="mb-6">
            <EncouragementCard message={encouragement.message} />
          </div>
        )}

        <Routes>
          <Route path="/" element={<TasksPage />} />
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