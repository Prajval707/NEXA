import React, { useContext } from 'react'
import bg from '../assets/authBg.png'
import { IoIosEye } from "react-icons/io";
import { IoIosEyeOff } from "react-icons/io";
import  { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { userDataContext } from '../context/UserContext';
import axios from "axios"



const SignUp = () => {
  const {serverUrl,userData,setUserData} =useContext(userDataContext)
  const [showPassword, setShowPassword] = useState(false);
  const togglePassword = () => {
    setShowPassword(prev => !prev);
  }
  const navigate=useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);


  const handleSignup=async (e)=>{
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      let result=await axios.post(`${serverUrl}/api/auth/signup`,{
        name,email,password
      },{withCredentials:true})
      setUserData(result.data)
      setLoading(false)
      navigate("/customize")
    } catch (error) {
      console.log(error)
      setUserData(null)
      setError(error.response?.data?.message || "Signup failed")
      setLoading(false)
    }
  }

  return (

    <div className='w-full h-[100vh] bg-cover bg-center bg-no-repeat flex justify-center items-center ' style={{backgroundImage:`url(${bg})`}}>
        <form className='w-full sm:w-[90%] max-w-[600px] h-auto sm:h-[700px] bg-black/30 backdrop-blur shadow-lg shadow-black/80 flex flex-col items-center justify-center gap-5 px-5 py-8 rounded-xl ' onSubmit={handleSignup}>

          <h1 className='text-white text-[30px] font-semibold mb-[30px]'>Register to <span className='text-blue-400'>Virtual Assistant</span></h1>


          <input 
          type="text"
          placeholder="Enter Your Full Name"
          className='w-full px-4 py-3 rounded-md bg-white/20 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:bg-white/10'
          required
          onChange={(e)=>{setName(e.target.value)}}
          value={name}
        />
        <input 
          type="email"
          placeholder="Enter Your Email"
          className='w-full px-4 py-3 rounded-md bg-white/20 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:bg-white/10'
          required
          onChange={(e)=>{setEmail(e.target.value)}}
          value={email}
        />
        <div className="relative w-full">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Enter Your Password"
            className="w-full px-4 py-3 pr-12 rounded-lg bg-white/20 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:bg-white/10 transition"
            required
            onChange={(e)=>{setPassword(e.target.value)}}
            value={password}
          />
          <div
            className="absolute top-1/2 right-3 -translate-y-1/2 w-6 h-6 text-white cursor-pointer text-2xl"
            onClick={togglePassword}
          >
            {showPassword ? <IoIosEyeOff /> : <IoIosEye />}
          </div>

        </div>

        {error.length>0 && <p className='text-red-500 text-[17px]'>*{error}</p>}

        <button 
          type="submit"
          className='min-w-[150px] py-3 bg-white hover:bg-gray-200 text-black rounded-md font-semibold transition-colors mt-[30px]'
          disabled={loading}>
          {loading?"Loading...":"Sign Up"}
        </button>

        <p className='text-white text-center text-sm text-[18px]'>
          Already have an account? <span className='text-blue-400 cursor-pointer' onClick={()=>navigate("/signin")}>Sign In</span>
        </p>
        
        </form>
    </div>
  )
}

export default SignUp