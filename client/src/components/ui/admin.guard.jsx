import AdminNoAccess from "./admin.noaccess.jsx";
import { adminCan, getAdminRole } from "../../config/adminroles.js";

// Route-table guard: a signed-in admin whose role lacks `permission` sees AdminNoAccess, and the
// page never mounts (so it sends no requests). Without a token the page renders and sends them to login.
export function requireAdminPermission(Page, permission) {
    return function AdminPermissionGuard() {
        const role = getAdminRole();
        if (role && !adminCan(permission, role)) return <AdminNoAccess />;
        return <Page />;
    };
}
