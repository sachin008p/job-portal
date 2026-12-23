import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api, { errMsg } from './api.js'
import { useAuth } from './AuthContext.jsx'

function Notice({ msg, onClear }) {
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(onClear, 4000)
    return () => clearTimeout(t)
  }, [msg, onClear])
  if (!msg) return null
  return <div className="notice"><span>{msg}</span><button type="button" className="link" onClick={onClear}>✕</button></div>
}

function JobSkeleton() {
  return (
    <div className="list">
      {[1, 2, 3].map(n => (
        <div key={n} className="job skeleton-card">
          <div className="skeleton title" />
          <div className="skeleton meta-line" />
          <div className="skeleton text-line" />
        </div>
      ))}
    </div>
  )
}

const WORK_MODES = ['ONSITE', 'REMOTE', 'HYBRID']
const JOB_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP']
const fmtEnum = v => (v || '').replace('_', ' ')

const parseSkills = s => (s || '').split(',').map(x => x.trim()).filter(Boolean)

function skillMatch(jobSkills, userSkills) {
  const req = parseSkills(jobSkills).map(x => x.toLowerCase())
  const mine = new Set(parseSkills(userSkills).map(x => x.toLowerCase()))
  if (!req.length || !mine.size) return null
  const hits = req.filter(s => mine.has(s)).length
  return Math.round((hits / req.length) * 100)
}

function JobBadges({ job, user }) {
  const match = user?.role === 'CANDIDATE' ? skillMatch(job.skills, user.skills) : null
  const skills = parseSkills(job.skills)
  return (
    <div className="badges">
      {job.companyName && <span className="pill company">{job.companyName}</span>}
      {job.workMode && <span className="pill">{fmtEnum(job.workMode)}</span>}
      {job.jobType && <span className="pill">{fmtEnum(job.jobType)}</span>}
      {match !== null && <span className="pill match">{match}% skill match</span>}
      {skills.slice(0, 5).map(s => <span key={s} className="pill">{s}</span>)}
    </div>
  )
}

function JobPreviewModal({ job, onClose, isSaved, onToggleSave, user, appliedStatus, onApply }) {
  useEffect(() => {
    if (!job) return
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [job, onClose])
  if (!job) return null
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <article className="modal-card" onClick={e => e.stopPropagation()}>
        <div className="job-head">
          <h2>{job.title}</h2>
          <button type="button" className="link" onClick={onClose}>✕ Close</button>
        </div>
        <p className="meta">
          {job.location} · ₹{job.salary?.toLocaleString('en-IN')} per year · posted by {job.recruiter?.name}
          {job.createdAt && ` · ${new Date(job.createdAt).toLocaleDateString('en-IN')}`}
        </p>
        <JobBadges job={job} user={user} />
        <p className="job-desc">{job.description}</p>
        <div className="row">
          {user?.role === 'CANDIDATE' && (
            appliedStatus
              ? <span className={`tag ${appliedStatus}`}>Applied · {appliedStatus}</span>
              : <label className="btn small file">Apply with resume (PDF)
                  <input type="file" accept="application/pdf" hidden onChange={e => onApply(job.id, e.target.files[0])} /></label>
          )}
          <button type="button" className={`bookmark-btn ${isSaved(job.id) ? 'saved' : ''}`} onClick={() => onToggleSave(job.id)}>
            {isSaved(job.id) ? '★ Saved' : '☆ Save'}
          </button>
          <Link className="btn small ghost" to={`/jobs/${job.id}`} onClick={onClose}>Open full page</Link>
        </div>
      </article>
    </div>
  )
}

function ApplicationProgress({ status }) {
  const stages = ['APPLIED', 'SHORTLISTED', 'INTERVIEWING', 'HIRED']
  const idx = stages.indexOf(status)
  const pct = status === 'REJECTED' ? 100 : ((Math.max(idx, 0) + 1) / stages.length) * 100
  return (
    <div className="progress-wrap">
      <div className="progress-track">
        <div className={`progress-fill ${status}`} style={{ width: `${pct}%` }} />
      </div>
      {status !== 'REJECTED' && (
        <div className="progress-steps">
          {stages.map((s, i) => <span key={s} className={i <= idx ? 'done' : ''}>{s}</span>)}
        </div>
      )}
    </div>
  )
}

