import express from "express"
import upload from "../middlewares/multer.js"
import isAuth from "../middlewares/isAuth.js"

import { getCurrentUser, updateAssistant, askToAssistant, deleteHistoryItem, clearAllHistory } from "../controllers/user.controller.js";

const userRouter=express.Router();

userRouter.get("/current",isAuth,getCurrentUser);
userRouter.post("/update",isAuth,upload.single("assistantImage"),updateAssistant);
userRouter.post("/ask",isAuth,askToAssistant);
userRouter.delete("/history/:id",isAuth,deleteHistoryItem);
userRouter.delete("/history",isAuth,clearAllHistory);

export default userRouter;