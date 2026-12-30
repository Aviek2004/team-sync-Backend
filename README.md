# TeamSync Backend
This is the Backend part of the project team-sync. 

TeamSync Backend is a RESTful API built with Node.js, Express.js, and MongoDB to power the TeamSync platform. It is designed to manage employees, departments, tasks, attendance, and role-based authentication.

## Tech Stack

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- bcryptjs
- dotenv

## Planned Features

- User registration and login
- Role-based authentication (Admin and Employee)
- Employee management
- Department management
- Task assignment and tracking
- Attendance management
- Dashboard statistics

## Chat, attendance and documents

| Routes | Access |
|---|---|
| `/api/chats` | Signed in, only members can read a conversation |
| `/api/attendance` | Employees check in and out, admins see and correct each day |
| `/api/documents` | Admins see all documents, employees their own |

New messages are announced through server-sent events on `/api/chats/stream`. The open connections are kept in memory, so run one server process, and don't let a proxy buffer that route.

Documents are stored in MongoDB (GridFS), so they count towards the database's storage limit.

Optional environment variables:

| Variable | Default | Meaning |
|---|---|---|
| `OFFICE_TIME_ZONE` | `Asia/Kolkata` | The clock that decides the attendance day |
| `OFFICE_LATE_AFTER` | `10:00` | A later check-in counts as late |
| `OFFICE_DAYS_OFF` | `0,6` | Days without work, 0 is Sunday |
