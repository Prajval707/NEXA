import {Routes,Route, Navigate} from 'react-router-dom'
import SignUp from './pages/SignUp'
import SignIn from './pages/SignIn'
import Customize from './pages/customize'
import Home from './pages/Home'
import { useContext } from 'react'
import { userDataContext } from './context/UserContext'
import Customize2 from './pages/Customize2'


function App() {
  const{userData,loading } =useContext(userDataContext)
  if (loading) {
    return null 
  }
  return (
    <Routes>
      <Route path='/signup' element={!userData?<SignUp/>:<Navigate to={'/'}/>}/>
      <Route path='/signin' element={!userData?<SignIn/>:<Navigate to={'/'}/>}/>
      <Route path='/customize' element={userData?<Customize/>:<Navigate to={'/signin'}/>}/>
      <Route path='/customize2' element={userData?<Customize2/>:<Navigate to={'/signin'}/>}/>
      <Route path='/' element={userData? (userData.assistantImage && userData.assistantName? <Home />: <Navigate to="/customize" />): <Navigate to="/signin" />}/>
    </Routes>
  )
}

export default App
