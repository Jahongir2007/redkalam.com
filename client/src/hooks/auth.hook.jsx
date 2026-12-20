import { useEffect, useState } from "react";
import {jwtDecode} from "jwt-decode";
import {serverHost} from "../config/serverhost.jsx";
import { navigate } from "../Router.jsx";

export function useAuth() {
    const [isAuth, setIsAuth] = useState(null);

    useEffect(() => {
        const token = localStorage.getItem("userToken");

        if(!token){
            setIsAuth(false);
            return;
        }

        try{
            const decodedToken = jwtDecode(token);
            
            if (decodedToken.isBanned === true) {
                setIsAuth(true);
                navigate("/banned");
                return;
            }

            const now = Math.floor(Date.now() / 1000);
            const leftTime = decodedToken.exp - now;
            const oneDayInSeconds = 24 * 60 * 60;


            // if(decodedToken.exp < Date.now() / 1000){
            //     const leftTime = decodedToken.exp - Date.now() / 1000;
            //     
            //     if(leftTime <= oneDayInSeconds){
            //         const refreshUserToken = async () => {
            //             try{
            //                 const res = await fetch(`/api/token/refresh`, {
            //                     method: "GET",
            //                     headers: {
            //                         "Content-Type": "application/json",
            //                         "Authorization": `Bearer ${token}`
            //                     }
            //                 });

            //                 const data = await res.json();
            //                 if(!res.ok){
            //                     console.log("Response is not ok on refreshing data", data);
            //                 }

            //                 if(data.message === "User token refreshed" && data.data.success){
            //                     localStorage.setItem("userToken", data.data.userToken);
            //                     setIsAuth(true);
            //                 }else{
            //                     console.log("Response is not ok on refreshing token", data);
            //                 }
            //             }catch(err){
            //                 console.log("Error on refreshUserToken()",err);
            //             }
            //         }

            //         refreshUserToken();
            //     }
            //     localStorage.removeItem("userToken");
            //     setIsAuth(false);
            // }else{
            //     setIsAuth(true);
            // }

            if(leftTime <= 0){
                localStorage.removeItem("userToken");
                setIsAuth(false);
            }

            if(leftTime > 0 && leftTime <= oneDayInSeconds){
                const refreshUserToken = async () => {
                    try{
                        const res = await fetch(`${serverHost}/api/auth/token/refresh`, {
                            method: "GET",
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`
                            }
                        });

                        const data = await res.json();
                        if(!res.ok){
                            console.log("Response is not ok on refreshing data", data);
                        }

                        if(data.message === "User token refreshed" && data.data.success){
                            localStorage.setItem("userToken", data.data.userToken);
                            setIsAuth(true);
                        }else{
                            console.log("Response is not ok on refreshing token", data);
                        }
                    }catch(err){
                        console.log("Error on refreshUserToken()",err);
                    }
                }

                refreshUserToken();
            }
        }catch(err){
            console.log("JWT decode error:", err);
            localStorage.removeItem("userToken");
            setIsAuth(false);
        }
        setIsAuth(!!token);
    }, []);

    return isAuth;
}

export function useAdminAuth() {
    const [isAdminAuth, setIsAdminAuth] = useState(null);

    useEffect(() => {
        const token = localStorage.getItem("adminToken");

        if(!token){
            setIsAdminAuth(false);
            return;
        }

        try{
            const decodedToken = jwtDecode(token);

            if (decodedToken.isActive === false) {
                setIsAdminAuth(true);
                navigate("/inactivated");
                return;
            }

            const now = Math.floor(Date.now() / 1000);
            const leftTime = decodedToken.exp - now;
            const oneDayInSeconds = 24 * 60 * 60;

            if(leftTime <= 0){
                localStorage.removeItem("adminToken");
                setIsAdminAuth(false);
            }

            if(leftTime > 0 && leftTime <= oneDayInSeconds){
                const refreshAdminToken = async () => {
                    try{
                        const res = await fetch(`${serverHost}/api/admin/token/refresh`, {
                            method: "GET",
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`
                            }
                        });

                        const data = await res.json();
                        if(!res.ok){
                            console.log("Response is not ok on refreshing admin token", data);
                        }

                        if(data.message === "Admin token refreshed" && data.data.success){
                            localStorage.setItem("adminToken", data.data.adminToken);
                            setIsAdminAuth(true);
                        }else{
                            console.log("Response is not ok on refreshing admin token", data);
                        }
                    }catch(err){
                        console.log("Error on refreshAdminToken()",err);
                    }
                }

                refreshAdminToken();
            }
        }catch(err){
            console.log("JWT decode error:", err);
            localStorage.removeItem("adminToken");
            setIsAdminAuth(false);
        }
    
        setIsAdminAuth(!!token);
    }, []);

    return isAdminAuth;
}  