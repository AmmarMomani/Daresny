import { useState } from 'react'
import { Bar } from 'react-chartjs-2'
import { BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js'
import { createCategory, getCategories, getStatistics } from '../../api'
import { useLoad } from '../../lib/useLoad'
import { formatDay, subjectTint } from '../../lib/format'
import { useToast } from '../../components/Toast'
import { Empty, ErrorMessage, Field, Loading, PageHead, SubjectTag } from '../../components/ui'

Chart.register(BarElement, CategoryScale, LinearScale, Tooltip)
Chart.defaults.font.family = 'Readex Pro Variable, sans-serif'
Chart.defaults.color = '#4d6780'

function DailyChart({ title, days, field, empty }) {
  return (
    <section>
      <h2>{title}</h2>
      {days.length === 0 ? <Empty title={empty} /> : (
        <div className="chart">
          <Bar
            aria-label={`${title}: ${days.map((d) => `${d.date}, ${d[field]}`).join('; ')}`}
            role="img"
            data={{
              labels: days.map((d) => formatDay(d.date)),
              datasets: [{ data: days.map((d) => d[field]), backgroundColor: '#1271b5', borderRadius: 4, maxBarThickness: 40 }],
            }}
            options={{
              maintainAspectRatio: false,
              scales: {
                x: { grid: { display: false } },
                y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#d6e4ee' }, border: { display: false } },
              },
            }}
          />
        </div>
      )}
    </section>
  )
}

function Subjects() {
  const toast = useToast()
  const { data, reload } = useLoad(getCategories)
  const [error, setError] = useState(null)
  const onSubmit = async (e) => {
    e.preventDefault()
    const form = e.target
    setError(null)
    try {
      await createCategory(Object.fromEntries(new FormData(form)))
      form.reset()
      toast('Subject added.')
      reload()
    } catch (err) {
      setError(err)
    }
  }
  return (
    <section>
      <h2>Subjects</h2>
      <div className="tags tags--list">{(data || []).map((c) => <SubjectTag key={c._id} name={c.name} tint={subjectTint(c.name)} />)}</div>
      <form className="inline-form" onSubmit={onSubmit}>
        <Field label="Name" name="name" maxLength={50} required />
        <Field label="Description" name="description" maxLength={500} required />
        <button className="button">Add subject</button>
      </form>
      {error && <ErrorMessage error={error} />}
    </section>
  )
}

export default function OverviewPage() {
  const { data, error, reload } = useLoad(getStatistics)
  if (error) return <div className="container page"><ErrorMessage error={error} onRetry={reload} /></div>
  if (!data) return <Loading />
  return (
    <div className="container page">
      <PageHead title="Overview" />
      <dl className="figures">
        <div><dt>Students</dt><dd>{data.studentsCount}</dd></div>
        <div><dt>Teachers</dt><dd>{data.teachersCount}</dd></div>
        <div><dt>Open lessons</dt><dd>{data.availableLecturesCount}</dd></div>
        <div><dt>Lessons in progress</dt><dd>{data.inProgressReservationsCount}</dd></div>
      </dl>
      <div className="split">
        <DailyChart title="Open lessons per day" days={data.availableByDate} field="availableLectures" empty="No open lessons" />
        <DailyChart title="Completed lessons per day" days={data.completedByDate} field="completedReservations" empty="No completed lessons yet" />
      </div>
      <Subjects />
    </div>
  )
}
