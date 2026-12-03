import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { socketUpdateSession } from "../features/session/sessionSlice";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";

const BACKEND_URL = "http://localhost:5000";

console.log("Socket Backend URL:", BACKEND_URL);

const useSocket = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const socketRef = useRef(null);
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (user && user._id) {
      const socket = io(BACKEND_URL, {
        query: { userId: user._id },
       transports: ["polling", "websocket"],
        withCredentials: true,
      });
      socketRef.current = socket;
      socket.on("connect", () => {
        console.log(`Connected to socket server with id: ${socket.id}`);
      });
      socket.on("disconnect", () => {
        console.log(`Disconnected from socket server`);
      });
      socket.on("sessionUpdate", (data) => {
        console.log("Real time session update:", data.status);
        dispatch(socketUpdateSession(data));
        if (data.status === "QUESTIONS_READY") {
         navigate(`/interview/${data.sessionId}`);
        }
      });
      return () => {
        socket.disconnect();
      };
    }
  }, [user, dispatch, navigate]);
  return socketRef.current;
};
export default useSocket;
