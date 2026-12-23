import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { cancelReservation, getReservations } from '../api'
import { useLoad } from '../lib/useLoad'
import LessonRow from '../components/LessonRow'
import { useToast } from '../components/Toast'
import { Empty, ErrorMessage, Loading, Modal, PageHead, Pagination, Status } from '../components/ui'

const EARLY = 5 * 60000 // the room opens five minutes before the start

const canJoin = ({ status, lectureId: lesson }, now) => {
  if (status === 'in-progress') return true
  const start = new Date(lesson.appointment).getTime()
  return status === 'confirmed' && now >= start - EARLY && now <= start + lesson.period * 60000
}

function CancelDialog({ reservation, onClose, onDone }) {
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const cancel = async () => {
    setBusy(true)
    try {
      await cancelReservation(reservation._id)
      onDone()
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }
  return (
    <Modal title="Cancel this lesson?" onClose={onClose}>
      <p>“{reservation.lectureId.title}” will be removed from your lessons and its slot opens for other students.</p>
      {error && <ErrorMessage error={error} />}
      <div className="actions">
        <button className="button button--danger" onClick={cancel} disabled={busy}>Cancel lesson</button>
        <button className="button button--quiet" onClick={onClose}>Keep lesson</button>
      </div>
    </Modal>
  )
}

export default function MyLessonsPage({ role }) {
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [canceling, setCanceling] = useState(null)
  const [now, setNow] = useState(Date.now())
  const { data, error, loading, reload } = useLoad((signal) => getReservations(role, { page, limit: 8 }, signal), `${role}-${page}`)

  // Makes the join button appear on time without a page reload.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])

  const reservations = (data?.reservations || []).filter((r) => r.lectureId)
  return (
    <div className="container page">
      <PageHead title="My lessons">The room opens five minutes before a lesson starts.</PageHead>
      {error && <ErrorMessage error={error} onRetry={reload} />}
      {loading && !data && <Loading label="Loading lessons" />}
      {data && reservations.length === 0 && (
        <Empty title="No lessons coming up">
          {role === 'student'
            ? <Link className="button" to="/availableLectures">Find a teacher</Link>
            : <Link className="button" to="/teacher/NewLecture">Add a lesson</Link>}
        </Empty>
      )}
      <ul className="lesson-list" aria-busy={loading}>
        {reservations.map((r) => {
          const other = role === 'student' ? r.teacherId : r.studentId
          return (
            <LessonRow key={r._id} lesson={r.lectureId} note={other && `with ${other.userName}`}>
              <Status value={r.status} />
              {canJoin(r, now) && <Link className="button" to={`/meeting/${r._id}`}>Join lesson</Link>}
              {r.status !== 'in-progress' && <button className="button button--quiet" onClick={() => setCanceling(r)}>Cancel</button>}
            </LessonRow>
          )
        })}
      </ul>
      <Pagination page={page} pageCount={data?.totalPages} onChange={setPage} />
      {canceling && (
        <CancelDialog
          reservation={canceling}
          onClose={() => setCanceling(null)}
          onDone={() => { setCanceling(null); toast('Lesson canceled.'); setPage(1); reload() }}
        />
      )}
    </div>
  )
}
