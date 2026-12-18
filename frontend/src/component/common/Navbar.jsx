import React from 'react'
import Login from '../Login'
import { useNavigate } from 'react-router-dom';

const Navbar = () => {
    const navigate = useNavigate();
  return (
    <div className='flex justify-between items-center p-4 bg-gray-100'>
         <div className='flex justify-between items-center w-full'>
            <div className='flex items-center gap-2'>
                <h1 className='text-xl font-bold'>Youva Rojgar</h1>
            </div>
            <div className='flex justify-between items-center gap-4'>
                <ul className='flex gap-4'>
                    <li>Home</li>
                    <li>About</li>
                    <li>Contact</li>
                </ul>
            </div>
            <div className='flex items-center gap-4'>
                <button className='bg-blue-500 text-white px-4 py-2 rounded' onClick={()=>navigate('/login')}>Login</button>
            </div>
         </div>
    </div>
  )
}

export default Navbar