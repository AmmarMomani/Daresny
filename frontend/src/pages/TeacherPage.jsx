import { useParams } from 'react-router-dom'
import { getRatings, getTeacherLessons } from '../api'
import { formatDate, plural } from '../lib/format'
import { useLoad } from '../lib/useLoad'
import LessonRow from '../components/LessonRow'
import { Avatar, Empty, ErrorMessage, Loading, Rating } from '../components/ui'

export default function TeacherPage() {
  const { teacherId } = useParams()
  const { data, error, reload } = useLoad((signal) => getTeacherLessons(teacherId, signal), teacherId)
  const { data: ratings } = useLoad((signal) => getRatings(teacherId, signal), teacherId)
  const reviews = (ratings?.ratings || []).filter((r) => r.review)

  if (error) return <div className="container page"><ErrorMessage error={error} onRetry={reload} /></div>
  if (!data) return <Loading />
  const { teacher, data: lessons } = data

  return (
    <div className="container page">
      <div className="person">
        <Avatar name={teacher.userName} large />
        <div>
          <h1>{teacher.userName}</h1>
          <p><Rating value={teacher.avarigeRatingIfTeacher} count={teacher.ratingTimesIfTeacher} /></p>
          <p className="muted">{plural(teacher.lecturesGiven, 'lesson')} given</p>
        </div>
      </div>

      <h2>Open lessons</h2>
      {lessons.length === 0 && <Empty title="No open lessons right now"><p>All slots are booked. Check again later.</p></Empty>}
      <ul className="lesson-list">
        {lessons.map((l) => <LessonRow key={l._id} lesson={l} to={`/student/LectureDetails/${l._id}`} note={l.category?.name} />)}
      </ul>

      {reviews.length > 0 && (
        <>
          <h2>What students said</h2>
          <ul className="reviews">
            {reviews.map((r) => (
              <li key={r._id}>
                <Rating value={r.rating} />
                <p>{r.review}</p>
                <small className="muted">{r.lectureId?.title}, {formatDate(r.createdAt)}</small>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
