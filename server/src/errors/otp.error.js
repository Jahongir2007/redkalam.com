import { httpError } from "./http.error.js";

const OTP_USER_ERRORS = ["Invalid OTP", "OTP expired", "OTP not found or expired", "Max attempts reached"];

export const otpError = (err) => {
    if (err.message.startsWith("Cooldown active")) return httpError(429, typeof err?.message === "string" ? err.message : "");
    if (OTP_USER_ERRORS.includes(typeof err?.message === "string" ? err.message : ""))
        return httpError(400, "Invalid OTP Code");
    return err;
};