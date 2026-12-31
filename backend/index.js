import express from "express"
import dotenv from "dotenv"
dotenv.config();
import connectDb from "./config/db.js";
import authRouter from "./routes/auth.routes.js";
import cookieParser from "cookie-parser";
import cors from "cors"
import userRouter from "./routes/user.routes.js";



const app=express();
const port=process.env.PORT ||5000;
const allowedOrigins = [
  "http://localhost:5173",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));

//MiddleWares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

//Routes
app.use("/api/auth",authRouter);
app.use("/api/user",userRouter);


app.listen(port,()=>{
    connectDb()
    console.log(`Server Started at PORT : ${port}`);
});