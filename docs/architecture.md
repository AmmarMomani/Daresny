# How it works

```
browser ── frontend (React) ── backend (Express) ── MongoDB
   │                               ├── Gmail (emails and invoices)
   └────────── video ── ZegoCloud ─┘ (short-lived room tokens)
```

## Folders

```
backend/
  src/app.js         Express app and routes, without starting a server
  src/server.js      Connects the database, starts the jobs and listens
  src/routes/        URLs and who may use them
  src/controllers/   Reads requests and sends responses
  src/services/      Reservation rules, search, emails and invoices
  src/models/        Mongoose models
  src/jobs/          Hourly cleanup
  scripts/           demo, seed and create-admin
  test/              API tests
frontend/
  src/pages/         One file per page
  src/components/    Shared parts, such as the weekly timetable
  src/api/           Every request to the API
  src/lib/           Session, formatting and data loading
  src/styles/        The design system, in one CSS file
```

## Life of a lesson

A teacher creates a **lecture**, which is an open time slot. A student's booking is a **reservation**.

| Reservation status | Meaning |
| --- | --- |
| `pending` | The student booked and the teacher has not answered |
| `confirmed` | The teacher accepted |
| `rejected` | The teacher declined. The slot opens again |
| `canceled` | Someone canceled, or the teacher did not answer before the start time |
| `in-progress` | At least one person joined the room |
| `completed` | The lesson took place and was paid |
| `not given` | The end time passed by an hour and they did not both join. Nobody pays |

## Rules worth knowing

- **Booking is atomic.** Two students cannot book the same slot.
- **Balance is checked against all open bookings**, so a student cannot book more than they can pay for.
- **Payment happens once**, when both people have left the room. If both joined but someone only closed the tab, the hourly job completes the lesson one hour after its end time.
- **Roles come from the database** on every request. Blocking a user takes effect at once.
- **The ZegoCloud secret stays on the server.** The website gets a token for one room, and only if the user is part of that lesson.

## Known limits

- The wallet has no payment provider.
- The website is in English only.
- There is no password reset or email verification.
- Teachers cannot edit or delete a published lesson.
