import { useEffect } from "react";
import { navigate } from "../../Router.jsx";

export default function AdminLogoutPage() {
    useEffect(() => {
        localStorage.removeItem("adminToken");
        navigate("/login");
    }, []);

    return null;
}