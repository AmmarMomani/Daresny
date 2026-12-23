# API reference

All paths start with `/api`. Requests and responses use JSON. Where a role is listed, send the token from the login response:

```
Authorization: Bearer <token>
```

Errors use a 4xx or 5xx status and a `message` that can be shown to the user.

Lists marked *paged* accept `page` and `limit` (50 at most).

## Accounts

| Method and path | Who | Body or query |
| --- | --- | --- |
| `POST /user/register` | Anyone | `userName`, `email`, `password`, `role` (`student` or `teacher`) |
| `POST /user/login` | Anyone | `email`, `password` |
| `PUT /user/editAccountInfo` | Logged in | `name`, `email`, `password`, `currentPassword` (needed to change the password) |
| `GET /user/userBalance` | Logged in | |

Register and login share a limit of 20 attempts per 15 minutes for each address.

## Lessons and teachers

| Method and path | Who | Body or query |
| --- | --- | --- |
| `GET /lecture/getAllLecturesWithFilter` | Anyone, paged | `category` (name), `courseType` (`university` or `school`), `rating` (minimum), `search` |
| `GET /lecture/searchLectures` | Anyone | `search` |
| `GET /lecture/getLectureById/:id` | Anyone | |
| `POST /lecture/createLecture` | Teacher | `title`, `course`, `description`, `category` (id), `courseType`, `appointment` (ISO date), `period` (15 to 480 minutes), `price` |
| `GET /student/getTeachers` | Anyone, paged | Same filters as lessons |
| `GET /student/getTeacherLectures/:teacherId` | Anyone | |
| `GET /category/getAllCourseCategories` | Anyone | |
| `POST /category/createCourseCategory` | Admin | `name`, `description` |
| `GET /rating/getRating/:teacherId` | Anyone | |
| `POST /rating/addRating` | Student | `reservationId`, `rating` (1 to 5), `review` (optional) |

## Reservations

| Method and path | Who | Body or query |
| --- | --- | --- |
| `POST /reservation/addNewReservation` | Student | `lectureId` |
| `GET /reservation/getConfirmedReservationsForStudent` | Student | |
| `GET /reservation/getPendingReservationsForTeacher` | Teacher | |
| `GET /reservation/getConfirmedReservationsForTeacher` | Teacher | |
| `GET /reservation/getSpecificReservation/:id` | Teacher | |
| `POST /reservation/confirmationReservation` | Teacher | `reservationId`, `status` (`confirmed` or `rejected`) |
| `POST /reservation/cancelReservation` | Student or teacher | `reservationId` |

## Video room

For a student or teacher who is part of the lesson. The body is `reservationId`.

| Method and path | Purpose |
| --- | --- |
| `POST /zego/getToken` | Room token |
| `POST /meeting/trackUserJoining` | Records that the user joined |
| `POST /meeting/trackUserLeaving` | Records that the user left. The second person to leave completes the lesson |

## Profiles and money

| Method and path | Who | Body |
| --- | --- | --- |
| `GET /student/profileData` | Student | |
| `GET /student/getTeacherData/:teacherId` | Student | |
| `POST /student/addBalance` | Student | `amount` |
| `GET /teacher/profileData` | Teacher | |
| `GET /teacher/totalRevenues` | Teacher | |
| `GET /teacher/totalRevenuesLastMonth` | Teacher | |
| `GET /teacher/totalDoneLectures` | Teacher | |
| `POST /teacher/withdrawBalance` | Teacher | `amount` |

## Admin

| Method and path | Body or query |
| --- | --- |
| `GET /admin/all-users` | Paged. `role`, `search`, `sortBy`, `sortOrder` (`asc` or `desc`) |
| `GET /admin/users-stats` | |
| `GET /admin/user-lectures-history/:userId` | |
| `POST /admin/block-user`, `POST /admin/unblock-user` | `userId` |
| `GET /statistics/totalUsersCount` | |
| `GET /statistics/availableLecturesCount` | |
| `GET /statistics/inProgressReservationsCount` | |
| `GET /statistics/availableLectureCountsByDate` | |
| `GET /statistics/completedReservationsByDate` | |
