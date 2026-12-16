import React, { useEffect } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'

export const CaptainLogout = () => {
    const navigate = useNavigate()

    useEffect(() => {
        const token = localStorage.getItem('token')

        axios.get(`${import.meta.env.VITE_BASE_URL}/captains/logout`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }).catch((err) => {
            console.log(err)
        }).finally(() => {
            // Always clear the local session and go back to login
            localStorage.removeItem('token')
            navigate('/captain-login')
        })
    }, [])

    return (
        <div>Logging out...</div>
    )
}

export default CaptainLogout
