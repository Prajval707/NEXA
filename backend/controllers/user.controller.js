import User from "../models/user.model.js"
import uploadOnCloudinary from "../config/cloudinary.js"
import geminiResponse from "../gemini.js"
import { response } from "express"

export const getCurrentUser=async (req,res)=>{
    try {
        const userId=req.userId
        const user=await User.findById(userId).select("-password")
        if(!user){
            return res.status(400).json({message:"user not found"})
        }
        return res.status(200).json(user)
    } catch (error) {
        return res.status(400).json({message:"get current user error"})
    }
}

export const updateAssistant=async (req,res)=>{
    try {
        const {assistantName,imageUrl}=req.body
        let assistantImage;
        if(req.file){
            assistantImage=await uploadOnCloudinary(req.file.path)
        }else{
            assistantImage=imageUrl
        }

        const user=await User.findByIdAndUpdate(req.userId,{
            assistantName,assistantImage
        },{new:true}).select("-password")
        return res.status(200).json(user)
    } catch (error) {
        return res.status(400).json({message:"update asssistant error"})
    }
}

export const askToAssistant =async(req,res)=>{
    try {
        const {command}=req.body
        const user=await User.findById(req.userId);
        const userName=user.name;
        const assistantName=user.assistantName;
        const result=await geminiResponse(command,assistantName,userName)

        const jsonMatch=result.match(/{[\s\S]*}/)
        if(!jsonMatch){
            return res.status(400).json({response:"sorry i can't understand"})
        }
        const gemResult= JSON.parse(jsonMatch[0])

        switch (type) {
        case "get_date": {
            const currentDate = moment().format("DD-MM-YYYY");

            // example response back to assistant / TTS
            console.log(currentDate);

            // or if you want to return it
            return {
            ...gemResult,
            response: `Today's date is ${currentDate}`
            };
        }

        case "get_time": {
            const currentTime = moment().format("hh:mm A");
            return {
            ...gemResult,
            response: `The time is ${currentTime}`
            };
        }

        case "get_day": {
            const currentDay = moment().format("dddd");
            return {
            ...gemResult,
            response: `Today is ${currentDay}`
            };
        }

        case "get_month": {
            const currentMonth = moment().format("MMMM");
            return {
            ...gemResult,
            response: `The current month is ${currentMonth}`
            };
        }

        default:
            return gemResult;
        }

    } catch (error) {
        
    }
}