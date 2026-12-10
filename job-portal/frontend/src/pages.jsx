import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api, { errMsg } from './api.js'
import { useAuth } from './AuthContext.jsx'

export function AuthForm({ mode }) {
  const { login } = useAuth(); const nav = useNavigate()
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'CANDIDATE' })
  const [err, setErr] = useState('')
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const submit = async e => {
    e.preventDefault(); setErr('')
    try { const { data } = await api.post(`/auth/${mode}`, f); login(data); nav('/') } catch (x) { setErr(errMsg(x)) }
  }
  return (
    <form className="panel narrow" onSubmit={submit}>
      <h1>{mode === 'login' ? 'Log in' : 'Create your account'}</h1>
      {mode === 'register' && <>
        <label>Full name<input required value={f.name} onChange={set('name')} /></label>
        <label>I am a<select value={f.role} onChange={set('role')}><option value="CANDIDATE">Candidate looking for a job</option><option value="RECRUITER">Recruiter hiring people</option></select></label>
      </>}
      <label>Email<input type="email" required value={f.email} onChange={set('email')} /></label>
      <label>Password<input type="password" required minLength={6} value={f.password} onChange={set('password')} /></label>
      {err && <p className="error">{err}</p>}
      <button className="btn">{mode === 'login' ? 'Log in' : 'Create account'}</button>
    </form>)
}

export function Jobs() {
  const { user } = useAuth()
  const [q, setQ] = useState({ keyword: '', location: '' })
  const [page, setPage] = useState(0)
  const [data, setData] = useState({ content: [], totalPages: 0 })
  const [msg, setMsg] = useState('')
  const load = (p = page) => api.get('/jobs', { params: { ...q, page: p } }).then(r => setData(r.data))
  useEffect(() => { load() }, [page])
  const apply = async (id, file) => {
    if (!file) return
    const fd = new FormData(); fd.append('resume', file)
    try { await api.post(`/jobs/${id}/apply`, fd); setMsg('Application sent.') } catch (x) { setMsg(errMsg(x)) }
  }
  return (<>
    <form className="search" onSubmit={e => { e.preventDefault(); setPage(0); load(0) }}>
      <input placeholder="Job title or keyword" value={q.keyword} onChange={e => setQ({ ...q, keyword: e.target.value })} />
      <input placeholder="Location" value={q.location} onChange={e => setQ({ ...q, location: e.target.value })} />
      <button className="btn">Search jobs</button>
    </form>
    {user?.role === 'RECRUITER' && <PostJob onDone={() => load(0)} />}
    {msg && <p className="notice">{msg}</p>}
    {data.content.length === 0 && <p className="empty">No jobs match your search. Try a broader keyword.</p>}
    <div className="list">
      {data.content.map(j => (
        <article key={j.id} className="job">
          <h2><Link className="job-link" to={`/jobs/${j.id}`}>{j.title}</Link></h2>
          <p className="meta">{j.location} · ₹{j.salary?.toLocaleString('en-IN')} per year · posted by {j.recruiter?.name}</p>
          <p>{j.description}</p>
          {user?.role === 'CANDIDATE' && (
            <label className="btn small file">Apply with resume (PDF)
              <input type="file" accept="application/pdf" hidden onChange={e => apply(j.id, e.target.files[0])} /></label>)}
        </article>))}
    </div>
    <div className="pager">
      <button className="btn ghost" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page + 1} of {Math.max(data.totalPages, 1)}</span>
      <button className="btn ghost" disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
    </div>
  </>)
}

function PostJob({ onDone }) {
  const [f, setF] = useState({ title: '', description: '', location: '', salary: '' })
  const [err, setErr] = useState('')
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const submit = async e => {
    e.preventDefault(); setErr('')
    try { await api.post('/jobs', { ...f, salary: Number(f.salary) }); setF({ title: '', description: '', location: '', salary: '' }); onDone() } catch (x) { setErr(errMsg(x)) }
  }
  return (
    <form className="panel" onSubmit={submit}>
      <h2>Post a job</h2>
      <div className="row"><input placeholder="Job title" required value={f.title} onChange={set('title')} />
        <input placeholder="Location" required value={f.location} onChange={set('location')} />
        <input placeholder="Yearly salary (₹)" type="number" required value={f.salary} onChange={set('salary')} /></div>
      <textarea placeholder="What will this person do?" required value={f.description} onChange={set('description')} />
      {err && <p className="error">{err}</p>}
      <button className="btn">Publish job</button>
    </form>)
}

