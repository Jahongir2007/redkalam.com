import { httpError } from "./http.error.js";

const OTP_USER_ERRORS = ["Invalid OTP", "OTP expired", "OTP not found or expired", "Max attempts reached"];

export const otpError = (err) => {
    const message = typeof err?.message === "string" ? err.message : "";
    if (message.startsWith("Cooldown active")) return httpError(429, message);
    if (OTP_USER_ERRORS.includes(message)) return httpError(400, "Invalid OTP Code");
    return err;
};