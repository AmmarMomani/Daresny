import { useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { login, register } from '../api'
import { homeFor, logIn, useUser } from '../lib/session'
import { Choice, ErrorMessage, Field } from '../components/ui'

/** Handles submit, errors and the redirect that login and registration share. */
function AuthForm({ title, submitLabel, send, footer, children }) {
  const user = useUser()
  const location = useLocation()
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={location.state?.from || homeFor(user.role)} replace />

  const onSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { token } = await send(Object.fromEntries(new FormData(e.target)))
      logIn(token)
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  return (
    <div className="container auth">
      <form className="panel form" onSubmit={onSubmit}>
        <h1>{title}</h1>
        {error && <ErrorMessage error={error} />}
        {children}
        <button className="button button--large" disabled={busy}>{busy ? 'One moment…' : submitLabel}</button>
        <p>{footer(location.state)}</p>
      </form>
    </div>
  )
}

export function LoginPage() {
  return (
    <AuthForm
      title="Log in"
      submitLabel="Log in"
      send={login}
      footer={(state) => <>New here? <Link to="/register" state={state}>Create an account</Link></>}
    >
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
    </AuthForm>
  )
}

export function RegisterPage() {
  const [params] = useSearchParams()
  const [role, setRole] = useState(params.get('role') === 'teacher' ? 'teacher' : 'student')
  return (
    <AuthForm
      title="Create account"
      submitLabel="Create account"
      send={register}
      footer={(state) => <>Already registered? <Link to="/login" state={state}>Log in</Link></>}
    >
      <Choice legend="I want to" name="role" value={role} onChange={setRole} options={[['student', 'Learn'], ['teacher', 'Teach']]} />
      <Field label="Name" name="userName" autoComplete="name" minLength={2} maxLength={50} required />
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Field label="Password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} hint="At least 8 characters" required />
    </AuthForm>
  )
}
