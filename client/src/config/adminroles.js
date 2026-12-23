import { jwtDecode } from "jwt-decode";
import { navigate } from "../Router.jsx";

// The server decides what each admin may do (server/src/constants/adminpremissions.js) and
// puts that list in the admin token at login. The client only reads it to hide what would
// answer 403; the server still checks every request against the database.
function readAdminToken() {
    try {
        return jwtDecode(localStorage.getItem("adminToken") ?? "");
    } catch {
        return null;
    }
}

export function isAdminSignedIn() {
    return readAdminToken() !== null;
}

export function adminCan(permission) {
    return readAdminToken()?.permissions?.includes(permission) ?? false;
}

// Admins delete lower roles only: never themselves, a super_admin, or someone of their own role.
export function canDeleteAdmin(self, target) {
    return adminCan("people:manage")
        && self.adminId !== target._id
        && target.role !== "super_admin"
        && target.role !== self.role;
}

const INACTIVE_MESSAGE = "Your admin account is inactive";

// One place that reacts to the server's verdict on the admin session, for every admin page:
// 401 (account deleted, token invalid) signs out, 403 "inactive" shows the inactivated page.
// Other 403s (a role without permission) are left to the page.
export function installAdminSessionGuard() {
    if (window.__adminSessionGuard) return;
    window.__adminSessionGuard = true;

    const originalFetch = window.fetch.bind(window);
    window.fetch = async (...args) => {
        const response = await originalFetch(...args);
        const url = args[0] instanceof Request ? args[0].url : String(args[0]);
        const isAdminApi = url.includes("/api/admin/") && !url.includes("/api/admin/login");

        if (isAdminApi && response.status === 401) {
            localStorage.removeItem("adminToken");
            navigate("/admin/login");
        } else if (isAdminApi && response.status === 403) {
            const body = await response.clone().json().catch(() => null);
            if (body?.message === INACTIVE_MESSAGE) navigate("/inactivated");
        }
        return response;
    };
}
