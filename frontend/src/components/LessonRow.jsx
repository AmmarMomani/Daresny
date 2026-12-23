import { Link } from 'react-router-dom'
import { formatDay, formatPrice, formatTime, subjectTint } from '../lib/format'

/** One line of a timetable: when, what, and an action or price on the right. */
export default function LessonRow({ lesson, to, note, children }) {
  const title = lesson.title
  return (
    <li className={`lesson-row ${subjectTint(lesson.category?.name)}`}>
      <div className="lesson-row__when">
        <strong>{formatTime(lesson.appointment)}</strong>
        <span>{formatDay(lesson.appointment)}</span>
      </div>
      <div className="lesson-row__what">
        <h3>{to ? <Link to={to} className="cover-link">{title}</Link> : title}</h3>
        <p>{[lesson.course, `${lesson.period} minutes`, note].filter(Boolean).join(', ')}</p>
      </div>
      <div className="lesson-row__side">
        {children || <strong>{formatPrice(lesson.price)}</strong>}
      </div>
    </li>
  )
}
