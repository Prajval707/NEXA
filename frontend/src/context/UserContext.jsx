import React, { createContext, useEffect, useState } from 'react'
import axios from "axios"

export const userDataContext=createContext()
const UserContext = ({children}) => {
    const serverUrl="http://localhost:8000"
    const [userData,setUserData]=useState(null)
    const [loading, setLoading, ] = useState(true)
    const [frontendImage,setFrontendImage]=useState(null)
    const [backendImage,setBackendImage]=useState(null)
    const [selectedImage,setSelectedImage]=useState(null)

    const handleCurrentUser=async()=>{
        try {
            const result=await axios.get(`${serverUrl}/api/user/current`,{withCredentials:true})
            setUserData(result.data)
            console.log(result.data)
        } catch (error) {
            setUserData(null)
            console.log(error)
        } finally {
            setLoading(false) 
        }
    }

    const getGeminiResponse=async(command)=>{
        try {
            const result=await axios.post(`${serverUrl}/api/user/ask`,{command},{withCredentials:true})
            return result.data
        } catch (error) {
            console.log(error)
            return null
        }
    }

    useEffect(()=>{
        handleCurrentUser()
    },[])

    const value={
        serverUrl,userData,setUserData,frontendImage,setFrontendImage,backendImage,setBackendImage,selectedImage,setSelectedImage,loading, setLoading, getGeminiResponse
    }
  return (
        <userDataContext.Provider value={value}>
            {children}
        </userDataContext.Provider>
  )
}

export default UserContext