import { useEffect, useId, useState } from 'react'
import { getSuggestions } from '../api'

/** Search field with suggestions. Works with the keyboard: arrows, Enter and Escape. */
export default function SearchBox({ value, onSearch }) {
  const id = useId()
  const [text, setText] = useState(value)
  const [suggestions, setSuggestions] = useState([])
  const [active, setActive] = useState(-1)
  const [focused, setFocused] = useState(false)

  useEffect(() => setText(value), [value])

  useEffect(() => {
    setActive(-1)
    if (!text.trim() || text === value) return setSuggestions([])
    const controller = new AbortController()
    const timer = setTimeout(() => {
      getSuggestions(text, controller.signal).then(setSuggestions).catch(() => {})
    }, 250)
    return () => { clearTimeout(timer); controller.abort() }
  }, [text, value])

  const choose = (term) => {
    setText(term)
    setSuggestions([])
    onSearch(term.trim())
  }
  const onKeyDown = (e) => {
    if (e.key === 'Escape') setSuggestions([])
    if (!suggestions.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return
    e.preventDefault()
    const step = e.key === 'ArrowDown' ? 1 : -1
    setActive((active + step + suggestions.length) % suggestions.length)
  }
  const open = focused && suggestions.length > 0

  return (
    <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); choose(suggestions[active] || text) }}>
      <input
        type="search"
        aria-label="Search by subject, course or teacher"
        placeholder="Search by subject, course or teacher"
        value={text}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off"
        onChange={(e) => { setText(e.target.value); if (!e.target.value) onSearch('') }}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      <button className="button">Search</button>
      <ul id={`${id}-list`} role="listbox" aria-label="Suggestions" hidden={!open}>
        {suggestions.map((term, i) => (
          <li
            key={term}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseDown={(e) => { e.preventDefault(); choose(term) }}
          >
            {term}
          </li>
        ))}
      </ul>
    </form>
  )
}
