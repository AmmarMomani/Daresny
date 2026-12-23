import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { rateLesson } from '../api'
import { useToast } from '../components/Toast'
import { ErrorMessage, Field, PageHead, StarInput } from '../components/ui'

export default function RatePage() {
  const { reservationId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [rating, setRating] = useState(0)
  const [review, setReview] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await rateLesson({ reservationId, rating, review })
      toast('Thank you. Your rating was saved.')
      navigate('/student/profile')
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  return (
    <div className="container container--narrow page">
      <PageHead title="How was your lesson?">Your rating is shown on the teacher’s page without your name.</PageHead>
      <form className="form" onSubmit={onSubmit}>
        <StarInput value={rating} onChange={setRating} />
        <Field label="Review (optional)" as="textarea" rows={4} maxLength={1000} value={review} onChange={(e) => setReview(e.target.value)} />
        {error && <ErrorMessage error={error} />}
        <div className="actions">
          <button className="button button--large" disabled={!rating || busy}>Send rating</button>
          <Link className="button button--large button--quiet" to="/student/reservations">Skip</Link>
        </div>
      </form>
    </div>
  )
}
