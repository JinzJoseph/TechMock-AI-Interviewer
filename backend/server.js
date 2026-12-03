import express from "express";
import http from "http";
import dotenv from "dotenv";
import cors from "cors";
import {Server} from "socket.io";
import connectDB from "./config/db.js";
import userRoutes from "./routes/userRoute.js";
import sessionRoutes from "./routes/sessionRoute.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";

dotenv.config();
connectDB();

const app=express();


const server=http.createServer(app);

const allowOrigin = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5143",
];
const io = new Server(server, {
    cors: {
        origin: allowOrigin,
        methods: ['GET', 'POST', 'PUT', 'DELETE',  'OPTIONS'],
        credentials: true,
        allowedHeaders: ['Content-Type', 'Authorization'],
    }
})

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json())
app.use(express.urlencoded({extended:true}))

app.get("/",(req,res)=>{
    res.send('API is runing')
})

// http://localhost:5000/api/users/register
app.use("/api/users",userRoutes)
app.use("/api/session",sessionRoutes)


app.set("io",io);
io.on("connection",(socket)=>{
    console.log(` A user connectedd ${socket.id}`)
    const userId=socket.handshake.query.userId
    if(userId){
        socket.join(userId);
        console.log(`user ${socket.id} joined room :${userId}`)
    }
    socket.on("disconnect",()=>{
        console.log(`User Disconnected ${socket.id}`)
    })
})


app.use(notFound)
app.use(errorHandler);


const PORT=  process.env.PORT||5000

server.listen(
    PORT,
    console.log(`server running in ${process.env.NODE_ENV} mode on port ${PORT}`)
)


