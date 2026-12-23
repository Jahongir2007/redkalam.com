import { jwtDecode } from "jwt-decode";
import { navigate } from "../Router.jsx";

// Who may do what in the admin panel. Keep this in step with the server's routes
// (server/src/routes/admin.routes.js): the server enforces it, this file only hides
// what a role can't use, so a page never shows a button that would answer 403.
export const ADMIN_ROLES = Object.freeze({
    SUPER_ADMIN: "super_admin",
    ADMIN: "admin",
    CONTENT_MANAGER: "content_manager",
    REVIEWER: "reviewer",
});

const { SUPER_ADMIN, ADMIN, CONTENT_MANAGER } = ADMIN_ROLES;

const ALLOWED = {
    // Create, edit, publish and delete reading and listening tests
    editTests: [SUPER_ADMIN, ADMIN, CONTENT_MANAGER],
    // Users (view, ban), the admins list, adding and deleting admins, analytics, logs
    managePeople: [SUPER_ADMIN, ADMIN],
    // Activate or deactivate admin accounts
    toggleAdmins: [SUPER_ADMIN],
};

export function getAdminRole() {
    try {
        return jwtDecode(localStorage.getItem("adminToken") ?? "").role ?? null;
    } catch {
        return null;
    }
}

export function adminCan(permission, role = getAdminRole()) {
    return ALLOWED[permission]?.includes(role) ?? false;
}

// Admins delete lower roles only: never themselves, a super_admin, or someone of their own role.
export function canDeleteAdmin(self, target) {
    return adminCan("managePeople", self.role)
        && self.adminId !== target._id
        && target.role !== SUPER_ADMIN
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
