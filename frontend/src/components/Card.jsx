import React, { useContext } from 'react'
import { userDataContext } from '../context/UserContext'

const Card = ({image}) => {
    const {serverUrl,userData,setUserData,frontendImage,setFrontendImage,backendImage,setBackendImage,selectedImage,setSelectedImage} =useContext(userDataContext)
  return (
    <div className={`w-[70px] h-[140px] lg:w-[150px] lg:h-[250px] bg-[#0f0f9e]  border-4 border-[blue] rounded-2xl overflow-hidden hover:shadow-2xl hover:shadow-[#3838d8] cursor-pointer hover:border-white ${selectedImage==image ? "border-4 border-white shadow-2xl shadow-[#3838d8] ":null }`} onClick={()=>{
        setSelectedImage(image)
        setBackendImage(null)
        setFrontendImage(null)
    }}>
        <img src={image} className='h-full object-cover'/>
    </div>
  )
}

export default Card