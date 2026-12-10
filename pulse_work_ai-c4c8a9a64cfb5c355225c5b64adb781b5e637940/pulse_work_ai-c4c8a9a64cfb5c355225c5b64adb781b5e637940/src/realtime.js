import { io } from "socket.io-client";
import { apiBaseUrl } from "./auth.js";

const socketUrl = new URL(apiBaseUrl, window.location.origin).origin;

const socket = io(socketUrl, {
  autoConnect: false,
  withCredentials: true,
});

export default socket;
