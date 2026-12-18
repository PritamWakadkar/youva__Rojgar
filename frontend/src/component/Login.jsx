import React from 'react'

const Login = () => {
  return (
    <div className='flex items-center justify-center h-screen'>
        <div className= 'p-8 bg-orange-100 rounded shadow-md w-100'>
            <h1 className='text-2xl font-bold mb-4 item-center'>Login</h1>
            <form className='flex flex-col gap-4'>
                <input type="text" placeholder='Username' className='border border-gray-300 p-2 rounded'/>
                <input type="password" placeholder='Password' className='border border-gray-300 p-2 rounded'/>
                <button className='bg-blue-500 text-white px-4 py-2 rounded'>Login</button>
            </form>
        </div>

    </div>
  )
}

export default Login