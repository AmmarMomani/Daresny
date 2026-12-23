import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { logOut, useUser } from '../lib/session'
import logo from '../assets/logo-mark.png'

const LINKS = {
  guest: [['/availableLectures', 'Find a teacher']],
  student: [
    ['/availableLectures', 'Find a teacher'],
    ['/student/reservations', 'My lessons'],
    ['/student/profile', 'Profile'],
  ],
  teacher: [
    ['/teacher', 'Dashboard'],
    ['/teacher/reservations', 'My lessons'],
    ['/teacher/NewLecture', 'New lesson'],
    ['/teacher/profile', 'Profile'],
  ],
  admin: [
    ['/admin', 'Overview'],
    ['/admin/users-list', 'Users'],
  ],
}

function Header() {
  const user = useUser()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])

  return (
    <header className="site-header">
      <div className="container site-header__row">
        <Link to="/" className="brand">
          <img src={logo} alt="" width="44" height="36" />
          Daresny
        </Link>
        <button className="button button--quiet menu-button" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Menu'}
        </button>
        <nav id="site-nav" className={`site-nav ${open ? 'is-open' : ''}`} aria-label="Main">
          {LINKS[user?.role || 'guest'].map(([to, label]) => (
            <NavLink key={to} to={to} end>{label}</NavLink>
          ))}
          <span className="site-nav__account">
            {user ? (
              <button className="button button--quiet" onClick={() => { navigate('/'); logOut() }}>Log out</button>
            ) : (
              <>
                <Link className="button button--quiet" to="/login">Log in</Link>
                <Link className="button" to="/register">Create account</Link>
              </>
            )}
          </span>
        </nav>
      </div>
    </header>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main"><Outlet /></main>
      <footer className="site-footer">
        <div className="container site-footer__row">
          <p><strong lang="ar" dir="rtl">درّسني</strong> Daresny is Arabic for “teach me”.</p>
          <p>Open source under the MIT license.</p>
        </div>
      </footer>
    </>
  )
}
