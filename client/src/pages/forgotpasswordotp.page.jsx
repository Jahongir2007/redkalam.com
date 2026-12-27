import { useState } from "react";
import { SOMETHING_WENT_WRONG } from "../config/messages.js";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar/Navbar.jsx";
import Input from "../components/ui/input.jsx";
import { Button } from "../components/ui/button.jsx";
// import {serverHost} from "../config/serverhost.jsx";
import {navigate} from "../Router.jsx";
import { usePasswordResetStore } from "../stores/passwordreset.store.js";

export default function ForgotPasswordOtpVerificationPage() {
    const [otpCode, setOtpCode] = useState("");
    const [serverResponse, setServerResponse] = useState("");
    const [loading, setLoading] = useState(false);
    const setResetToken = usePasswordResetStore((state) => state.setResetToken);

    const handleOtpVerificationForPasswordChanging = async () => {
        try{
            if(!otpCode.trim()){
                setServerResponse("Please enter a valid OTP Code");
                return;
            }

            setLoading(true);
            const userEmailForPasswordChanging = localStorage.getItem("userEmailForPasswordChanging");
            // const decodedUserToken = jwtDecode(userToken);
            const res = await fetch(`/api/auth/forgot/password/otp/verification`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({email: userEmailForPasswordChanging, otpCode}),
            });

            const data = await res.json();
            if(!res.ok){
                console.log(data);
            }

            const passwordResetToken = data?.data?.passwordResetToken;

            if(data?.data?.success && passwordResetToken){
                // Kept in memory only (see passwordreset.store.js), never in localStorage or the URL
                setResetToken(passwordResetToken);
                navigate("/reset/password");
            }else if(data?.message === "Invalid OTP Code"){
                setServerResponse("OTP code is wrong or expired");
            }else{
                // Such as too many code attempts (429)
                setServerResponse(data?.message || SOMETHING_WENT_WRONG);
            }

        }catch(err){
            console.log("Error on handleOtpVerificationPasswordChanging()",err);
            setServerResponse(SOMETHING_WENT_WRONG);
        }finally{
            setLoading(false);
        }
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
                            Email verification
                        </h1>
                    </div>

                    {serverResponse && (
                        <div className="text-red-700 text-center">{serverResponse}</div>
                    )}

                    {/* Card */}
                    <div className="bg-white border border-gray-100 shadow-sm rounded-2xl p-6 space-y-4">
                        <Input
                            label="OTP Code"
                            type="text"
                            placeholder="123456"
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value)}
                        />

                        <Button
                            className="w-full rounded-full py-2 mt-2"
                            onClick={handleOtpVerificationForPasswordChanging}
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <span className="w-4 h-4 border-2 border-gray-300 border-t-black rounded-full animate-spin"></span>
                                    Verifying...
                                </>
                            ) : (
                                "Verify"
                            )}
                        </Button>

                        <div className="text-center text-sm text-gray-500 mt-2">
                            Don’t you recieve OTP code?{" "}
                            <a
                                href="/forgot/password"
                                className="text-black font-medium hover:underline"
                            >
                                Resend code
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