import { Link } from 'react-router-dom'
import { getEarnings, getRequests } from '../api'
import { formatPrice } from '../lib/format'
import { useUser } from '../lib/session'
import { useLoad } from '../lib/useLoad'
import LessonRow from '../components/LessonRow'
import { Empty, ErrorMessage, Loading, PageHead } from '../components/ui'

export default function TeacherDashboardPage() {
  const user = useUser()
  const earnings = useLoad(getEarnings)
  const requests = useLoad(getRequests)
  const list = (requests.data || []).filter((r) => r.lectureId)

  return (
    <div className="container page">
      <PageHead title={`Hello, ${user?.name || 'teacher'}`} action={<Link className="button" to="/teacher/NewLecture">Add a lesson</Link>} />
      {earnings.error && <ErrorMessage error={earnings.error} onRetry={earnings.reload} />}
      {earnings.data && (
        <dl className="figures">
          <div><dt>Balance</dt><dd>{formatPrice(earnings.data.balance)}</dd></div>
          <div><dt>Earned last month</dt><dd>{formatPrice(earnings.data.lastMonth)}</dd></div>
          <div><dt>Earned in total</dt><dd>{formatPrice(earnings.data.total)}</dd></div>
          <div><dt>Lessons given</dt><dd>{earnings.data.lessons}</dd></div>
        </dl>
      )}

      <h2>Requests waiting for you</h2>
      {requests.error && <ErrorMessage error={requests.error} onRetry={requests.reload} />}
      {requests.loading && !requests.data && <Loading label="Loading requests" />}
      {requests.data && list.length === 0 && (
        <Empty title="No open requests"><p>When a student books one of your lessons, it appears here.</p></Empty>
      )}
      <ul className="lesson-list">
        {list.map((r) => (
          <LessonRow key={r._id} lesson={r.lectureId} note={r.studentId && `from ${r.studentId.userName}`} to={`/teacher/reservationDetailes/${r._id}`} />
        ))}
      </ul>
    </div>
  )
}
