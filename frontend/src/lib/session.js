import { useMemo, useSyncExternalStore } from 'react'
import { jwtDecode } from 'jwt-decode'

const KEY = 'token'
const listeners = new Set()
const notify = () => listeners.forEach((listener) => listener())

const subscribe = (listener) => {
  listeners.add(listener)
  window.addEventListener('storage', listener) // keeps other tabs in sync
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export const getToken = () => localStorage.getItem(KEY)
export const logIn = (token) => { localStorage.setItem(KEY, token); notify() }
export const logOut = () => { localStorage.removeItem(KEY); notify() }

export const readUser = (token) => {
  if (!token) return null
  try {
    const user = jwtDecode(token)
    return user.exp * 1000 > Date.now() ? user : null
  } catch {
    return null
  }
}

/** The logged-in user ({ id, name, email, role }) or null. */
export function useUser() {
  const token = useSyncExternalStore(subscribe, getToken)
  return useMemo(() => readUser(token), [token])
}

export const homeFor = (role) =>
  ({ teacher: '/teacher', admin: '/admin', student: '/availableLectures' })[role] || '/'
