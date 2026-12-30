import React, { useContext, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { userDataContext } from '../context/UserContext'
import axios from 'axios'

const Home = () => {
  const {userData,serverUrl,setUserData,getGeminiResponse}=useContext(userDataContext)
  const navigate=useNavigate()
  const [assistantState, setAssistantState] = useState("listening")
  const [textInput, setTextInput] = useState("")
  const [userText, setUserText] = useState("")
  const [aiText, setAiText] = useState("")
  const [showHistory, setShowHistory] = useState(false)
  const [history, setHistory] = useState(userData?.history || [])
  const recognitionRef = useRef(null)
  const isSpeakingRef = useRef(false)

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

  const speakText = (text) => {
    if (!text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    if (userData?.voiceName) {
      const voices = window.speechSynthesis.getVoices();
      const matched = voices.find(v => v.name === userData.voiceName);
      if (matched) utterance.voice = matched;
    }
    if (userData?.voiceRate) {
      utterance.rate = Number(userData.voiceRate);
    }
    utterance.onstart = () => {
      isSpeakingRef.current = true;
      setAssistantState("speaking");
      try {
        recognitionRef.current?.stop();
      } catch {}
    };
    utterance.onend = () => {
      isSpeakingRef.current = false;
      setAssistantState("listening");
      try {
        recognitionRef.current?.start();
      } catch {}
    };
    window.speechSynthesis.speak(utterance);
  }

  const handleCommand = async (data) => {
    const {type,userInput,response} =   data; 
    speakText(response);

    if (type === "google-search") {
      const searchQuery = encodeURIComponent(userInput);
      const searchUrl = `https://www.google.com/search?q=${searchQuery}`;
      window.open(searchUrl, '_blank', 'noopener,noreferrer');
    }
    if (type === "youtube-search") {
      const searchQuery = encodeURIComponent(userInput);
      const searchUrl = `https://www.youtube.com/results?search_query=${searchQuery}`;
      window.open(searchUrl, '_blank', 'noopener,noreferrer');
    }
    if (type === "youtube-play") {
      const searchQuery = encodeURIComponent(userInput);
      const searchUrl = `https://www.youtube.com/results?search_query=${searchQuery}`;
      window.open(searchUrl, '_blank', 'noopener,noreferrer');
    }
    if (type === "calculator-open") {
      window.open('https://www.google.com/search?q=calculator', '_blank', 'noopener,noreferrer');
    }
    if (type === "instagram-open") {
      window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
    }
    if (type === "facebook-open") {
      window.open('https://www.facebook.com/', '_blank', 'noopener,noreferrer');
    }

  }
  const processCommand = async (commandText) => {
    setUserText(commandText);
    setAiText("");
    setAssistantState("thinking");
    const data = await getGeminiResponse(commandText);
    console.log('AI response:', data);
    if (!data) {
      const fallback = "Sorry, I couldn't reach the server right now.";
      setAiText(fallback);
      speakText(fallback);
      return;
    }
    setAiText(data.response);
    setHistory(prev => [...prev, { command: commandText, response: data.response }]);
    if (data.type === "add-reminder" && "Notification" in window) {
      if (Notification.permission === "granted") {
        new Notification(`${userData?.assistantName || "Assistant"} Reminder`, { body: data.userInput });
      } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then(perm => {
          if (perm === "granted") {
            new Notification(`${userData?.assistantName || "Assistant"} Reminder`, { body: data.userInput });
          }
        });
      }
    }
    handleCommand(data);
  }

  const handleDeleteHistoryItem = async (id, idx) => {
    try {
      if (id) {
        const res = await axios.delete(`${serverUrl}/api/user/history/${id}`, { withCredentials: true });
        setHistory(res.data);
      } else {
        setHistory(prev => prev.filter((_, i) => i !== idx));
      }
    } catch (error) {
      console.log(error);
    }
  }

  const handleClearAllHistory = async () => {
    try {
      await axios.delete(`${serverUrl}/api/user/history`, { withCredentials: true });
      setHistory([]);
    } catch (error) {
      console.log(error);
    }
  }

  const handleTextSubmit = async (e) => {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed) return;
    setTextInput("");
    await processCommand(trimmed);
  }

  useEffect(()=>{
    const speechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!speechRecognition) return;
    const recognition = new speechRecognition();
    recognition.continuous = true;
    recognition.lang = 'en-US';
    recognitionRef.current = recognition;

    recognition.onresult = async(event) => {
      const transcript = event.results[event.results.length - 1][0].transcript.trim();
      console.log('Recognized speech:', transcript);
      setUserText(transcript);
      if (userData?.assistantName && transcript.toLowerCase().includes(userData.assistantName.toLowerCase())) {
        console.log('Wake word detected!');
        await processCommand(transcript);
      }
    }

    recognition.onend = () => {
      if (!isSpeakingRef.current) {
        try {
          recognition.start();
        } catch {}
      }
    }

    recognition.start();

    return () => {
      recognition.onend = null;
      try {
        recognition.stop();
      } catch {}
    }
  },[])

  return (
    <div className='w-full h-[100vh] bg-gradient-to-t from-[black] to-[#0e0069] flex justify-center items-center flex-col gap-[15px] relative '>


      <button className='min-w-[180px] py-3 bg-white hover:bg-gray-200 text-black rounded-md font-semibold transition-colors mt-[30px] cursor-pointer absolute top-[20px] right-[30px]' onClick={handleLogout}>LOGOUT</button>

      <button className='min-w-[180px] py-3 bg-white hover:bg-gray-200 text-black rounded-md font-semibold transition-colors mt-[30px] cursor-pointer absolute top-[80px] right-[30px]' onClick={()=>navigate("/customize")}>CUSTOMIZE ASSISTANT</button>
      <button className='min-w-[180px] py-3 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-md font-semibold transition-colors mt-[30px] cursor-pointer absolute top-[140px] right-[30px]' onClick={()=>setShowHistory(prev => !prev)}>{showHistory ? "HIDE HISTORY" : "HISTORY"}</button>

      {showHistory && (
        <div className='fixed top-0 left-0 h-full w-[320px] bg-[#0b0b2b]/95 border-r border-white/15 p-5 overflow-y-auto z-50 flex flex-col gap-3'>
          <div className='flex justify-between items-center mb-2'>
            <h2 className='text-white font-bold text-lg'>Conversation History</h2>
            <div className='flex items-center gap-3'>
              {history.length > 0 && (
                <button onClick={handleClearAllHistory} className='text-xs text-red-400 hover:text-red-300 cursor-pointer'>Clear All</button>
              )}
              <button onClick={()=>setShowHistory(false)} className='text-gray-300 hover:text-white cursor-pointer'>✕</button>
            </div>
          </div>
          {history.length === 0 ? (
            <p className='text-gray-400 text-sm'>No conversations yet.</p>
          ) : (
            history.map((item, idx) => (
              <div key={item._id || idx} className='bg-white/5 rounded-lg p-3 text-sm border border-white/10 relative pr-8'>
                <button
                  onClick={() => handleDeleteHistoryItem(item._id, idx)}
                  className='absolute top-2 right-2 text-gray-400 hover:text-red-400 text-xs cursor-pointer'
                  title='Delete'
                >
                  ✕
                </button>
                <p className='text-blue-300 font-semibold'>You: {item.command}</p>
                <p className='text-gray-200 mt-1'>{userData?.assistantName}: {item.response}</p>
              </div>
            ))
          )}
        </div>
      )}


      <div className='w-[70px] h-[140px] lg:w-[150px] lg:h-[250px] bg-[#0f0f9e]  border-4 border-[blue] rounded-2xl overflow-hidden shadow-2xl shadow-[#2323ff]  border-white flex justify-center items-center'>
           <img src={userData?.assistantImage} className='h-full object-cover'/>           
      </div>
      <h1 className='text-white text-[30px] text-center mb-[10px]'>I'm {userData?.assistantName}</h1>
      <p className='text-blue-300 text-sm uppercase tracking-widest mb-[15px]'>{assistantState}</p>

      {(userText || aiText) && (
        <div className='w-[90%] max-w-[500px] bg-white/10 border border-white/15 rounded-xl p-4 mb-4 text-center flex flex-col gap-2'>
          {userText && <p className='text-blue-300 text-sm'><span className='font-semibold'>You:</span> {userText}</p>}
          {aiText && <p className='text-white text-base font-medium'><span className='font-semibold text-blue-400'>{userData?.assistantName}:</span> {aiText}</p>}
        </div>
      )}

      <form onSubmit={handleTextSubmit} className='flex gap-2 w-[90%] max-w-[500px]'>
        <input
          type='text'
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder={`Ask ${userData?.assistantName || 'assistant'} anything...`}
          className='flex-1 px-4 py-2 rounded-full bg-white/10 text-white placeholder-gray-300 border border-white/20 focus:outline-none focus:border-blue-400'
        />
        <button
          type='submit'
          className='px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer transition-colors'
        >
          Send
        </button>
      </form>

    </div>
  )
}

export default Home