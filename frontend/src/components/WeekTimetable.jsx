import { Link } from 'react-router-dom'
import { formatPrice, formatTime, subjectTint } from '../lib/format'

const DAYS = 6
const MIN_HOURS = 5

const dayStart = (offset) => {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + offset)
  return date
}
const dayIndex = (value) => {
  const date = new Date(value)
  date.setHours(0, 0, 0, 0)
  return Math.round((date - dayStart(0)) / 86400000)
}
const startMinute = (value) => new Date(value).getHours() * 60 + new Date(value).getMinutes()

/** Keeps the first lesson when two overlap, so slots never cover each other. */
const withoutOverlaps = (lessons) => {
  const busyUntil = {}
  return [...lessons]
    .sort((a, b) => new Date(a.appointment) - new Date(b.appointment))
    .filter((lesson) => {
      const start = new Date(lesson.appointment).getTime()
      const day = dayIndex(lesson.appointment)
      if (start < (busyUntil[day] || 0)) return false
      busyUntil[day] = start + Math.max(lesson.period, 45) * 60000
      return true
    })
}

/** The next days as a school timetable. Each open lesson is a coloured slot. */
export default function WeekTimetable({ lessons, isExample }) {
  const slots = withoutOverlaps(lessons.filter((l) => dayIndex(l.appointment) >= 0 && dayIndex(l.appointment) < DAYS))
  const firstHour = Math.min(...slots.map((l) => Math.floor(startMinute(l.appointment) / 60)))
  const lastHour = Math.min(24, Math.max(
    firstHour + MIN_HOURS,
    ...slots.map((l) => Math.ceil((startMinute(l.appointment) + Math.max(l.period, 45)) / 60)),
  ))
  const hours = Array.from({ length: lastHour - firstHour }, (_, i) => firstHour + i)

  return (
    <div className="timetable" style={{ '--hours': hours.length, '--days': DAYS }}>
      <div className="timetable__hours" aria-hidden="true">
        {hours.map((hour) => <span key={hour}>{String(hour).padStart(2, '0')}:00</span>)}
      </div>
      {Array.from({ length: DAYS }, (_, day) => {
        const date = dayStart(day)
        const daySlots = slots.filter((l) => dayIndex(l.appointment) === day)
        return (
          <section key={day} className={`timetable__day ${daySlots.length ? '' : 'is-free'}`}>
            <h3>
              {day === 0 ? 'Today' : date.toLocaleDateString('en-GB', { weekday: 'long' })}
              <span>{date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
            </h3>
            <div className="timetable__slots">
              {daySlots.map((lesson) => (
                <Link
                  key={lesson._id}
                  to={isExample ? '/register' : `/student/LectureDetails/${lesson._id}`}
                  className={`slot ${subjectTint(lesson.category?.name)}`}
                  style={{
                    '--top': (startMinute(lesson.appointment) - firstHour * 60) / 60,
                    '--height': Math.max(lesson.period, 45) / 60,
                  }}
                >
                  <strong>{lesson.title}</strong>
                  <span>{formatTime(lesson.appointment)}, {formatPrice(lesson.price)}</span>
                  <span className="slot__teacher">{lesson.teacher?.userName}</span>
                </Link>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
