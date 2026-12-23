import { useState } from 'react'
import { addBalance, getProfile, updateAccount, withdraw } from '../api'
import { formatDate, formatPrice } from '../lib/format'
import { logIn } from '../lib/session'
import { useLoad } from '../lib/useLoad'
import LessonRow from '../components/LessonRow'
import { useToast } from '../components/Toast'
import { Avatar, Empty, ErrorMessage, Field, Loading, Modal, Rating } from '../components/ui'

const WALLET = {
  student: { title: 'Add balance', button: 'Add balance', send: addBalance, done: 'added to your balance', note: 'This is a demo wallet. No payment provider is connected and no real money is charged.' },
  teacher: { title: 'Withdraw balance', button: 'Withdraw', send: withdraw, done: 'withdrawn', note: 'This is a demo wallet. No real money is sent.' },
}

/** Runs a form action and keeps track of its error and busy state. */
function useSubmit(action) {
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const onSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await action(Object.fromEntries(new FormData(e.target)))
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }
  return { error, busy, onSubmit }
}

function WalletDialog({ role, balance, onClose, onDone }) {
  const wallet = WALLET[role]
  const [amount, setAmount] = useState('')
  const { error, busy, onSubmit } = useSubmit(async () => {
    await wallet.send(Number(amount))
    onDone(`${formatPrice(amount)} ${wallet.done}.`)
  })
  const quick = role === 'student' ? [10, 25, 50, 100] : [0.25, 0.5, 1].map((part) => Math.floor(balance * part * 100) / 100).filter(Boolean)
  return (
    <Modal title={wallet.title} onClose={onClose}>
      <form className="form" onSubmit={onSubmit}>
        <p className="notice">{wallet.note}</p>
        <Field
          label="Amount" type="number" min="0.5" step="any" max={role === 'student' ? 10000 : balance} suffix="JOD"
          value={amount} onChange={(e) => setAmount(e.target.value)} required
        />
        <div className="actions">
          {quick.map((n) => <button key={n} type="button" className="button button--quiet" onClick={() => setAmount(String(n))}>{n}</button>)}
        </div>
        {error && <ErrorMessage error={error} />}
        <button className="button button--large" disabled={busy}>{wallet.button}</button>
      </form>
    </Modal>
  )
}

function AccountDialog({ user, onClose, onDone }) {
  const [password, setPassword] = useState('')
  const { error, busy, onSubmit } = useSubmit(async (form) => {
    const { token } = await updateAccount(form)
    logIn(token)
    onDone('Account updated.')
  })
  return (
    <Modal title="Edit account" onClose={onClose}>
      <form className="form" onSubmit={onSubmit}>
        <Field label="Name" name="name" defaultValue={user.userName} autoComplete="name" minLength={2} maxLength={50} required />
        <Field label="Email" name="email" type="email" defaultValue={user.email} autoComplete="email" required />
        <Field
          label="New password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72}
          hint="Leave empty to keep your password" value={password} onChange={(e) => setPassword(e.target.value)}
        />
        {password && <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" required />}
        {error && <ErrorMessage error={error} />}
        <button className="button button--large" disabled={busy}>Save changes</button>
      </form>
    </Modal>
  )
}

export default function ProfilePage({ role }) {
  const toast = useToast()
  const [dialog, setDialog] = useState(null)
  const { data: user, error, reload } = useLoad((signal) => getProfile(role, signal), role)

  if (error) return <div className="container page"><ErrorMessage error={error} onRetry={reload} /></div>
  if (!user) return <Loading />

  const isTeacher = role === 'teacher'
  const recent = (isTeacher ? user.lastThreeLecturesForTeacher : user.lastThreeLecturesForStudent)
    .filter((item) => item.lectureId)
    .reverse()
  const close = () => setDialog(null)
  const done = (message) => { close(); toast(message); reload() }

  return (
    <div className="container page">
      <div className="person">
        <Avatar name={user.userName} large />
        <div>
          <h1>{user.userName}</h1>
          <p>{user.email}</p>
          <p className="muted">Member since {formatDate(user.createdAt)}</p>
        </div>
        <button className="button button--quiet" onClick={() => setDialog('account')}>Edit account</button>
      </div>

      <div className="wallet">
        <div>
          <h2>Balance</h2>
          <p className="wallet__amount">{formatPrice(user.balance)}</p>
        </div>
        <button className="button" onClick={() => setDialog('wallet')} disabled={isTeacher && user.balance <= 0}>{WALLET[role].button}</button>
      </div>
      <dl className="details">
        <div><dt>{isTeacher ? 'Lessons given' : 'Lessons taken'}</dt><dd>{isTeacher ? user.lecturesGiven : user.lecturesTaken}</dd></div>
        {isTeacher && <div><dt>Rating</dt><dd><Rating value={user.avarigeRatingIfTeacher} count={user.ratingTimesIfTeacher} /></dd></div>}
      </dl>

      <h2>Recent lessons</h2>
      {recent.length === 0 && <Empty title="No lessons yet"><p>Your last three completed lessons appear here.</p></Empty>}
      <ul className="lesson-list">
        {recent.map((item) => <LessonRow key={item._id || item.lectureId._id} lesson={item.lectureId} />)}
      </ul>

      {dialog === 'account' && <AccountDialog user={user} onClose={close} onDone={done} />}
      {dialog === 'wallet' && <WalletDialog role={role} balance={user.balance} onClose={close} onDone={done} />}
    </div>
  )
}
