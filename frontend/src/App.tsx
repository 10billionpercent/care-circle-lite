import { useEffect, useState } from "react";
import { CaregiverProvider } from "./context/CaregiverContext";
import { Navbar } from "./components/Navbar";
import { EncouragementCard } from "./components/EncouragementCard";
import { getEncouragement } from "./services/assistant";
import type { EncouragementResponse } from "./types";

function App() {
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
    <CaregiverProvider>
      <div className="min-h-screen bg-background">
        <Navbar />

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {encouragement && (
            <EncouragementCard message={encouragement.message} />
          )}
        </main>
      </div>
    </CaregiverProvider>
  );
}

export default App;