import { Link } from 'react-router-dom'
import { homeFor, useUser } from '../lib/session'

export default function MessagePage({ title, text }) {
  const user = useUser()
  return (
    <div className="container container--narrow page">
      <h1>{title}</h1>
      <p>{text}</p>
      <Link className="button" to={homeFor(user?.role)}>{user ? 'Go to my page' : 'Go to the home page'}</Link>
    </div>
  )
}
