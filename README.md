# After-School Classes Back-End (`M01030169`)

Node.js and Express.js REST API connected to MongoDB Atlas using the official native `mongodb` driver (no Mongoose).

## Environment Setup
1. Copy `.env.example` to `.env` (never commit `.env`).
2. Set `MONGODB_URI`, `DATABASE_NAME`, and `FRONTEND_ORIGIN`.
3. Install dependencies and start the server:
   ```bash
   npm install
   npm start
   ```

## API Endpoints
- `GET /health` — Server and MongoDB Atlas health ping
- `GET /lessons` — Retrieve all lessons (supports `?q=` search across subject, location, price, spaces and `?teacherId=`)
- `GET /lessons/:id` — Retrieve single lesson details and its assigned teacher profile
- `POST /orders` — Validate customer name/phone and save order
- `PUT /lessons/:id` — Update lesson attributes and available `spaces`
- `GET /teachers` — Retrieve all teachers
- `GET /teachers/:id/lessons` — Retrieve a teacher and the lessons they teach
- `GET /enrolment/:lessonid` — Retrieve total purchased spaces for a lesson
- `GET /images/:file` — Static lesson images (404 JSON if missing)

## Live Links
- Back-end GitHub Repository: https://github.com/prasannakumar809chiku-dotcom/M01030169-coursework-backend
- Render `/lessons` API URL: https://afterschool-m01030169.onrender.com/lessons
