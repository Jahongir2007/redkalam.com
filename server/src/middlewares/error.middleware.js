export const errorHandler = (err, req, res, next) => {
    console.error(err);

    const statusCode = err.statusCode || err.status || 500;

    // A 4xx error describes the request (for example malformed JSON) and is safe to show.
    // Anything else is an internal failure: its details stay in the server log above.
    res.status(statusCode).json({
        message: statusCode < 500 ? err.message : "Internal Server Error",
        data: {
            success: false,
        }
    })
}
