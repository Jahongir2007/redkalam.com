import { useEffect } from "react";
import { navigate } from "../Router.jsx";
import { jwtDecode } from "jwt-decode";
import DashboardSkeleton from "../components/ui/dashboard.skeleton.jsx";
import { useAuthStore } from "../stores/auth.store.js";

export default function UserVerificationPage() {
    const setBanned = useAuthStore((state) => state.setBanned);
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        // console.log("URL:", window.location.href);
        const token= params.get("token");

        // console.log("TOKEN:",token);
        if (!token) {
            navigate("/login");
            return;
        }

        try{
            const decoded = jwtDecode(token);
            console.log("Decoded:", decoded);
            
            localStorage.setItem("userToken", token);
            setBanned(decoded.isBanned === true);
            window.history.replaceState({}, document.title, "/");

            if(decoded.isBanned){
                console.log("REDIRECTING TO BANNED");
                setTimeout(() => {
                    navigate("/banned");
                }, 0);
                return;
            }

            setTimeout(() => {
                navigate("/user");
            }, 0);
        }catch(err){
            console.error("Invalid token:", error);
            navigate("/login");
        }

        // localStorage.setItem("userToken", token);

        // Remove token from URL
        // window.history.replaceState({}, document.title, "/");

        // setTimeout(() => {
        //     navigate("/user");
        // }, 0);

    }, [setBanned]);

    return <DashboardSkeleton />;
}