import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { roomUrl, roomsApi } from '../api/rooms'

export function useJoinRoom(roomId, expiresAt, onJoined) {
  const navigate = useNavigate()
  const active = useRef(false)
  const pending = useRef(false)
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState('')
  const [elapsed, setElapsed] = useState(null)
  const deadline = Date.parse(expiresAt)
  const expired = Number.isFinite(deadline) && (elapsed === deadline || deadline <= Date.now())

  useEffect(() => {
    active.current = true
    return () => { active.current = false }
  }, [])

  useEffect(() => {
    if (!roomId || !Number.isFinite(deadline) || expired) return
    const timer = setTimeout(() => setElapsed(deadline), deadline - Date.now())
    return () => clearTimeout(timer)
  }, [roomId, deadline, expired])

  async function join() {
    if (pending.current || !roomId) return
    if (deadline <= Date.now()) {
      setElapsed(deadline)
      return
    }

    pending.current = true
    setJoining(true)
    setError('')
    try {
      const room = await roomsApi.join(roomId)
      if (active.current) {
        navigate(roomUrl(room.id))
        onJoined?.()
      }
    } catch (error) {
      if (active.current) setError(error.message)
    } finally {
      pending.current = false
      if (active.current) setJoining(false)
    }
  }

  return { join, joining, expired, error }
}
