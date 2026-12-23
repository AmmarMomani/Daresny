import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useUser } from './lib/session'
import Layout from './components/Layout'
import { ToastProvider } from './components/Toast'
import { Loading } from './components/ui'
import HomePage from './pages/HomePage'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import BrowsePage from './pages/BrowsePage'
import TeacherPage from './pages/TeacherPage'
import LessonPage from './pages/LessonPage'
import MyLessonsPage from './pages/MyLessonsPage'
import TeacherDashboardPage from './pages/TeacherDashboardPage'
import NewLessonPage from './pages/NewLessonPage'
import RequestPage from './pages/RequestPage'
import ProfilePage from './pages/ProfilePage'
import RatePage from './pages/RatePage'
import MessagePage from './pages/MessagePage'

// Large libraries load only when they are needed.
const MeetingPage = lazy(() => import('./pages/MeetingPage'))
const AdminOverviewPage = lazy(() => import('./pages/admin/OverviewPage'))
const AdminUsersPage = lazy(() => import('./pages/admin/UsersPage'))

function Only({ role, children }) {
  const user = useUser()
  const location = useLocation()
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  if (![role].flat().includes(user.role)) return <Navigate to="/unauthorized" replace />
  return children
}

const student = (page) => <Only role="student">{page}</Only>
const teacher = (page) => <Only role="teacher">{page}</Only>
const admin = (page) => <Only role="admin">{page}</Only>

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/meeting/:reservationId/:period?" element={<Only role={['student', 'teacher']}><MeetingPage /></Only>} />

            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/availableLectures" element={<BrowsePage />} />
              <Route path="/teacherLectures/:teacherId" element={<TeacherPage />} />
              <Route path="/student/LectureDetails/:id" element={<LessonPage />} />

              <Route path="/student/reservations" element={student(<MyLessonsPage role="student" />)} />
              <Route path="/student/profile" element={student(<ProfilePage role="student" />)} />
              <Route path="/student/meetingRate/:reservationId" element={student(<RatePage />)} />

              <Route path="/teacher" element={teacher(<TeacherDashboardPage />)} />
              <Route path="/teacher/NewLecture" element={teacher(<NewLessonPage />)} />
              <Route path="/teacher/reservations" element={teacher(<MyLessonsPage role="teacher" />)} />
              <Route path="/teacher/reservationDetailes/:reservationId" element={teacher(<RequestPage />)} />
              <Route path="/teacher/profile" element={teacher(<ProfilePage role="teacher" />)} />

              <Route path="/admin" element={admin(<AdminOverviewPage />)} />
              <Route path="/admin/users-list" element={admin(<AdminUsersPage />)} />

              <Route path="/unauthorized" element={<MessagePage title="This page is for a different account type" text="Log out and use another account, or go back to your own pages." />} />
              <Route path="*" element={<MessagePage title="This page does not exist" text="The link may be old or mistyped." />} />
            </Route>
          </Routes>
        </Suspense>
      </ToastProvider>
    </BrowserRouter>
  )
}