export function NotFound() {
  return (
    <section className="panel narrow">
      <h1>Page not found</h1>
      <p className="empty">The page you are looking for does not exist or has been moved.</p>
      <Link className="btn" to="/">Back to jobs</Link>
    </section>
  )
}

function useSavedJobs() {
  const [saved, setSaved] = useState(() => {
    try { return JSON.parse(localStorage.getItem('savedJobs') || '[]') } catch { return [] }
  })
  const toggle = id => setSaved(prev => {
    const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    localStorage.setItem('savedJobs', JSON.stringify(next))
    return next
  })
  return { saved, toggle, isSaved: id => saved.includes(id) }
}

export function AuthForm({ mode }) {
  const { login } = useAuth(); const nav = useNavigate()
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'CANDIDATE' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const submit = async e => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { const { data } = await api.post(`/auth/${mode}`, f); login(data); nav('/') }
    catch (x) { setErr(errMsg(x)) }
    finally { setBusy(false) }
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
      <button className="btn" disabled={busy}>{busy ? 'Please wait…' : (mode === 'login' ? 'Log in' : 'Create account')}</button>
    </form>)
}

export function Jobs() {
  const { user } = useAuth()
  const { saved, toggle, isSaved } = useSavedJobs()
  const [q, setQ] = useState({ keyword: '', location: '', minSalary: '', workMode: '', jobType: '', sort: 'newest' })
  const [page, setPage] = useState(0)
  const [data, setData] = useState({ content: [], totalPages: 0 })
  const [myApps, setMyApps] = useState({})
  const [showPost, setShowPost] = useState(false)
  const [loading, setLoading] = useState(true)
  const [onlySaved, setOnlySaved] = useState(false)
  const [previewJob, setPreviewJob] = useState(null)
  const [msg, setMsg] = useState('')

  const buildParams = (p, query) => {
    const params = { keyword: query.keyword, location: query.location, sort: query.sort, page: p }
    if (query.minSalary !== '') params.minSalary = Number(query.minSalary)
    if (query.workMode) params.workMode = query.workMode
    if (query.jobType) params.jobType = query.jobType
    return params
  }

  const load = (p = page, query = q) => {
    setLoading(true)
    api.get('/jobs', { params: buildParams(p, query) })
      .then(r => setData(r.data))
      .catch(x => setMsg(errMsg(x)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    const t = setTimeout(() => load(page, q), 250)
    return () => clearTimeout(t)
  }, [page, q.keyword, q.location, q.minSalary, q.workMode, q.jobType, q.sort])

  useEffect(() => {
    if (user?.role !== 'CANDIDATE') { setMyApps({}); return }
    api.get('/applications/my')
      .then(r => setMyApps(Object.fromEntries(r.data.map(a => [a.job.id, a.status]))))
      .catch(() => {})
  }, [user?.role])

  const apply = async (id, file) => {
    if (!file) return
    const fd = new FormData(); fd.append('resume', file)
    try {
      await api.post(`/jobs/${id}/apply`, fd)
      setMyApps(prev => ({ ...prev, [id]: 'APPLIED' }))
      setMsg('Application sent.')
    } catch (x) { setMsg(errMsg(x)) }
  }

  const clearFilters = () => { setQ({ keyword: '', location: '', minSalary: '', workMode: '', jobType: '', sort: 'newest' }); setOnlySaved(false); setPage(0) }
  const visible = onlySaved ? data.content.filter(j => isSaved(j.id)) : data.content
  const hasFilters = Boolean(q.keyword || q.location || q.minSalary || q.workMode || q.jobType || q.sort !== 'newest' || onlySaved)

  return (<>
    <form className="search search-wide" onSubmit={e => { e.preventDefault(); setPage(0); load(0, q) }}>
      <input placeholder="Title, company, or keyword" value={q.keyword} onChange={e => { setPage(0); setQ({ ...q, keyword: e.target.value }) }} />
      <input placeholder="Location" value={q.location} onChange={e => { setPage(0); setQ({ ...q, location: e.target.value }) }} />
      <input type="number" min="0" placeholder="Min salary (₹)" value={q.minSalary} onChange={e => { setPage(0); setQ({ ...q, minSalary: e.target.value }) }} />
      <select value={q.workMode} onChange={e => { setPage(0); setQ({ ...q, workMode: e.target.value }) }}>
        <option value="">All modes</option>
        {WORK_MODES.map(m => <option key={m} value={m}>{fmtEnum(m)}</option>)}
      </select>
      <select value={q.jobType} onChange={e => { setPage(0); setQ({ ...q, jobType: e.target.value }) }}>
        <option value="">All types</option>
        {JOB_TYPES.map(t => <option key={t} value={t}>{fmtEnum(t)}</option>)}
      </select>
      <select value={q.sort} onChange={e => { setPage(0); setQ({ ...q, sort: e.target.value }) }}>
        <option value="newest">Newest first</option>
        <option value="salary_desc">Highest salary</option>
        <option value="salary_asc">Lowest salary</option>
      </select>
      <button className="btn">Search</button>
    </form>
    <div className="filter-bar">
      <div className="row">
        <button type="button" className={`bookmark-btn ${onlySaved ? 'saved' : ''}`} onClick={() => setOnlySaved(s => !s)}>
          {onlySaved ? `★ Saved (${saved.length})` : `☆ Saved (${saved.length})`}
        </button>
        {hasFilters && <button type="button" className="link" onClick={clearFilters}>Clear filters</button>}
        {user?.role === 'RECRUITER' && (
          <button type="button" className="btn small" onClick={() => setShowPost(s => !s)}>
            {showPost ? 'Close form' : '+ Post a job'}
          </button>
        )}
      </div>
      {loading && <span className="meta">Updating results…</span>}
    </div>
    {user?.role === 'RECRUITER' && showPost && <PostJob onDone={() => { setShowPost(false); load(0, q) }} />}
    <Notice msg={msg} onClear={() => setMsg('')} />
    {loading && data.content.length === 0 ? <JobSkeleton /> : (
      <>
        {!loading && visible.length === 0 && <p className="empty">No jobs match your search. Try a broader keyword.</p>}
        <div className="list">
          {visible.map((j, idx) => (
            <article key={j.id} className="job" style={{ '--i': idx }}>
              <div className="job-head">
                <h2><Link className="job-link" to={`/jobs/${j.id}`}>{j.title}</Link></h2>
                <button type="button" className={`bookmark-btn ${isSaved(j.id) ? 'saved' : ''}`} onClick={() => toggle(j.id)}>
                  {isSaved(j.id) ? '★ Saved' : '☆ Save'}
                </button>
              </div>
              <p className="meta">{j.location} · ₹{j.salary?.toLocaleString('en-IN')} per year · posted by {j.recruiter?.name}</p>
              <JobBadges job={j} user={user} />
              <p>{j.description}</p>
              <div className="row">
                <button type="button" className="btn small ghost" onClick={() => setPreviewJob(j)}>Quick view</button>
                {user?.role === 'CANDIDATE' && (
                  myApps[j.id]
                    ? <span className={`tag ${myApps[j.id]}`}>Applied · {myApps[j.id]}</span>
                    : <label className="btn small">Apply with resume (PDF)
                        <input type="file" accept="application/pdf" hidden onChange={e => apply(j.id, e.target.files[0])} /></label>
                )}
              </div>
            </article>))}
        </div>
        <JobPreviewModal
          job={previewJob}
          onClose={() => setPreviewJob(null)}
          isSaved={isSaved}
          onToggleSave={toggle}
          user={user}
          appliedStatus={previewJob ? myApps[previewJob.id] : null}
          onApply={apply}
        />
      </>
    )}
    <div className="pager">
      <button className="btn ghost" disabled={page === 0} onClick={() => { setPage(page - 1); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Previous</button>
      <span>Page {page + 1} of {Math.max(data.totalPages, 1)}</span>
      <button className="btn ghost" disabled={page + 1 >= data.totalPages} onClick={() => { setPage(page + 1); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Next</button>
    </div>
  </>)
}

function PostJob({ onDone }) {
  const empty = { title: '', companyName: '', description: '', location: '', salary: '', workMode: 'ONSITE', jobType: 'FULL_TIME', skills: '' }
  const [f, setF] = useState(empty)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const submit = async e => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { await api.post('/jobs', { ...f, salary: Number(f.salary) }); setF(empty); onDone() }
    catch (x) { setErr(errMsg(x)) }
    finally { setBusy(false) }
  }
  return (
    <form className="panel" onSubmit={submit}>
      <h2>Post a job</h2>
      <div className="row">
        <input placeholder="Job title" required value={f.title} onChange={set('title')} />
        <input placeholder="Company name" value={f.companyName} onChange={set('companyName')} />
        <input placeholder="Location" required value={f.location} onChange={set('location')} />
        <input placeholder="Yearly salary (₹)" type="number" required value={f.salary} onChange={set('salary')} />
        <select value={f.workMode} onChange={set('workMode')}>{WORK_MODES.map(m => <option key={m} value={m}>{fmtEnum(m)}</option>)}</select>
        <select value={f.jobType} onChange={set('jobType')}>{JOB_TYPES.map(t => <option key={t} value={t}>{fmtEnum(t)}</option>)}</select>
      </div>
      <input style={{ marginTop: 10 }} placeholder="Required skills (comma-separated, e.g. Java, Spring Boot, React)" value={f.skills} onChange={set('skills')} />
      <textarea placeholder="What will this person do?" required value={f.description} onChange={set('description')} />
      {err && <p className="error">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Publishing…' : 'Publish job'}</button>
    </form>)
}

export function JobDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { toggle, isSaved } = useSavedJobs()
  const [job, setJob] = useState(null)
  const [appliedStatus, setAppliedStatus] = useState(null)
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

  useEffect(() => {
    if (user?.role !== 'CANDIDATE') { setAppliedStatus(null); return }
    api.get('/applications/my')
      .then(r => setAppliedStatus(r.data.find(a => String(a.job.id) === String(id))?.status || null))
      .catch(() => {})
  }, [id, user?.role])

  const apply = async file => {
    if (!file) return
    const fd = new FormData(); fd.append('resume', file)
    try { await api.post(`/jobs/${id}/apply`, fd); setAppliedStatus('APPLIED'); setMsg('Application sent.') } catch (x) { setMsg(errMsg(x)) }
  }

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setMsg('Job link copied.') }
    catch { setMsg('Copy failed. You can copy the URL from your address bar.') }
  }

  if (loading) return <JobSkeleton />
  if (err) return <><Link className="back-link" to="/">← Back to all jobs</Link><p className="error">{err}</p></>

  return (
    <>
      <Link className="back-link" to="/">← Back to all jobs</Link>
      <article className="panel">
        <div className="job-head">
          <h1>{job.title}</h1>
          <button type="button" className={`bookmark-btn ${isSaved(job.id) ? 'saved' : ''}`} onClick={() => toggle(job.id)}>
            {isSaved(job.id) ? '★ Saved' : '☆ Save'}
          </button>
        </div>
        <p className="meta">
          {job.location} · ₹{job.salary?.toLocaleString('en-IN')} per year · posted by {job.recruiter?.name}
          {job.createdAt && ` · ${new Date(job.createdAt).toLocaleDateString('en-IN')}`}
        </p>
        <JobBadges job={job} user={user} />
        <p className="job-desc">{job.description}</p>
        <Notice msg={msg} onClear={() => setMsg('')} />
        <div className="row">
          {user?.role === 'CANDIDATE' && (
            appliedStatus
              ? <span className={`tag ${appliedStatus}`}>Applied · {appliedStatus}</span>
              : <label className="btn file">Apply with resume (PDF)
                  <input type="file" accept="application/pdf" hidden onChange={e => apply(e.target.files[0])} /></label>
          )}
          {!user && <Link className="btn" to="/login">Log in to apply</Link>}
          <button type="button" className="btn ghost" onClick={copyLink}>Copy link</button>
        </div>
      </article>
    </>
  )
}

export function Profile() {
  const { updateUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [name, setName] = useState('')
  const [skills, setSkills] = useState('')
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [busyName, setBusyName] = useState(false)
  const [busyPw, setBusyPw] = useState(false)

  useEffect(() => {
    api.get('/auth/me')
      .then(r => { setProfile(r.data); setName(r.data.name || ''); setSkills(r.data.skills || '') })
      .catch(x => setErr(errMsg(x)))
  }, [])

  const saveName = async e => {
    e.preventDefault(); setErr(''); setMsg(''); setBusyName(true)
    try {
      const { data } = await api.put('/auth/me', { name, skills })
      setProfile(data)
      updateUser({ name: data.name, skills: data.skills || '' })
      setMsg('Profile updated.')
    } catch (x) { setErr(errMsg(x)) }
    finally { setBusyName(false) }
  }

  const savePw = async e => {
    e.preventDefault(); setErr(''); setMsg('')
    if (pw.newPassword !== pw.confirm) { setErr('New passwords do not match.'); return }
    setBusyPw(true)
    try {
      await api.patch('/auth/password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword })
      setPw({ currentPassword: '', newPassword: '', confirm: '' })
      setMsg('Password updated.')
    } catch (x) { setErr(errMsg(x)) }
    finally { setBusyPw(false) }
  }

  if (!profile && !err) return <p className="empty">Loading profile…</p>

  return (
    <>
      <h1>Profile & Account Settings</h1>
      <Notice msg={msg} onClear={() => setMsg('')} />
      {err && <p className="error">{err}</p>}
      {profile && (
        <>
          <section className="panel">
            <h2>Account details</h2>
            <p className="meta">{profile.email} · <span className="tag">{profile.role}</span></p>
            <form onSubmit={saveName}>
              <label>Display name<input required value={name} onChange={e => setName(e.target.value)} /></label>
              <label>Skills (comma-separated, used for job match %)<input placeholder="e.g. Java, Spring Boot, React, SQL" value={skills} onChange={e => setSkills(e.target.value)} /></label>
              <button className="btn" disabled={busyName}>{busyName ? 'Saving…' : 'Save profile'}</button>
            </form>
          </section>
          <section className="panel">
            <h2>Change password</h2>
            <form onSubmit={savePw}>
              <label>Current password<input type="password" required value={pw.currentPassword} onChange={e => setPw({ ...pw, currentPassword: e.target.value })} /></label>
              <label>New password<input type="password" required minLength={6} value={pw.newPassword} onChange={e => setPw({ ...pw, newPassword: e.target.value })} /></label>
              <label>Confirm new password<input type="password" required minLength={6} value={pw.confirm} onChange={e => setPw({ ...pw, confirm: e.target.value })} /></label>
              <button className="btn ghost" disabled={busyPw}>{busyPw ? 'Updating…' : 'Change password'}</button>
            </form>
          </section>
        </>
      )}
    </>
  )
}

export function Dashboard() {
  const { user } = useAuth()
  return user.role === 'RECRUITER' ? <RecruiterBoard /> : <CandidateBoard />
}

function CandidateBoard() {
  const [apps, setApps] = useState([])
  const [filter, setFilter] = useState('ALL')
  const [confirmWithdraw, setConfirmWithdraw] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    api.get('/applications/my').then(r => setApps(r.data)).catch(x => setErr(errMsg(x)))
  }, [])
  const withdraw = async id => {
    setErr('')
    try {
      await api.delete(`/applications/${id}`)
      setApps(prev => prev.filter(a => a.id !== id))
      setConfirmWithdraw(null)
    } catch (x) { setErr(errMsg(x)) }
  }
  const statuses = ['ALL', 'APPLIED', 'SHORTLISTED', 'INTERVIEWING', 'HIRED', 'REJECTED']
  const shown = filter === 'ALL' ? apps : apps.filter(a => a.status === filter)
  return (<><h1>My applications</h1>
    {err && <p className="error">{err}</p>}
    {apps.length > 0 && (
      <div className="filter-bar">
        <div className="row">
          {statuses.map(s => {
            const count = s === 'ALL' ? apps.length : apps.filter(a => a.status === s).length
            if (s !== 'ALL' && count === 0) return null
            return (
              <button key={s} type="button" className={`bookmark-btn ${filter === s ? 'saved' : ''}`} onClick={() => setFilter(s)}>
                {s === 'ALL' ? `All (${count})` : `${s} (${count})`}
              </button>
            )
          })}
        </div>
      </div>
    )}
    {!err && apps.length === 0 && <p className="empty">You have not applied to any job yet. Browse jobs and apply with your resume.</p>}
    {shown.map((a, idx) => <article key={a.id} className="job" style={{ '--i': idx }}>
      <div className="job-head">
        <h2><Link className="job-link" to={`/jobs/${a.job.id}`}>{a.job.title}</Link></h2>
        {confirmWithdraw === a.id
          ? <div className="row"><button className="btn small danger" onClick={() => withdraw(a.id)}>Confirm</button><button className="btn small ghost" onClick={() => setConfirmWithdraw(null)}>Cancel</button></div>
          : <button className="link" onClick={() => setConfirmWithdraw(a.id)}>Withdraw</button>}
      </div>
      <p className="meta">{a.job.location} · applied {new Date(a.appliedAt).toLocaleDateString('en-IN')}</p>
      <span className={`tag ${a.status}`}>{a.status}</span>
      <ApplicationProgress status={a.status} />
      {(a.interviewAt || a.interviewLink) && (
        <p className="meta" style={{ marginTop: 8 }}>
          Interview: {a.interviewAt || 'Scheduled'}{' '}
          {a.interviewLink && <a href={a.interviewLink} target="_blank" rel="noreferrer">Join meeting</a>}
        </p>
      )}
      {a.notes && <p className="meta" style={{ marginTop: 8 }}>Recruiter note: {a.notes}</p>}
    </article>)}</>)
}

function RecruiterBoard() {
  const [jobs, setJobs] = useState([])
  const [stats, setStats] = useState(null)
  const [apps, setApps] = useState({})
  const [notes, setNotes] = useState({})
  const [interviews, setInterviews] = useState({})
  const [open, setOpen] = useState(null)
  const [appSearch, setAppSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState({ title: '', companyName: '', location: '', salary: '', workMode: 'ONSITE', jobType: 'FULL_TIME', skills: '', description: '' })
  const [savingEdit, setSavingEdit] = useState(false)
  const [confirmDel, setConfirmDel] = useState(null)
  const [err, setErr] = useState('')

  const load = () => {
    setErr('')
    Promise.all([api.get('/jobs/my'), api.get('/applications/analytics')])
      .then(([jRes, sRes]) => { setJobs(jRes.data); setStats(sRes.data) })
      .catch(x => setErr(errMsg(x)))
  }
  useEffect(() => { load() }, [])

  const show = async id => {
    setOpen(id); setErr('')
    try {
      const r = await api.get(`/jobs/${id}/applications`)
      setApps(a => ({ ...a, [id]: r.data }))
      setNotes(n => {
        const next = { ...n }
        r.data.forEach(ap => { if (next[ap.id] === undefined) next[ap.id] = ap.notes || '' })
        return next
      })
      setInterviews(iv => {
        const next = { ...iv }
        r.data.forEach(ap => { if (next[ap.id] === undefined) next[ap.id] = { interviewAt: ap.interviewAt || '', interviewLink: ap.interviewLink || '' } })
        return next
      })
    } catch (x) { setErr(errMsg(x)) }
  }
  const updateApp = async (id, jobId, payload) => {
    setErr('')
    try {
      await api.patch(`/applications/${id}/status`, payload)
      await show(jobId)
      const sRes = await api.get('/applications/analytics')
      setStats(sRes.data)
    } catch (x) { setErr(errMsg(x)) }
  }
  const openResume = async id => {
    setErr('')
    try {
      const res = await api.get(`/applications/${id}/resume`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (x) { setErr(errMsg(x)) }
  }
  const del = async id => {
    setErr('')
    try { await api.delete(`/jobs/${id}`); setConfirmDel(null); load() } catch (x) { setErr(errMsg(x)) }
  }
  const startEdit = j => {
    setEditing(j.id)
    setEditForm({ title: j.title, companyName: j.companyName || '', location: j.location, salary: j.salary ?? '', workMode: j.workMode || 'ONSITE', jobType: j.jobType || 'FULL_TIME', skills: j.skills || '', description: j.description })
  }
  const saveEdit = async e => {
    e.preventDefault(); setErr(''); setSavingEdit(true)
    try {
      await api.put(`/jobs/${editing}`, { ...editForm, salary: Number(editForm.salary) })
      setEditing(null); load()
    } catch (x) { setErr(errMsg(x)) }
    finally { setSavingEdit(false) }
  }
  const exportCsv = (job, list) => {
    const esc = v => `"${String(v ?? '').replaceAll('"', '""')}"`
    const rows = [['Name', 'Email', 'Status', 'Applied At', 'Notes'], ...list.map(a => [a.candidate.name, a.candidate.email, a.status, a.appliedAt, a.notes || ''])]
    const blob = new Blob([rows.map(r => r.map(esc).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${job.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-applicants.csv`
    a.click()
  }

  return (<><h1>My postings</h1>
    {err && <p className="error">{err}</p>}
    {stats && (<>
      <div className="stats-grid">
        <div className="stat-card"><span className="stat-num">{stats.totalJobs}</span><span className="stat-label">Postings</span></div>
        <div className="stat-card"><span className="stat-num">{stats.totalApplications}</span><span className="stat-label">Applicants</span></div>
        <div className="stat-card"><span className="stat-num">{stats.byStatus?.SHORTLISTED ?? 0}</span><span className="stat-label">Shortlisted</span></div>
        <div className="stat-card"><span className="stat-num">{stats.byStatus?.INTERVIEWING ?? 0}</span><span className="stat-label">Interviewing</span></div>
        <div className="stat-card"><span className="stat-num">{stats.byStatus?.HIRED ?? 0}</span><span className="stat-label">Hired</span></div>
        <div className="stat-card"><span className="stat-num">{stats.byStatus?.REJECTED ?? 0}</span><span className="stat-label">Rejected</span></div>
      </div>
      {stats.totalApplications > 0 && (
        <div className="pipeline-bar" title="Applicant pipeline breakdown">
          {['APPLIED', 'SHORTLISTED', 'INTERVIEWING', 'HIRED', 'REJECTED'].map(s => {
            const pct = ((stats.byStatus?.[s] ?? 0) / stats.totalApplications) * 100
            return pct > 0 ? <div key={s} className={`pipeline-seg ${s}`} style={{ width: `${pct}%` }} title={`${s}: ${stats.byStatus[s]}`} /> : null
          })}
        </div>
      )}
    </>)}
    {!err && jobs.length === 0 && <p className="empty">You have not posted a job yet. Use the form on the Jobs page.</p>}
    {jobs.map((j, idx) => (
      <article key={j.id} className="job" style={{ '--i': idx }}>
        <h2><Link className="job-link" to={`/jobs/${j.id}`}>{j.title}</Link></h2>
        <p className="meta">{j.location} · ₹{j.salary?.toLocaleString('en-IN')} per year</p>
        <JobBadges job={j} />
        <div className="row"><button className="btn small" onClick={() => setOpen(open === j.id ? null : (show(j.id), j.id))}>{open === j.id ? 'Hide applicants' : 'View applicants'}</button>
          <button className="btn small ghost" onClick={() => editing === j.id ? setEditing(null) : startEdit(j)}>{editing === j.id ? 'Close edit' : 'Edit job'}</button>
          {confirmDel === j.id
            ? <><button className="btn small danger" onClick={() => del(j.id)}>Confirm delete</button><button className="btn small ghost" onClick={() => setConfirmDel(null)}>Cancel</button></>
            : <button className="btn small ghost" onClick={() => setConfirmDel(j.id)}>Delete job</button>}</div>
        {editing === j.id && (
          <form className="panel" style={{ marginTop: 12, marginBottom: 0 }} onSubmit={saveEdit}>
            <div className="row">
              <input placeholder="Job title" required value={editForm.title} onChange={e => setEditForm({ ...editForm, title: e.target.value })} />
              <input placeholder="Company name" value={editForm.companyName} onChange={e => setEditForm({ ...editForm, companyName: e.target.value })} />
              <input placeholder="Location" required value={editForm.location} onChange={e => setEditForm({ ...editForm, location: e.target.value })} />
              <input placeholder="Yearly salary (₹)" type="number" required value={editForm.salary} onChange={e => setEditForm({ ...editForm, salary: e.target.value })} />
              <select value={editForm.workMode} onChange={e => setEditForm({ ...editForm, workMode: e.target.value })}>{WORK_MODES.map(m => <option key={m} value={m}>{fmtEnum(m)}</option>)}</select>
              <select value={editForm.jobType} onChange={e => setEditForm({ ...editForm, jobType: e.target.value })}>{JOB_TYPES.map(t => <option key={t} value={t}>{fmtEnum(t)}</option>)}</select>
            </div>
            <input style={{ marginTop: 10 }} placeholder="Required skills (comma-separated)" value={editForm.skills} onChange={e => setEditForm({ ...editForm, skills: e.target.value })} />
            <textarea placeholder="Description" required value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
            <div className="row">
              <button className="btn small" disabled={savingEdit}>{savingEdit ? 'Saving…' : 'Save changes'}</button>
              <button type="button" className="btn small ghost" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        )}
        {open === j.id && <div className="drawer">{apps[j.id]?.length ? <>
          <div className="row">
            <input placeholder="Filter applicants by name or email…" value={appSearch} onChange={e => setAppSearch(e.target.value)} />
            <button type="button" className="btn small ghost" onClick={() => exportCsv(j, apps[j.id])}>Export CSV</button>
          </div>
          {apps[j.id].filter(a => !appSearch || `${a.candidate.name} ${a.candidate.email}`.toLowerCase().includes(appSearch.toLowerCase())).map(a => (
          <div key={a.id} className="applicant">
            <div>
              <strong>{a.candidate.name}</strong> <span className="meta">{a.candidate.email}</span>
              <span className={`tag ${a.status}`}>{a.status}</span>
              <button className="link" onClick={() => openResume(a.id)}>View resume (PDF)</button>
            </div>
            <div className="row" style={{ marginTop: 6 }}>
              <button className="link" onClick={() => updateApp(a.id, j.id, { status: 'SHORTLISTED' })}>Shortlist</button>
              <button className="link" onClick={() => updateApp(a.id, j.id, { status: 'INTERVIEWING' })}>Interview</button>
              <button className="link" onClick={() => updateApp(a.id, j.id, { status: 'HIRED' })}>Hire</button>
              <button className="link" onClick={() => updateApp(a.id, j.id, { status: 'REJECTED' })}>Reject</button>
            </div>
            <div className="notes-row">
              <input placeholder="Add recruiter notes…" value={notes[a.id] ?? ''} onChange={e => setNotes(n => ({ ...n, [a.id]: e.target.value }))} />
              <button className="btn small ghost" onClick={() => updateApp(a.id, j.id, { notes: notes[a.id] ?? '' })}>Save note</button>
            </div>
            <div className="notes-row">
              <input placeholder="Interview date/time (e.g. Dec 28, 3:00 PM)" value={interviews[a.id]?.interviewAt ?? ''} onChange={e => setInterviews(iv => ({ ...iv, [a.id]: { ...iv[a.id], interviewAt: e.target.value } }))} />
              <input placeholder="Meeting link (https://…)" value={interviews[a.id]?.interviewLink ?? ''} onChange={e => setInterviews(iv => ({ ...iv, [a.id]: { ...iv[a.id], interviewLink: e.target.value } }))} />
              <button className="btn small ghost" onClick={() => updateApp(a.id, j.id, { status: 'INTERVIEWING', ...(interviews[a.id] || {}) })}>Schedule</button>
            </div>
          </div>))}
        </>
          : <p className="empty">No applicants yet.</p>}</div>}
      </article>))}</>)
}
