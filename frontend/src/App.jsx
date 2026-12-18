import React from 'react'
import { Route , Routes } from 'react-router-dom'
import Home from './pages/Home'
import Navbar from './component/common/Navbar'
import Login from './component/Login'

const App = () => {
  return (
    <div>
        <Navbar />
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
        </Routes>
    </div>
  )
}

export default App