import { create } from "zustand";

// Holds the one-time password reset token between the OTP page and the reset page.
// Memory only: it is gone after a refresh or when the tab closes, and it never
// reaches localStorage or the URL. Do NOT add zustand's `persist` middleware here.
export const usePasswordResetStore = create((set) => ({
    resetToken: null,
    setResetToken: (resetToken) => set({ resetToken }),
    clearResetToken: () => set({ resetToken: null }),
}));
