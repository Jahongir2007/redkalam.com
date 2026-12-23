import { useEffect } from "react";
import { navigate } from "../Router.jsx";
import { useAuthStore } from "../stores/auth.store.js";

export default function LogoutPage() {
    useEffect(() => {
        localStorage.removeItem("userToken");
        useAuthStore.getState().logout();
        navigate("/login");
    }, []);

    return null;
}