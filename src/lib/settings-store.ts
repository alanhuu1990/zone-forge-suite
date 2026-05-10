import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SettingsState {
  apiBaseUrl: string;
  useMock: boolean;
  setApiBaseUrl: (url: string) => void;
  setUseMock: (v: boolean) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      apiBaseUrl: "http://127.0.0.1:8000",
      useMock: false,
      setApiBaseUrl: (apiBaseUrl) => set({ apiBaseUrl }),
      setUseMock: (useMock) => set({ useMock }),
    }),
    { name: "infantry-console-settings" },
  ),
);
