import { navigate } from "../Router.jsx";
import { useAuthStore } from "../stores/auth.store.js";

// authMiddleware checks the ban on every user request and answers 403 with this message.
export const BANNED_MESSAGE = "Your account is banned";

// A token signed before the ban has no isBanned claim, so the client learns about a ban from
// the server: any user API call that answers BANNED_MESSAGE sends the user to /banned, and the
// Router keeps them there for the rest of the session.
export function installUserBanGuard() {
    if (window.__userBanGuard) return;
    window.__userBanGuard = true;

    const originalFetch = window.fetch.bind(window);
    window.fetch = async (...args) => {
        const response = await originalFetch(...args);
        const url = args[0] instanceof Request ? args[0].url : String(args[0]);
        const isUserApi = url.includes("/api/") && !url.includes("/api/admin/");

        if (isUserApi && response.status === 403) {
            const body = await response.clone().json().catch(() => null);
            if (body?.message === BANNED_MESSAGE) {
                useAuthStore.getState().setBanned(true);
                if (window.location.pathname !== "/banned") navigate("/banned");
            }
        }
        return response;
    };
}
