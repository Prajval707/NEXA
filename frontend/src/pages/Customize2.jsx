import React, { useContext, useState } from 'react'
import { userDataContext } from '../context/UserContext'
import axios from "axios"
import { IoMdArrowBack } from "react-icons/io";
import {  useNavigate } from 'react-router-dom';


const Customize2 = () => {
    const {userData,setUserData,backendImage,selectedImage,serverUrl}=useContext(userDataContext)
    const [assistantName,SetAssistantName]=useState(userData?.assistantName||"")
    const [loading, setLoading] = useState(false);
    const navigate =useNavigate()
    
    const handleUpdateAssistant=async()=>{
      setLoading(true)
      try {
        let formData=new FormData()
        formData.append("assistantName",assistantName)
        if(backendImage){
          formData.append("assistantImage",backendImage)
        }else{
          formData.append("imageUrl",selectedImage)
        }
      
        const result=await axios.post(`${serverUrl}/api/user/update`,formData,{withCredentials:true})
        setLoading(false)
        console.log(result.data)
        setUserData(result.data)
        navigate('/')
      } catch (error) {
        setLoading(false)
        console.log(error)
      }
    }
  return (
    <div className='w-full h-[100vh] bg-gradient-to-t from-[black] to-[#0e0069] flex justify-center items-center flex-col p-[20px] relative '>

        <IoMdArrowBack className='absolute top-[30px] left-[30px] text-white w-[25px] h-[25px] cursor-pointer' onClick={()=>navigate("/customize")}/>

        <h1 className='text-white text-[30px] text-center mb-[40px]'>Enter Your <span className='text-blue-500'>Virtual Assistant Name</span></h1>
        <input type="text" placeholder='Example Jarvis ' className='w-[50%] px-4 py-3 rounded-md bg-white/20 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:bg-white/10 '
        required 
        onChange={(e)=>{SetAssistantName(e.target.value)}}
        value={assistantName}
        />
        {assistantName && <button className='min-w-[180px] py-3 bg-white hover:bg-gray-200 text-black rounded-md font-semibold transition-colors mt-[30px] cursor-pointer' disabled={loading} onClick={()=>{
          navigate('/')
          handleUpdateAssistant()
        }}>
            {loading?"Loading...":"Create Virtual Assistant"}    
          </button>}
    </div>
  )
}

export default Customize2