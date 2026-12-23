# Daresny (درّسني)

Daresny is a web app for booking private online lessons. Teachers publish open time slots, students book them, and both meet one to one in a video room. The name is Arabic for "teach me".

![Home page with a weekly timetable of open lessons](docs/images/home.jpg)

## Features

- **Students** find a teacher by subject, level or rating, book a lesson, join the video room and leave a rating.
- **Teachers** publish lessons, accept or decline requests, and follow their earnings.
- **Admins** see activity, manage subjects, and block or unblock users.
- A lesson is paid from the student's balance only after it takes place. Both people get a PDF invoice by email.

> The wallet is a demo. No payment provider is connected, so adding or withdrawing balance moves no real money.

## Try it

You need [Node.js](https://nodejs.org) 20.19 or newer. The demo uses a temporary database with example data, so there is nothing to configure.

```bash
# Terminal 1: the API on http://localhost:8000
cd backend
npm install
npm run demo
```

```bash
# Terminal 2: the website on http://localhost:5173
cd frontend
npm install
npm run dev
```

The first `npm run demo` downloads MongoDB (up to 900 MB), which can take several minutes. Log in with the password `daresny123` and one of these accounts:

| Role | Email |
| --- | --- |
| Student | `sami@example.com` |
| Teacher | `lina@example.com` |
| Admin | `admin@example.com` |

Video rooms need free [ZegoCloud](https://console.zegocloud.com) credentials. To use your own database, email and video, follow the [setup guide](docs/setup.md).

## Screenshots

| Student lessons | Admin overview |
| --- | --- |
| ![List of booked lessons](docs/images/my-lessons.jpg) | ![Admin charts and subjects](docs/images/admin.jpg) |

## Built with

React 19 and Vite, Node.js and Express, MongoDB with Mongoose, and ZegoCloud for video.

## Documentation

- [Setup and configuration](docs/setup.md)
- [How it works](docs/architecture.md)
- [API reference](docs/api.md)
- [Contributing](CONTRIBUTING.md)
- [Security](SECURITY.md)

## License

[MIT](LICENSE)
