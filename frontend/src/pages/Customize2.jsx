import React, { useContext, useEffect, useState } from 'react'
import { userDataContext } from '../context/UserContext'
import axios from "axios"
import { IoMdArrowBack } from "react-icons/io";
import {  useNavigate } from 'react-router-dom';


const Customize2 = () => {
    const {userData,setUserData,backendImage,selectedImage,serverUrl}=useContext(userDataContext)
    const [assistantName,SetAssistantName]=useState(userData?.assistantName||"")
    const [voiceName, setVoiceName] = useState(userData?.voiceName || "")
    const [voiceRate, setVoiceRate] = useState(userData?.voiceRate || 1)
    const [voices, setVoices] = useState([])
    const [loading, setLoading] = useState(false);
    const navigate =useNavigate()

    useEffect(() => {
      const loadVoices = () => {
        const available = window.speechSynthesis.getVoices();
        if (available.length > 0) setVoices(available);
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
      return () => { window.speechSynthesis.onvoiceschanged = null; };
    }, []);
    
    const previewVoice = (selectedVoiceName = voiceName, selectedRate = voiceRate) => {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(
        `Hi, I am ${assistantName || 'your assistant'}. This is how I sound.`
      );
      if (selectedVoiceName) {
        const matched = voices.find(v => v.name === selectedVoiceName);
        if (matched) utterance.voice = matched;
      }
      utterance.rate = Number(selectedRate) || 1;
      window.speechSynthesis.speak(utterance);
    };

    const handleUpdateAssistant=async()=>{
      setLoading(true)
      try {
        let formData=new FormData()
        formData.append("assistantName",assistantName)
        formData.append("voiceName", voiceName)
        formData.append("voiceRate", voiceRate)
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

        <div className='w-[50%] mt-5 flex flex-col gap-3'>
          <div className='flex gap-2'>
            <select
              value={voiceName}
              onChange={(e) => {
                setVoiceName(e.target.value);
                previewVoice(e.target.value, voiceRate);
              }}
              className='flex-1 px-4 py-3 rounded-md bg-white/20 text-white focus:outline-none focus:ring-2 focus:ring-blue-400'
            >
              <option value="" className='text-black'>Default Voice</option>
              {voices.map((v, i) => (
                <option key={i} value={v.name} className='text-black'>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
            <button
              type='button'
              onClick={() => previewVoice()}
              className='px-4 py-3 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer transition-colors'
            >
              Preview
            </button>
          </div>

          <div className='flex items-center justify-between text-white text-sm'>
            <span>Speech Speed: {voiceRate}x</span>
            <input
              type='range'
              min='0.5'
              max='2'
              step='0.1'
              value={voiceRate}
              onChange={(e) => setVoiceRate(e.target.value)}
              className='w-[65%] cursor-pointer'
            />
          </div>
        </div>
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