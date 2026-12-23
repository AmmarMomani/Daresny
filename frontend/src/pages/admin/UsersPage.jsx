import { useState } from 'react'
import { getUserHistory, getUsers, setUserBlocked } from '../../api'
import { formatDate } from '../../lib/format'
import { useLoad } from '../../lib/useLoad'
import LessonRow from '../../components/LessonRow'
import { useToast } from '../../components/Toast'
import { Empty, ErrorMessage, Field, Loading, Modal, PageHead, Pagination, Status } from '../../components/ui'

function UserDialog({ user, onClose, onChanged }) {
  const { data, error, loading } = useLoad((signal) => getUserHistory(user._id, signal), user._id)
  const [blockError, setBlockError] = useState(null)
  const [busy, setBusy] = useState(false)
  const history = (data || []).filter((r) => r.lectureId)

  const toggle = async () => {
    setBusy(true)
    try {
      await setUserBlocked(user._id, !user.isBlocked)
      onChanged(user.isBlocked ? `${user.userName} can log in again.` : `${user.userName} is blocked.`)
    } catch (err) {
      setBlockError(err)
      setBusy(false)
    }
  }

  return (
    <Modal title={user.userName} onClose={onClose}>
      <p>{user.email}</p>
      <button className={`button ${user.isBlocked ? '' : 'button--danger'}`} onClick={toggle} disabled={busy}>
        {user.isBlocked ? 'Unblock user' : 'Block user'}
      </button>
      {blockError && <ErrorMessage error={blockError} />}
      <h3>Lesson history</h3>
      {loading && <Loading />}
      {error && <ErrorMessage error={error} />}
      {data && history.length === 0 && <Empty title="No lessons yet" />}
      <ul className="lesson-list">
        {history.map((r) => (
          <LessonRow
            key={r._id}
            lesson={r.lectureId}
            note={user.role === 'teacher' ? r.studentId && `with ${r.studentId.userName}` : r.lectureId.teacher && `with ${r.lectureId.teacher.userName}`}
          >
            <Status value={r.status} />
          </LessonRow>
        ))}
      </ul>
    </Modal>
  )
}

export default function UsersPage() {
  const toast = useToast()
  const [query, setQuery] = useState({ page: 1, role: '', search: '', sort: 'createdAt-desc' })
  const [selected, setSelected] = useState(null)
  const [sortBy, sortOrder] = query.sort.split('-')
  const { data, error, loading, reload } = useLoad(
    (signal) => getUsers({ page: query.page, limit: 10, role: query.role, search: query.search, sortBy, sortOrder }, signal),
    JSON.stringify(query),
  )
  const field = (name) => ({ value: query[name], onChange: (e) => setQuery({ ...query, page: 1, [name]: e.target.value }) })

  return (
    <div className="container page">
      <PageHead title="Users" />
      <div className="filters">
        <Field label="Name or email" type="search" {...field('search')} />
        <Field label="Role" as="select" {...field('role')}>
          <option value="">Students and teachers</option>
          <option value="student">Students</option>
          <option value="teacher">Teachers</option>
        </Field>
        <Field label="Sort by" as="select" {...field('sort')}>
          <option value="createdAt-desc">Newest first</option>
          <option value="createdAt-asc">Oldest first</option>
          <option value="userName-asc">Name</option>
        </Field>
      </div>
      {error && <ErrorMessage error={error} onRetry={reload} />}
      {loading && !data && <Loading label="Loading users" />}
      {data?.totalUsers === 0 && <Empty title="No users match" />}
      {data?.totalUsers > 0 && (
        <div className="table-scroll" aria-busy={loading}>
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Access</th></tr></thead>
            <tbody>
              {data.data.users.map((u) => (
                <tr key={u._id}>
                  <td><button className="link-button" onClick={() => setSelected(u)}>{u.userName}</button></td>
                  <td>{u.email}</td>
                  <td>{u.role === 'teacher' ? 'Teacher' : 'Student'}</td>
                  <td>{formatDate(u.createdAt)}</td>
                  <td>{u.isBlocked ? <span className="tag tint-coral">Blocked</span> : 'Active'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={query.page} pageCount={data?.totalPages} onChange={(page) => setQuery({ ...query, page })} />
      {selected && (
        <UserDialog
          user={selected}
          onClose={() => setSelected(null)}
          onChanged={(message) => { setSelected(null); toast(message); reload() }}
        />
      )}
    </div>
  )
}
