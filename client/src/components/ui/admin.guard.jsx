import AdminNoAccess from "./admin.noaccess.jsx";
import { adminCan, isAdminSignedIn } from "../../config/adminroles.js";

// Route-table guard: a signed-in admin whose role lacks `permission` sees AdminNoAccess, and the
// page never mounts (so it sends no requests). Without a token the page renders and sends them to login.
export function requireAdminPermission(Page, permission) {
    return function AdminPermissionGuard() {
        if (isAdminSignedIn() && !adminCan(permission)) return <AdminNoAccess />;
        return <Page />;
    };
}
