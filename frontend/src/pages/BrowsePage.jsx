import { Link, useSearchParams } from 'react-router-dom'
import { getCategories, getTeachers } from '../api'
import { formatDay, formatPrice, formatTime, plural, subjectTint } from '../lib/format'
import { useLoad } from '../lib/useLoad'
import SearchBox from '../components/SearchBox'
import { Avatar, Empty, ErrorMessage, Field, Loading, PageHead, Pagination, Rating, SubjectTag } from '../components/ui'

const FILTERS = ['category', 'courseType', 'rating']

function TeacherCard({ teacher }) {
  return (
    <li className="teacher-card">
      <Avatar name={teacher.userName} />
      <div className="teacher-card__main">
        <h2><Link to={`/teacherLectures/${teacher._id}`} className="cover-link">{teacher.userName}</Link></h2>
        <Rating value={teacher.avarigeRatingIfTeacher} count={teacher.ratingTimesIfTeacher} />
        <div className="tags">
          {teacher.categories.map((c) => <SubjectTag key={c._id} name={c.name} tint={subjectTint(c.name)} />)}
        </div>
      </div>
      <dl className="teacher-card__facts">
        <div><dt>Next lesson</dt><dd>{formatDay(teacher.nextAppointment)}, {formatTime(teacher.nextAppointment)}</dd></div>
        <div><dt>{plural(teacher.lectureCount, 'open lesson')}</dt><dd>from {formatPrice(teacher.minPrice)}</dd></div>
      </dl>
    </li>
  )
}

export default function BrowsePage() {
  // Filters live in the URL, so a search can be shared or bookmarked.
  const [params, setParams] = useSearchParams()
  const query = Object.fromEntries(params)
  const page = Number(query.page) || 1

  const { data: categories } = useLoad(getCategories)
  const { data, error, loading, reload } = useLoad((signal) => getTeachers({ limit: 6, ...query }, signal), params.toString())

  const update = (changes) => {
    const next = { ...query, page: '', ...changes }
    setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value)))
  }
  const hasFilters = Boolean(query.search) || FILTERS.some((name) => query[name])
  const select = (name) => ({ as: 'select', value: query[name] || '', onChange: (e) => update({ [name]: e.target.value }) })

  return (
    <div className="container page">
      <PageHead title="Find a teacher">Everyone listed here has at least one open lesson.</PageHead>

      <SearchBox value={query.search || ''} onSearch={(search) => update({ search })} />
      <div className="filters">
        <Field label="Subject" {...select('category')}>
          <option value="">All subjects</option>
          {(categories || []).map((c) => <option key={c._id}>{c.name}</option>)}
        </Field>
        <Field label="Level" {...select('courseType')}>
          <option value="">School and university</option>
          <option value="school">School</option>
          <option value="university">University</option>
        </Field>
        <Field label="Rating" {...select('rating')}>
          <option value="">Any rating</option>
          <option value="4">4 stars or more</option>
          <option value="3">3 stars or more</option>
        </Field>
        {hasFilters && <button className="button button--quiet" onClick={() => setParams({})}>Clear all</button>}
      </div>

      {error && <ErrorMessage error={error} onRetry={reload} />}
      {loading && !data && <Loading label="Loading teachers" />}
      {data?.data.length === 0 && (
        <Empty title="No teachers match">
          <p>{hasFilters ? 'Try another subject or clear the filters.' : 'New lessons are added often, so check again soon.'}</p>
        </Empty>
      )}
      {data && (
        <>
          <ul className="card-list" aria-busy={loading}>{data.data.map((t) => <TeacherCard key={t._id} teacher={t} />)}</ul>
          <Pagination page={page} pageCount={data.totalPages} onChange={(n) => update({ page: String(n) })} />
        </>
      )}
    </div>
  )
}
