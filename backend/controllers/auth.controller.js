import genToken from "../config/token.js";
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";

export const signup=async(req,res)=>{
    try {
        const{name,email,password}=req.body;
        const existEmail=await User.findOne({email});
        if(existEmail){
            return res.status(400).json({message:"Email already exists !"});
        }
        if(password.length<6){
            return res.status(400).json({message:"password should be atleast of 6 characters !"});
        }

        const hashedPassword =await bcrypt.hash(password,10);

        const user=await User.create({
            name,password:hashedPassword,email
        });

        const token=await genToken(user._id);
        const isProduction = process.env.NODE_ENV === "production" || Boolean(process.env.FRONTEND_URL);
        res.cookie("token",token,{
            httpOnly:true,
            maxAge:7*24*60*60*1000,
            sameSite: isProduction ? "none" : "strict",
            secure: isProduction
        })

        const userResponse = user.toObject();
        delete userResponse.password;
        return res.status(201).json(userResponse);
        
    } catch (error) {
        return res.status(500).json({message:`Signup error : ${error}`});
    }
}

export const login=async(req,res)=>{
    try {
        const{email,password}=req.body;
        const user=await User.findOne({email});
        if(!user){
            return res.status(400).json({message:"Email does not exists !"});
        }
        const isMatch=await bcrypt.compare(password,user.password);
        if(!isMatch){
            return res.status(400).json({message:"Incorrect password!"});
        }
        

        const token=await genToken(user._id);
        const isProduction = process.env.NODE_ENV === "production" || Boolean(process.env.FRONTEND_URL);
        res.cookie("token",token,{
            httpOnly:true,
            maxAge:7*24*60*60*1000,
            sameSite: isProduction ? "none" : "strict",
            secure: isProduction
        })

        const userResponse = user.toObject();
        delete userResponse.password;
        return res.status(200).json(userResponse);
        
    } catch (error) {
        return res.status(500).json({message:`Login error : ${error}`});
    }
}

export const logOut=async(req,res)=>{
    try {
        const isProduction = process.env.NODE_ENV === "production" || Boolean(process.env.FRONTEND_URL);
        res.clearCookie("token", {
            httpOnly: true,
            sameSite: isProduction ? "none" : "strict",
            secure: isProduction
        });
        return res.status(200).json({message:`LogOut successfully`});    
    } catch (error) {
        return res.status(500).json({message:`LogOut error : ${error}`});
    }
}

