import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { answerRequest, getRequest } from '../api'
import { formatLongDay, formatPrice, formatTime } from '../lib/format'
import { useLoad } from '../lib/useLoad'
import { useToast } from '../components/Toast'
import { ErrorMessage, Loading, PageHead, Status } from '../components/ui'

export default function RequestPage() {
  const { reservationId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { data, error, reload } = useLoad((signal) => getRequest(reservationId, signal), reservationId)
  const [answerError, setAnswerError] = useState(null)
  const [busy, setBusy] = useState(false)

  if (error) return <div className="container page"><ErrorMessage error={error} onRetry={reload} /></div>
  if (!data) return <Loading />
  const { lectureId: lesson, studentId: student } = data

  const answer = async (status) => {
    setBusy(true)
    setAnswerError(null)
    try {
      await answerRequest(data._id, status)
      toast(status === 'confirmed' ? 'Lesson accepted.' : 'Request declined. The slot is open again.')
      navigate('/teacher')
    } catch (err) {
      setAnswerError(err)
      setBusy(false)
    }
  }

  return (
    <div className="container container--narrow page">
      <PageHead title={lesson.title} action={<Status value={data.status} />} />
      <dl className="details">
        <div><dt>Student</dt><dd>{student.userName}<br /><a href={`mailto:${student.email}`}>{student.email}</a></dd></div>
        <div><dt>Time</dt><dd>{formatLongDay(lesson.appointment)}, {formatTime(lesson.appointment)}</dd></div>
        <div><dt>Length</dt><dd>{lesson.period} minutes</dd></div>
        <div><dt>Course</dt><dd>{lesson.course}</dd></div>
        <div><dt>Subject</dt><dd>{lesson.category?.name}</dd></div>
        <div><dt>Price</dt><dd>{formatPrice(lesson.price)}</dd></div>
      </dl>
      {answerError && <ErrorMessage error={answerError} />}
      <div className="actions">
        {data.status === 'pending' ? (
          <>
            <button className="button button--large" disabled={busy} onClick={() => answer('confirmed')}>Accept lesson</button>
            <button className="button button--large button--quiet" disabled={busy} onClick={() => answer('rejected')}>Decline</button>
          </>
        ) : <Link className="button button--quiet" to="/teacher">Back to dashboard</Link>}
      </div>
    </div>
  )
}
