import { useEffect, useId, useRef } from 'react'
import { FaStar } from 'react-icons/fa'

export const Loading = ({ label = 'Loading' }) => (
  <div className="loading" role="status"><span className="loading__bar" />{label}…</div>
)

export const ErrorMessage = ({ error, onRetry }) => (
  <div className="notice notice--error" role="alert">
    <p>{error.message}</p>
    {onRetry && <button className="button button--quiet" onClick={onRetry}>Try again</button>}
  </div>
)

export const Empty = ({ title, children }) => (
  <div className="empty"><h3>{title}</h3>{children}</div>
)

export const PageHead = ({ title, children, action }) => (
  <div className="page-head">
    <div><h1>{title}</h1>{children && <p>{children}</p>}</div>
    {action}
  </div>
)

/** A labelled form control. `as` can be input, select or textarea. */
export function Field({ label, hint, as: Control = 'input', suffix, ...props }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field__control">
        <Control id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
        {suffix && <span className="field__suffix">{suffix}</span>}
      </div>
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  )
}

/** A group of radio buttons that looks like one segmented control. */
export function Choice({ legend, name, options, value, onChange }) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div className="choice__options">
        {options.map(([option, label]) => (
          <label key={option}>
            <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} required />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Modal({ title, onClose, children }) {
  const ref = useRef(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <div className="modal__body">
        <div className="modal__head">
          <h2 id={titleId}>{title}</h2>
          <button className="button button--quiet" onClick={onClose}>Close</button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export const Rating = ({ value, count }) =>
  value ? (
    <span className="rating"><FaStar aria-hidden="true" />{value.toFixed(1)}{count ? <span className="muted"> ({count})</span> : null}<span className="sr-only"> out of 5 stars</span></span>
  ) : (
    <span className="muted">No ratings yet</span>
  )

export function StarInput({ value, onChange }) {
  return (
    <fieldset className="stars">
      <legend className="sr-only">Rating</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className={n <= value ? 'is-on' : ''}>
          <input type="radio" name="stars" value={n} checked={value === n} onChange={() => onChange(n)} />
          <FaStar aria-hidden="true" /><span className="sr-only">{n} of 5</span>
        </label>
      ))}
    </fieldset>
  )
}

export const Avatar = ({ name = '?', large }) => (
  <span className={`avatar ${large ? 'avatar--large' : ''}`} aria-hidden="true">{name.trim().charAt(0).toUpperCase()}</span>
)

export function Pagination({ page, pageCount, onChange }) {
  if (!pageCount || pageCount < 2) return null
  return (
    <nav className="pagination" aria-label="Pages">
      <button className="button button--quiet" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pageCount}</span>
      <button className="button button--quiet" disabled={page >= pageCount} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  )
}

const STATUS = {
  pending: ['Waiting for answer', 'yellow'],
  confirmed: ['Confirmed', 'blue'],
  'in-progress': ['In progress', 'mint'],
  completed: ['Completed', 'mint'],
  rejected: ['Declined', 'coral'],
  canceled: ['Canceled', 'coral'],
  'not given': ['Did not take place', 'coral'],
}
export const Status = ({ value }) => {
  const [label, tint] = STATUS[value] || [value, 'blue']
  return <span className={`tag tint-${tint}`}>{label}</span>
}
export const SubjectTag = ({ name, tint }) => <span className={`tag ${tint}`}>{name}</span>
