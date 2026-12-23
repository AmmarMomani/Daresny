import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ZegoUIKitPrebuilt } from '@zegocloud/zego-uikit-prebuilt'
import { ZegoSuperBoardManager } from 'zego-superboard-web'
import { getRoomAccess, joinedRoom, leftRoom } from '../api'
import { useUser } from '../lib/session'
import { ErrorMessage, Loading } from '../components/ui'

/** The video room. The room id is the reservation id. */
export default function MeetingPage() {
  const { reservationId } = useParams()
  const user = useUser()
  const navigate = useNavigate()
  const container = useRef(null)
  const [error, setError] = useState(null)
  const [ready, setReady] = useState(false)
  const { id, name, role } = user

  useEffect(() => {
    let room = null
    let closed = false
    let joined = false

    // Leaving can be reported by the room or by this page closing, but only once.
    const reportLeaving = () => {
      if (!joined) return
      joined = false
      leftRoom(reservationId).catch(() => {}) // the server also closes abandoned lessons
    }

    const start = async () => {
      const { appId, token } = await getRoomAccess(reservationId)
      if (closed) return
      room = ZegoUIKitPrebuilt.create(
        ZegoUIKitPrebuilt.generateKitTokenForProduction(appId, token, reservationId, id, name || role),
      )
      room.addPlugins({ ZegoSuperBoardManager })
      room.joinRoom({
        container: container.current,
        scenario: { mode: ZegoUIKitPrebuilt.OneONoneCall },
        maxUsers: 2,
        showScreenSharingButton: true,
        onJoinRoom: () => {
          joined = true
          joinedRoom(reservationId).catch(setError)
        },
        onLeaveRoom: () => {
          reportLeaving()
          if (!closed) navigate(role === 'student' ? `/student/meetingRate/${reservationId}` : '/teacher/reservations')
        },
      })
      setReady(true)
    }

    start().catch((err) => !closed && setError(err))
    return () => {
      closed = true
      reportLeaving()
      room?.destroy()
    }
  }, [reservationId, id, name, role, navigate])

  return (
    <div className="room">
      {error && (
        <div className="container container--narrow page">
          <h1>The lesson could not be opened</h1>
          <ErrorMessage error={error} />
          <Link className="button" to={`/${role}/reservations`}>Back to my lessons</Link>
        </div>
      )}
      {!ready && !error && <Loading label="Opening the room" />}
      <div ref={container} className="room__video" hidden={Boolean(error)} />
    </div>
  )
}
