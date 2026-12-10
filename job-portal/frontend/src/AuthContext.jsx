import { createContext, useContext, useState } from 'react'
const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { const u = localStorage.getItem('user'); return u ? JSON.parse(u) : null })
  const login = d => { localStorage.setItem('token', d.token); localStorage.setItem('user', JSON.stringify({ name: d.name, role: d.role })); setUser({ name: d.name, role: d.role }) }
  const logout = () => { localStorage.clear(); setUser(null) }
  return <Ctx.Provider value={{ user, login, logout }}>{children}</Ctx.Provider>
}
