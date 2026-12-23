import { useEffect, useState } from 'react'
import { Routes, Route, Link, NavLink, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'
import { Jobs, JobDetail, AuthForm, Dashboard, Profile, NotFound } from './pages.jsx'

function ThemeToggle() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem('theme')
    if (saved) return saved === 'dark'
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches
  })
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])
  return (
    <button type="button" className="bookmark-btn" onClick={() => setDark(d => !d)} title="Toggle color theme">
      {dark ? '☀ Light' : '☾ Dark'}
    </button>
  )
}

function ScrollTopButton() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 260)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  if (!show) return null
  return (
    <button type="button" className="btn small scroll-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
      ↑ Top
    </button>
  )
}

export default function App() {
  const { user, logout } = useAuth()
  const location = useLocation()
  return (<>
    <header className="top">
      <Link to="/" className="brand">Smart Job Portal</Link>
      <nav>
        <NavLink to="/" end>Jobs</NavLink>
        {user && <NavLink to="/dashboard">{user.role === 'RECRUITER' ? 'My postings' : 'My applications'}</NavLink>}
        {user && <NavLink to="/profile">Profile</NavLink>}
        <ThemeToggle />
        {user ? <button className="link" onClick={logout}>Log out ({user.name})</button>
              : <><NavLink to="/login">Log in</NavLink><Link to="/register" className="btn small">Create account</Link></>}
      </nav>
    </header>
    <main>
      <div key={location.pathname} className="page-enter">
        <Routes>
          <Route path="/" element={<Jobs />} />
          <Route path="/jobs/:id" element={<JobDetail />} />
          <Route path="/login" element={<AuthForm mode="login" />} />
          <Route path="/register" element={<AuthForm mode="register" />} />
          <Route path="/dashboard" element={user ? <Dashboard /> : <Navigate to="/login" />} />
          <Route path="/profile" element={user ? <Profile /> : <Navigate to="/login" />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </main>
    <footer className="site-footer">Smart Job Portal · Built with Spring Boot & React</footer>
    <ScrollTopButton />
  </>)
}
