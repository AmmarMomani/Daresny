import axios from 'axios'
import { getToken, logOut } from '../lib/session'

const client = axios.create({ baseURL: `${import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8000'}/api` })

client.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (axios.isCancel(error)) throw error
    if (error.response?.status === 401 && getToken()) logOut()
    throw new Error(error.response?.data?.message || 'The server cannot be reached. Check your connection and try again.')
  },
)

const get = (url, params, signal) => client.get(url, { params, signal })
const post = (url, data) => client.post(url, data)

// Account
export const register = (data) => post('/user/register', data)
export const login = (data) => post('/user/login', data)
export const updateAccount = (data) => client.put('/user/editAccountInfo', data)

// Browsing (public)
export const getCategories = (signal) => get('/category/getAllCourseCategories', {}, signal).then((r) => r.data)
export const getTeachers = (params, signal) => get('/student/getTeachers', params, signal)
export const getLessons = (params, signal) => get('/lecture/getAllLecturesWithFilter', params, signal)
export const getSuggestions = (search, signal) => get('/lecture/searchLectures', { search }, signal).then((r) => r.data)
export const getLesson = (id, signal) => get(`/lecture/getLectureById/${id}`, {}, signal).then((r) => r.data)
export const getTeacherLessons = (id, signal) => get(`/student/getTeacherLectures/${id}`, {}, signal)
export const getRatings = (teacherId, signal) => get(`/rating/getRating/${teacherId}`, {}, signal)

// Student
export const bookLesson = (lectureId) => post('/reservation/addNewReservation', { lectureId })
export const addBalance = (amount) => post('/student/addBalance', { amount })
export const rateLesson = (data) => post('/rating/addRating', data)

// Teacher
export const createLesson = (data) => post('/lecture/createLecture', data)
export const getRequests = (signal) => get('/reservation/getPendingReservationsForTeacher', {}, signal).then((r) => r.reservations)
export const getRequest = (id, signal) => get(`/reservation/getSpecificReservation/${id}`, {}, signal)
export const answerRequest = (reservationId, status) => post('/reservation/confirmationReservation', { reservationId, status })
export const withdraw = (amount) => post('/teacher/withdrawBalance', { amount })
export const getEarnings = async (signal) => {
  const [balance, lastMonth, total, lessons] = await Promise.all([
    get('/user/userBalance', {}, signal),
    get('/teacher/totalRevenuesLastMonth', {}, signal),
    get('/teacher/totalRevenues', {}, signal),
    get('/teacher/totalDoneLectures', {}, signal),
  ])
  return {
    balance: balance.balance,
    lastMonth: lastMonth.totalRevenue,
    total: total.totalRevenue,
    lessons: lessons.totalLectures,
  }
}

// Student and teacher
export const getProfile = (role, signal) => get(`/${role}/profileData`, {}, signal).then((r) => r.user)
export const getReservations = (role, params, signal) =>
  get(`/reservation/getConfirmedReservationsFor${role === 'teacher' ? 'Teacher' : 'Student'}`, params, signal)
export const cancelReservation = (reservationId) => post('/reservation/cancelReservation', { reservationId })
export const getRoomAccess = (reservationId) => post('/zego/getToken', { reservationId })
export const joinedRoom = (reservationId) => post('/meeting/trackUserJoining', { reservationId })
export const leftRoom = (reservationId) => post('/meeting/trackUserLeaving', { reservationId })

// Admin
export const getUsers = (params, signal) => get('/admin/all-users', params, signal)
export const setUserBlocked = (userId, blocked) => post(`/admin/${blocked ? 'block' : 'unblock'}-user`, { userId })
export const getUserHistory = (userId, signal) => get(`/admin/user-lectures-history/${userId}`, {}, signal).then((r) => r.data)
export const createCategory = (data) => post('/category/createCourseCategory', data)
export const getStatistics = async (signal) => {
  const names = ['totalUsersCount', 'availableLecturesCount', 'inProgressReservationsCount', 'availableLectureCountsByDate', 'completedReservationsByDate']
  const [users, available, inProgress, availableByDate, completedByDate] = await Promise.all(
    names.map((name) => get(`/statistics/${name}`, {}, signal).then((r) => r.data)),
  )
  return { ...users, ...available, ...inProgress, availableByDate, completedByDate }
}
