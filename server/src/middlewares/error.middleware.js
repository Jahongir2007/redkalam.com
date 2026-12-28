import { otpError } from "../errors/otp.error.js";

export const errorHandler = (err, req, res, next) => {
    console.error(err);

    const error = otpError(err);
    const statusCode = error.statusCode || error.status || 500;

    // A 4xx error describes the request (for example malformed JSON) and is safe to show.
    // Anything else is an internal failure: its details stay in the server log above.
    res.status(statusCode).json({
        message: statusCode < 500 ? error.message : "Internal Server Error",
        data: {
            success: false,
        }
    })
}
