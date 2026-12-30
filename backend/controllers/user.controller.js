import User from "../models/user.model.js"
import uploadOnCloudinary from "../config/cloudinary.js"
import geminiResponse from "../gemini.js"
import axios from "axios"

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
        const {assistantName,imageUrl,voiceName,voiceRate}=req.body
        let assistantImage;
        if(req.file){
            assistantImage=await uploadOnCloudinary(req.file.path)
        }else{
            assistantImage=imageUrl
        }

        const updateFields = { assistantName, assistantImage };
        if (voiceName !== undefined) updateFields.voiceName = voiceName;
        if (voiceRate !== undefined) updateFields.voiceRate = Number(voiceRate);

        const user=await User.findByIdAndUpdate(req.userId, updateFields, {new:true}).select("-password")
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
        const result=await geminiResponse(command,assistantName,userName,user.history || [])

        const jsonMatch=result.match(/{[\s\S]*}/)
        if(!jsonMatch){
            return res.status(400).json({response:"sorry i can't understand"})
        }
        const gemResult= JSON.parse(jsonMatch[0])

        const { type } = gemResult;
        const userInput = gemResult.userinput || gemResult.userInput || command;
        let payload;

        switch (type) {
        case "get-date": {
            const currentDate = new Date().toLocaleDateString("en-GB").replace(/\//g, "-");
            payload = { type, userInput, response: `Today's date is ${currentDate}` };
            break;
        }

        case "get-time": {
            const currentTime = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
            payload = { type, userInput, response: `The time is ${currentTime}` };
            break;
        }

        case "get-day": {
            const currentDay = new Date().toLocaleDateString("en-US", { weekday: "long" });
            payload = { type, userInput, response: `Today is ${currentDay}` };
            break;
        }

        case "get-month": {
            const currentMonth = new Date().toLocaleDateString("en-US", { month: "long" });
            payload = { type, userInput, response: `The current month is ${currentMonth}` };
            break;
        }

        case "weather-show": {
            try {
                const city = userInput && userInput.trim() ? userInput.trim() : "Mumbai";
                const geoRes = await axios.get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`);
                const place = geoRes.data?.results?.[0];
                if (!place) {
                    payload = { type, userInput, response: `I couldn't find weather data for ${city}.` };
                } else {
                    const weatherRes = await axios.get(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current_weather=true`);
                    const cw = weatherRes.data?.current_weather;
                    payload = {
                        type,
                        userInput: place.name,
                        response: `The current temperature in ${place.name} is ${cw.temperature}°C with wind speed ${cw.windspeed} km/h.`
                    };
                }
            } catch {
                payload = { type, userInput, response: gemResult.response || "Sorry, I couldn't fetch the weather right now." };
            }
            break;
        }

        case "add-reminder": {
            user.reminders.push({ text: userInput });
            payload = {
                type,
                userInput,
                response: gemResult.response || `Reminder added: ${userInput}`,
                reminders: user.reminders
            };
            break;
        }

        case "get-reminders": {
            const list = user.reminders || [];
            const reply = list.length === 0
                ? "You have no reminders."
                : `You have ${list.length} reminder${list.length > 1 ? "s" : ""}: ${list.map((r, i) => `${i + 1}. ${r.text}`).join(". ")}`;
            payload = {
                type,
                userInput,
                response: reply,
                reminders: list
            };
            break;
        }

        case "google-search" :
        case "youtube-search" :
        case "youtube-play" :
        case "calculator-open" :
        case "instagram-open" :
        case "facebook-open" :
        case "general" :
            payload = {
                type,
                userInput,
                response: gemResult.response
            };
            break;

        default:
            return res.status(400).json({response:"sorry i can't understand"});
        }

        user.history.push({ command, response: payload.response });
        if (user.history.length > 20) {
            user.history = user.history.slice(-20);
        }
        await user.save();
        const historyItem = user.history[user.history.length - 1];

        return res.json({ ...payload, historyItem });

    } catch (error) {
        return res.status(500).json({response:"Assistant error"});
    }
}

export const deleteHistoryItem = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByIdAndUpdate(
            req.userId,
            { $pull: { history: { _id: id } } },
            { new: true }
        ).select("-password");
        return res.status(200).json(user.history);
    } catch (error) {
        return res.status(500).json({ message: "Failed to delete history item" });
    }
}

export const clearAllHistory = async (req, res) => {
    try {
        await User.findByIdAndUpdate(req.userId, { $set: { history: [] } });
        return res.status(200).json([]);
    } catch (error) {
        return res.status(500).json({ message: "Failed to clear history" });
    }
}