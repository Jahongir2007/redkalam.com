import { create } from "zustand";
import { persist } from "zustand/middleware";

const useListeningTestPreviewStore = create(
    persist(
        (set) => ({
            testId: null,

            setTestId: (testId) => set({ testId }),

            clearTestId: () => set({ testId: null }),
        }),
        {
            name: "listening-test-preview",
        }
    )
);

export default useListeningTestPreviewStore;