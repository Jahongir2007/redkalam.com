import { create } from "zustand";

export const useAuthStore = create((set) => ({
    user: null,
    isBanned: false,

    setUser: (user) => set({
        user,
        isBanned: user?.isBanned === true
    }),

    setBanned: (isBanned) => set({
        isBanned
    }),

    logout: () => set({
        user: null,
        isBanned: false
    })
}));