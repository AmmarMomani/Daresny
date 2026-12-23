import { Link } from 'react-router-dom'
import { getLessons } from '../api'
import { homeFor, useUser } from '../lib/session'
import { useLoad } from '../lib/useLoad'
import WeekTimetable from '../components/WeekTimetable'

const at = (days, hour, minute = 0) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(hour, minute, 0, 0)
  return date.toISOString()
}

// Shown only while there are no open lessons to display.
const EXAMPLE = [
  ['Limits and continuity', 'Mathematics', 1, 15, 0, 60, 15],
  ['Your first web page', 'Programming', 1, 17, 0, 90, 20],
  ['Newton’s laws', 'Physics', 2, 16, 0, 60, 12],
  ['Speaking practice', 'English', 3, 15, 30, 60, 14],
  ['Linked lists', 'Programming', 4, 17, 0, 90, 20],
  ['Balancing equations', 'Chemistry', 5, 15, 0, 60, 10],
].map(([title, category, day, hour, minute, period, price]) => ({
  _id: title, title, category: { name: category }, appointment: at(day, hour, minute), period, price,
}))

const isThisWeek = (lesson) => new Date(lesson.appointment) < new Date(at(5, 23, 59))

export default function HomePage() {
  const user = useUser()
  const { data, loading } = useLoad((signal) => getLessons({ limit: 30 }, signal))
  const open = (data?.data || []).filter(isThisWeek)
  const isExample = open.length === 0

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Private lessons, at a time that suits you</h1>
          <p className="lead">
            Pick an open slot with a teacher you like. Meet one to one by video, and pay when the lesson is done.
          </p>
          <div className="actions">
            <Link className="button button--large" to="/availableLectures">Find a teacher</Link>
            {user
              ? <Link className="button button--large button--quiet" to={homeFor(user.role)}>Go to my page</Link>
              : <Link className="button button--large button--quiet" to="/register?role=teacher">Teach on Daresny</Link>}
          </div>
          {!loading && (
            <>
              <h2 className="hero__caption">{isExample ? 'What a week can look like' : 'Open lessons in the next days'}</h2>
              <WeekTimetable lessons={isExample ? EXAMPLE : open} isExample={isExample} />
            </>
          )}
        </div>
      </section>

      <section className="container section">
        <h2>How a lesson works</h2>
        <ol className="steps">
          <li><h3>Book a slot</h3><p>Browse by subject, level or rating, then request the lesson you want.</p></li>
          <li><h3>The teacher confirms</h3><p>You see the answer under My lessons. If they decline, the slot opens again and you pay nothing.</p></li>
          <li><h3>Meet by video</h3><p>Join from your browser. Share your screen and draw on the whiteboard together.</p></li>
          <li><h3>Pay and rate</h3><p>The price leaves your balance after the lesson. Your rating helps the next student choose.</p></li>
        </ol>
      </section>

      <section className="container section split">
        <div>
          <h2>For students</h2>
          <p>School and university subjects, one teacher, no group. Prices are set per lesson, so you always know the cost before you book.</p>
          <Link to="/availableLectures">See all teachers</Link>
        </div>
        <div>
          <h2>For teachers</h2>
          <p>Choose your own hours and prices. Accept the requests you want and follow your earnings from one dashboard.</p>
          <Link to="/register?role=teacher">Create a teacher account</Link>
        </div>
      </section>
    </>
  )
}
