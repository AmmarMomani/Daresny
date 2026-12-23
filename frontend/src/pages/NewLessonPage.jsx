import { useState } from 'react'
import { createLesson, getCategories } from '../api'
import { useLoad } from '../lib/useLoad'
import { useToast } from '../components/Toast'
import { Choice, ErrorMessage, Field, PageHead } from '../components/ui'

const localNow = () => {
  const now = new Date()
  return new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export default function NewLessonPage() {
  const toast = useToast()
  const { data: categories, error: loadError, reload } = useLoad(getCategories)
  const [courseType, setCourseType] = useState('university')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    const form = e.target
    const data = Object.fromEntries(new FormData(form))
    setBusy(true)
    setError(null)
    try {
      await createLesson({
        ...data,
        price: Number(data.price),
        period: Number(data.period),
        appointment: new Date(data.appointment).toISOString(), // local time to UTC
      })
      form.reset()
      toast('Lesson added. Students can book it now.')
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container container--narrow page">
      <PageHead title="New lesson">Students see it right away and can request it until it starts.</PageHead>
      {loadError && <ErrorMessage error={loadError} onRetry={reload} />}
      <form className="form" onSubmit={onSubmit}>
        <Field label="Title" name="title" maxLength={100} hint="Say what the student will learn, such as “Limits and continuity”" required />
        <div className="form__row">
          <Field label="Course" name="course" maxLength={100} required />
          <Field label="Subject" name="category" as="select" defaultValue="" required>
            <option value="" disabled>Choose a subject</option>
            {(categories || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Field>
        </div>
        <Choice legend="Level" name="courseType" value={courseType} onChange={setCourseType} options={[['university', 'University'], ['school', 'School']]} />
        <Field label="Description" name="description" as="textarea" rows={4} maxLength={2000} required />
        <Field label="Date and time" name="appointment" type="datetime-local" min={localNow()} hint="In your local time" required />
        <div className="form__row">
          <Field label="Length" name="period" type="number" min={15} max={480} defaultValue={60} suffix="minutes" required />
          <Field label="Price" name="price" type="number" min={0} step="0.5" suffix="JOD" required />
        </div>
        {error && <ErrorMessage error={error} />}
        <button className="button button--large" disabled={busy}>{busy ? 'Adding…' : 'Add lesson'}</button>
      </form>
    </div>
  )
}
