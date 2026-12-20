import { useState, useEffect } from "react";
import { jwtDecode } from "jwt-decode";
import BannedUserDashboard from "./pages/banneduser.page";

const bannedAllowedRoutes = [
    "/banned",
    "/logout"
];

export function Router({ routes }) {
    const [path, setPath] = useState(window.location.pathname);

    useEffect(() => {
        const onPopState = () => setPath(window.location.pathname);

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

            if (decoded.isBanned === true) {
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