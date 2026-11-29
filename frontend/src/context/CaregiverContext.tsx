import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Caregiver } from "../types";
import { getCaregivers } from "../services/caregivers";

const STORAGE_KEY = "carecircle-active-caregiver";

interface CaregiverContextType {
  caregivers: Caregiver[];
  activeCaregiver: Caregiver | null;
  setActiveCaregiver: (caregiverId: string) => void;
  loading: boolean;
  error: string | null;
  refreshCaregivers: () => Promise<void>;
}

const CaregiverContext = createContext<CaregiverContextType | null>(null);

interface CaregiverProviderProps {
  children: ReactNode;
}

export function CaregiverProvider({
  children,
}: CaregiverProviderProps) {
  const [caregivers, setCaregivers] = useState<Caregiver[]>([]);
  const [activeCaregiverId, setActiveCaregiverId] = useState<string | null>(
    () => sessionStorage.getItem(STORAGE_KEY),
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

const refreshCaregivers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getCaregivers();
      setCaregivers(data);

      const savedCaregiverId = sessionStorage.getItem(STORAGE_KEY);

      const savedCaregiver = data.find(
        (caregiver) => caregiver.id === savedCaregiverId,
      );

      const tohru = data.find((caregiver) =>
        caregiver.name.toLowerCase().includes("tohru honda"),
      );

      const defaultCaregiver = savedCaregiver ?? tohru ?? data[0] ?? null;

      if (defaultCaregiver) {
        setActiveCaregiverId(defaultCaregiver.id);
        sessionStorage.setItem(STORAGE_KEY, defaultCaregiver.id);
      } else {
        setActiveCaregiverId(null);
        sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      setError("Couldn't load caregivers. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  refreshCaregivers();
  }, [refreshCaregivers]);

  function setActiveCaregiver(caregiverId: string) {
    const caregiverExists = caregivers.some(
      (caregiver) => caregiver.id === caregiverId,
    );

    if (!caregiverExists) return;

    setActiveCaregiverId(caregiverId);
    sessionStorage.setItem(STORAGE_KEY, caregiverId);
  }

  const activeCaregiver =
    caregivers.find((caregiver) => caregiver.id === activeCaregiverId) ?? null;

  return (
    <CaregiverContext.Provider
      value={{
        caregivers,
        activeCaregiver,
        setActiveCaregiver,
        loading,
        error,
        refreshCaregivers,
      }}
    >
      {children}
    </CaregiverContext.Provider>
  );
}

export function useCaregiver() {
  const context = useContext(CaregiverContext);

  if (!context) {
    throw new Error(
      "useCaregiver must be used within a CaregiverProvider",
    );
  }

  return context;
}