
# UpTime Checker

Full-stack uptime monitoring app with Node.js/Express backend and Vite/React frontend.

## Quick Start

### 1. Install dependencies

Needs Node.js 22.19 or newer, and MySQL or MariaDB.

Backend:
```bash
cd backend
npm install
```

Frontend:
```bash
cd frontend
npm install
```

### 2. Start the app

**Windows:**
Double-click `start.bat` in the project root (starts both backend and frontend).

**Manual:**
Open two terminals:
```bash
# Terminal 1
cd backend && npm run dev
# Terminal 2
cd frontend && npm run dev
```

Frontend: http://localhost:3002  
Backend: http://localhost:5002

### 3. Environment Variables

Create a `.env` file in the `backend` folder:
```
PORT=5002
JWT_SECRET=at_least_32_random_characters
NODE_ENV=development
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=uptime_checker
APP_URL=http://localhost:3002
```

`APP_URL` is the address of the frontend. Alert emails use it for their "View monitor" link; without it they have no link. The app does not start without a `JWT_SECRET` of at least 32 characters. See `backend/.env.example` for all settings, including `ENCRYPTION_KEY` and the scheduler.

### 4. Accounts

On a new install the login page offers to create the first admin. After that registration is closed, and admins add people under **Users**.

### 5. Tests

```bash
cd backend && npm test
```