export function JobDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    setLoading(true); setErr('')
    api.get(`/jobs/${id}`)
      .then(r => setJob(r.data))
      .catch(x => setErr(x.response?.status === 404 ? 'Job not found.' : errMsg(x)))
      .finally(() => setLoading(false))
  }, [id])

  const apply = async file => {
    if (!file) return
    const fd = new FormData(); fd.append('resume', file)
    try { await api.post(`/jobs/${id}/apply`, fd); setMsg('Application sent.') } catch (x) { setMsg(errMsg(x)) }
  }

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setMsg('Job link copied.') }
    catch { setMsg('Copy failed. You can copy the URL from your address bar.') }
  }

  if (loading) return <p className="empty">Loading job details…</p>
  if (err) return <><Link className="back-link" to="/">← Back to all jobs</Link><p className="error">{err}</p></>

  return (
    <>
      <Link className="back-link" to="/">← Back to all jobs</Link>
      <article className="panel">
        <h1>{job.title}</h1>
        <p className="meta">
          {job.location} · ₹{job.salary?.toLocaleString('en-IN')} per year · posted by {job.recruiter?.name}
          {job.createdAt && ` · ${new Date(job.createdAt).toLocaleDateString('en-IN')}`}
        </p>
        <p className="job-desc">{job.description}</p>
        {msg && <p className="notice">{msg}</p>}
        <div className="row">
          {user?.role === 'CANDIDATE' && (
            <label className="btn file">Apply with resume (PDF)
              <input type="file" accept="application/pdf" hidden onChange={e => apply(e.target.files[0])} /></label>)}
          {!user && <Link className="btn" to="/login">Log in to apply</Link>}
          <button type="button" className="btn ghost" onClick={copyLink}>Copy link</button>
        </div>
      </article>
    </>
  )
}

export function Dashboard() {
  const { user } = useAuth()
  return user.role === 'RECRUITER' ? <RecruiterBoard /> : <CandidateBoard />
}

function CandidateBoard() {
  const [apps, setApps] = useState([])
  useEffect(() => { api.get('/applications/my').then(r => setApps(r.data)) }, [])
  return (<><h1>My applications</h1>
    {apps.length === 0 && <p className="empty">You have not applied to any job yet. Browse jobs and apply with your resume.</p>}
    {apps.map(a => <article key={a.id} className="job"><h2>{a.job.title}</h2>
      <p className="meta">{a.job.location} · applied {new Date(a.appliedAt).toLocaleDateString('en-IN')}</p>
      <span className={`tag ${a.status}`}>{a.status}</span></article>)}</>)
}

function RecruiterBoard() {
  const [jobs, setJobs] = useState([]); const [apps, setApps] = useState({}); const [open, setOpen] = useState(null)
  const load = () => api.get('/jobs', { params: { size: 100 } }).then(r => setJobs(r.data.content))
  useEffect(() => { load() }, [])
  const mine = JSON.parse(localStorage.getItem('user')).name
  const show = async id => { setOpen(id); const r = await api.get(`/jobs/${id}/applications`); setApps(a => ({ ...a, [id]: r.data })) }
  const setStatus = async (id, jobId, status) => { await api.patch(`/applications/${id}/status`, { status }); show(jobId) }
  const del = async id => { await api.delete(`/jobs/${id}`); load() }
  const myJobs = jobs.filter(j => j.recruiter?.name === mine)
  return (<><h1>My postings</h1>
    {myJobs.length === 0 && <p className="empty">You have not posted a job yet. Use the form on the Jobs page.</p>}
    {myJobs.map(j => (
      <article key={j.id} className="job"><h2>{j.title}</h2><p className="meta">{j.location}</p>
        <div className="row"><button className="btn small" onClick={() => show(j.id)}>View applicants</button>
          <button className="btn small ghost" onClick={() => del(j.id)}>Delete job</button></div>
        {open === j.id && (apps[j.id]?.length ? apps[j.id].map(a => (
          <div key={a.id} className="applicant"><strong>{a.candidate.name}</strong> <span className="meta">{a.candidate.email}</span>
            <span className={`tag ${a.status}`}>{a.status}</span>
            <button className="link" onClick={() => setStatus(a.id, j.id, 'SHORTLISTED')}>Shortlist</button>
            <button className="link" onClick={() => setStatus(a.id, j.id, 'REJECTED')}>Reject</button></div>))
          : <p className="empty">No applicants yet.</p>)}
      </article>))}</>)
}
