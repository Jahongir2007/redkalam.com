import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar/Navbar.jsx";
import Input from "../components/ui/input.jsx";
import { Button } from "../components/ui/button.jsx";
// import {serverHost} from "../config/serverhost.jsx";
import {navigate} from "../Router.jsx";
import { usePasswordResetStore } from "../stores/passwordreset.store.js";

const MIN_PASSWORD_LENGTH = 8;

export default function ResetPasswordPage() {
    // Copy the one-time token into this page's own state once, then clear the shared store
    // (in the effect below), so it only lives here while the user types the new password.
    const [resetToken] = useState(() => usePasswordResetStore.getState().resetToken);
    const [newPassword, setNewPassword] = useState("");
    const [serverResponse, setServerResponse] = useState("");
    const [loading, setLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    useEffect(() => {
        usePasswordResetStore.getState().clearResetToken();

        // No token: the page was refreshed or opened directly, so the flow has to start again
        if(!resetToken){
            navigate("/forgot/password");
        }
    }, [resetToken]);

    const handleResetPassword = async () => {
        if(newPassword.length < MIN_PASSWORD_LENGTH){
            setServerResponse(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
            return;
        }

        try{
            setLoading(true);
            setServerResponse("");
            const res = await fetch(`/api/auth/password/reset`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({resetToken, password: newPassword}),
            });

            const data = await res.json();
            if(!res.ok){
                console.log(data);
            }

            if(data?.data?.success){
                localStorage.removeItem("userEmailForPasswordChanging");
                setSuccessMessage("New password successfully set");
                setTimeout(()=> navigate("/login"), 2000);
            }else{
                setServerResponse(data?.message || "Something went wrong. Please try again.");
            }
        }catch(err){
            console.log("Error on handleResetPassword()",err);
            setServerResponse("Something went wrong. Please try again.");
        }finally{
            setLoading(false);
        }
    }

    if(!resetToken){
        return null;
    }

    return (
        <div className="min-h-screen flex flex-col bg-white text-gray-900">
            <Navbar />

            <div className="flex items-center justify-center px-6 py-20">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full max-w-md"
                >
                    <div className="text-center mb-8">
                        <h1 className="text-3xl font-bold">
                            Reset password
                        </h1>
                    </div>

                    {successMessage && (
                        <div className="text-green-700 text-center">{successMessage}</div>
                    )}

                    {serverResponse && (
                        <div className="text-red-700 text-center">{serverResponse}</div>
                    )}

                    {/* Card */}
                    <div className="bg-white border border-gray-100 shadow-sm rounded-2xl p-6 space-y-4">
                        <Input
                            label="New Password"
                            type="password"
                            placeholder="••••••••"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                        />

                        <Button
                            className="w-full rounded-full py-2 mt-2"
                            onClick={handleResetPassword}
                            disabled={loading || Boolean(successMessage)}
                        >
                            {loading ? (
                                <>
                                    <span className="w-4 h-4 border-2 border-gray-300 border-t-black rounded-full animate-spin"></span>
                                    Reseting password...
                                </>
                            ) : (
                                "Reset Password"
                            )}
                        </Button>

                        <div className="text-center text-sm text-gray-500 mt-2">
                            Link expired?{" "}
                            <a
                                href="/forgot/password"
                                className="text-black font-medium hover:underline"
                            >
                                Start over
                            </a>
                        </div>
                    </div>
                </motion.div>
            </div>

            {/*<footer className="border-t py-6 text-center text-sm text-gray-500">*/}
            {/*    © {new Date().getFullYear()} RedKalam. All rights reserved.*/}
            {/*</footer>*/}
        </div>
    );
}