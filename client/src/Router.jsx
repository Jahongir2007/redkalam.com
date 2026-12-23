import { useState, useEffect } from "react";
import { jwtDecode } from "jwt-decode";
import BannedUserDashboard from "./pages/banneduser.page";
import { useAuthStore } from "./stores/auth.store.js";

const bannedAllowedRoutes = [
    "/banned",
    "/logout"
];

export function Router({ routes }) {
    const [path, setPath] = useState(window.location.pathname);
    // Set from the token at login, or by installUserBanGuard when the server reports a ban
    const isBanned = useAuthStore((state) => state.isBanned);

    // Bumped on every navigation, so navigating to the path already shown still re-reads the
    // token (the banned page sends a just-unbanned user to /user while the URL is already /user)
    const [, setNavigationCount] = useState(0);

    useEffect(() => {
        const onPopState = () => {
            setPath(window.location.pathname);
            setNavigationCount((count) => count + 1);
        };

        window.addEventListener("popstate", onPopState);
        return () => window.removeEventListener("popstate", onPopState);
    }, []);

    const token = localStorage.getItem("userToken");

     if (
        token &&
        !bannedAllowedRoutes.includes(path)
    ) {
        try {
            const decoded = jwtDecode(token);

            if (decoded.isBanned === true || isBanned) {
                return <BannedUserDashboard />;
            }
        } catch (error) {
            console.error("Invalid token");
        }
    }

    const Component = routes[path] || routes["/404"];
    return <Component />;
}

export function navigate(to) {
    window.history.pushState({}, "", to);
    window.dispatchEvent(new PopStateEvent("popstate"));
}

export function Link({ to, children }) {
    const handleClick = (e) => {
        e.preventDefault();
        navigate(to);
    };

    return (
        <a href={to} onClick={handleClick}>
            {children}
        </a>
    );
}