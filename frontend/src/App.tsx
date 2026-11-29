import { useEffect } from "react";
import { updateFavicon } from "./lib/favicon";
import { Logo } from "./components/Logo";

function App() {
  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);

    const accent = styles.getPropertyValue("--color-sage").trim();
    const background = styles.getPropertyValue("--color-background").trim();

    updateFavicon(accent, background);
  }, []);
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-8 p-8">
      <div className="text-center">
        <Logo size={120} />

        <h1 className="font-display text-5xl text-sage">
          CareCircle
        </h1>

        <p className="font-sans text-text-secondary text-base mt-2">
          A little care goes a long way.
        </p>
      </div>

      <div className="bg-surface border border-border rounded-2xl p-6 max-w-md w-full">
        <h2 className="font-display text-2xl text-text-primary">
          Today's care
        </h2>

        <p className="font-sans text-sm text-text-secondary mt-2">
          Your theme is now working. Colors, typography, and surfaces
          are all coming from your design tokens.
        </p>

        <button className="mt-5 bg-sage text-background font-sans text-sm font-bold px-4 py-2 rounded-lg">
          Looking good 🌱
        </button>
      </div>
    </div>
  );
}

export default App;