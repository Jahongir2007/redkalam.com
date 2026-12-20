import { create } from "zustand";

export const useAdminPaginationStore = create((set) => ({
    pageForCache: 1,
    limitForCache: 5,

    setPageForCache: (page) => set({ page }),

    setLimitForCache: (limit) => set({ limit }),

    resetPaginationForCache: () =>
        set({
            page: 1,
            limit: 5,
        }),
}));