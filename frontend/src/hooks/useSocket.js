import { useEffect, useRef } from "react";
import { io } from "socket.io-client";

const useSocket = () => {
  const socketRef = useRef(null);

  if (!socketRef.current) {
    // Dynamically retrieve URL or fallback to current host port 3000 (backend server default)
    const socketUrl = (import.meta.env.VITE_API_URL || "http://localhost:3000/api").replace("/api", "");
    socketRef.current = io(socketUrl, {
      transports: ["websocket"],
      withCredentials: true,
    });
  }

  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []);

  return socketRef.current;
};

export default useSocket;
