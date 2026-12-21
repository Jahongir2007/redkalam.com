import { io } from "socket.io-client";

// https://redkalam.com
// http://localhost:3000
// Pages that need live results call socket.connect() on mount and socket.disconnect() on unmount.
export const socket = io("http://localhost:3000", {
    autoConnect: false,
    transports: ["websocket", "polling"],
    withCredentials: true,
    // Read on every (re)connect, so the current login token is always sent.
    // The server puts the socket in the user's own room based on this verified token.
    auth: (cb) => cb({ token: localStorage.getItem("userToken") }),
});
