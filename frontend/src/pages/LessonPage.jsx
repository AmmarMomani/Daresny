import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { bookLesson, getLesson } from '../api'
import { formatLongDay, formatPrice, formatTime, plural, subjectTint } from '../lib/format'
import { useUser } from '../lib/session'
import { useLoad } from '../lib/useLoad'
import { useToast } from '../components/Toast'
import { Avatar, ErrorMessage, Loading, Rating, SubjectTag } from '../components/ui'

export default function LessonPage() {
  const { id } = useParams()
  const user = useUser()
  const toast = useToast()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { data: lesson, error, reload } = useLoad((signal) => getLesson(id, signal), id)
  const [bookingError, setBookingError] = useState(null)
  const [busy, setBusy] = useState(false)

  if (error) return <div className="container page"><ErrorMessage error={error} onRetry={reload} /></div>
  if (!lesson) return <Loading />

  const isOpen = lesson.status === 'available' && new Date(lesson.appointment) > new Date()
  const book = async () => {
    setBusy(true)
    setBookingError(null)
    try {
      await bookLesson(lesson._id)
      toast('Request sent. The teacher will confirm it soon.')
      navigate('/student/reservations')
    } catch (err) {
      setBookingError(err)
      setBusy(false)
    }
  }

  return (
    <div className="container page lesson-page">
      <div>
        <div className="tags">
          <SubjectTag name={lesson.category?.name} tint={subjectTint(lesson.category?.name)} />
          <span className="tag">{lesson.courseType === 'school' ? 'School' : 'University'}</span>
        </div>
        <h1>{lesson.title}</h1>
        <p className="lead">{lesson.course}</p>
        <p className="prose">{lesson.description}</p>

        <h2>Your teacher</h2>
        <Link to={`/teacherLectures/${lesson.teacher._id}`} className="person person--link">
          <Avatar name={lesson.teacher.userName} />
          <span>
            <strong>{lesson.teacher.userName}</strong>
            <Rating value={lesson.teacher.avarigeRatingIfTeacher} count={lesson.teacher.ratingTimesIfTeacher} />
            <span className="muted">{plural(lesson.teacher.lecturesGiven, 'lesson')} given</span>
          </span>
        </Link>
      </div>

      <aside className={`booking ${subjectTint(lesson.category?.name)}`} aria-label="Booking">
        <p className="booking__time">{formatTime(lesson.appointment)}</p>
        <p>{formatLongDay(lesson.appointment)}</p>
        <p>{lesson.period} minutes, one to one</p>
        <p className="booking__price">{formatPrice(lesson.price)}</p>
        {bookingError && <ErrorMessage error={bookingError} />}
        {!isOpen && <p><strong>This slot is no longer open.</strong></p>}
        {isOpen && !user && <Link className="button button--large" to="/login" state={{ from: pathname }}>Log in to book</Link>}
        {isOpen && user?.role === 'student' && (
          <button className="button button--large" onClick={book} disabled={busy}>{busy ? 'Sending request…' : 'Book this lesson'}</button>
        )}
        {isOpen && user && user.role !== 'student' && <p>Only student accounts can book lessons.</p>}
        {isOpen && <small>You pay after the lesson. Cancel for free until it starts.</small>}
      </aside>
    </div>
  )
}
