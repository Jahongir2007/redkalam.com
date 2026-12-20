import { create } from "zustand";

const useTestStore = create((set) => ({
  testId: null,

  setTestId: (testId) => set({ testId }),

  clearTestId: () => set({ testId: null }),
}));

export default useTestStore;