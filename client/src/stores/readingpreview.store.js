import { create } from "zustand";
import { persist } from "zustand/middleware";

const useReadingTestPreviewStore = create(
    persist(
        (set) => ({
            testId: null,

            setTestId: (testId) => set({ testId }),

            clearTestId: () => set({ testId: null }),
        }),
        {
            name: "reading-test-preview",
        }
    )
);

export default useReadingTestPreviewStore;