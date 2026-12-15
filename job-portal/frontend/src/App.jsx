import { Routes, Route, Link, Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'
import { Jobs, JobDetail, AuthForm, Dashboard, Profile } from './pages.jsx'
export default function App() {
  const { user, logout } = useAuth()
  return (<>
    <header className="top">
      <Link to="/" className="brand">Smart Job Portal</Link>
      <nav>
        <Link to="/">Jobs</Link>
        {user && <Link to="/dashboard">{user.role === 'RECRUITER' ? 'My postings' : 'My applications'}</Link>}
        {user && <Link to="/profile">Profile</Link>}
        {user ? <button className="link" onClick={logout}>Log out ({user.name})</button>
              : <><Link to="/login">Log in</Link><Link to="/register" className="btn small">Create account</Link></>}
      </nav>
    </header>
    <main>
      <Routes>
        <Route path="/" element={<Jobs />} />
        <Route path="/jobs/:id" element={<JobDetail />} />
        <Route path="/login" element={<AuthForm mode="login" />} />
        <Route path="/register" element={<AuthForm mode="register" />} />
        <Route path="/dashboard" element={user ? <Dashboard /> : <Navigate to="/login" />} />
        <Route path="/profile" element={user ? <Profile /> : <Navigate to="/login" />} />
      </Routes>
    </main>
  </>)
}
