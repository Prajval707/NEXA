import React, { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { userDataContext } from '../context/UserContext'
import axios from 'axios'

const Home = () => {
  const {userData,serverUrl,setUserData}=useContext(userDataContext)
  const navigate=useNavigate()

  const handleLogout=async ()=>{
    try {
      let result=await axios.get(`${serverUrl}/api/auth/logout`,{
        withCredentials:true
      })
      setUserData(null)
      navigate("/signin")
    } catch (error) {
      setUserData(null)
      console.log(error)
    }
  }
  return (
    <div className='w-full h-[100vh] bg-gradient-to-t from-[black] to-[#0e0069] flex justify-center items-center flex-col gap-[15px] relative '>


      <button className='min-w-[180px] py-3 bg-white hover:bg-gray-200 text-black rounded-md font-semibold transition-colors mt-[30px] cursor-pointer absolute top-[20px] right-[30px]' onClick={handleLogout}>LOGOUT</button>

      <button className='min-w-[180px] py-3 bg-white hover:bg-gray-200 text-black rounded-md font-semibold transition-colors mt-[30px] cursor-pointer absolute top-[80px] right-[30px]' onClick={()=>navigate("/customize")}>CUSTOMIZE ASSISTANT</button>


      <div className='w-[70px] h-[140px] lg:w-[150px] lg:h-[250px] bg-[#0f0f9e]  border-4 border-[blue] rounded-2xl overflow-hidden shadow-2xl shadow-[#2323ff]  border-white flex justify-center items-center'>
           <img src={userData?.assistantImage} className='h-full object-cover'/>           
      </div>
      <h1 className='text-white text-[30px] text-center mb-[40px]'>I'm {userData?.assistantName}</h1>

    </div>
  )
}

export default Home