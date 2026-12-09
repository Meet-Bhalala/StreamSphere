# StreamSphere

StreamSphere is a full-stack video-sharing application. Users can discover and watch videos, manage channels, and interact through comments, likes, subscriptions, and playlists.

## Features

- Browse, search, and watch videos
- Register and sign in; protected actions use JWT authentication
- Upload and manage videos and thumbnails
- View channels, subscriptions, and watch history
- Comment on and like videos
- Save videos to a Watch Later playlist
- Switch between dark and light themes

## Tech Stack

- **Frontend:** React, Vite, React Router, Tailwind CSS
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Media storage:** Cloudinary
- **Uploads:** Multer

## Requirements

- Node.js and npm
- MongoDB, running locally or available through a connection URI
- A Cloudinary account for media uploads

## Getting Started

### 1. Configure the backend

```bash
cd backend
npm install
```

Create `backend/.env` with the following settings:

```env
PORT=8000
CORS_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017
ACCESS_TOKEN_SECRET=replace-with-a-long-random-secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=replace-with-another-long-random-secret
REFRESH_TOKEN_EXPIRY=10d
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

The backend appends the database name `Database_StreamSphere` to `MONGODB_URI`. Cloudinary settings are needed for media uploads. Keep `.env` values private and do not commit them.

Start the backend from the `backend` directory:

```bash
npm run dev
```

The backend listens on port `8000` by default.

### 2. Start the frontend

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`). The frontend currently sends API requests to `http://localhost:8000/api/v1`.

## API

All API routes use the `/api/v1` prefix. Available route groups include:

| Route group | Purpose |
| --- | --- |
| `/users` | Registration, authentication, account, channel, and history |
| `/videos` | Browse, upload, update, and delete videos |
| `/comments` | Video comments |
| `/likes` | Likes |
| `/subscriptions` | Channel subscriptions |
| `/playlist` | Playlists, including Watch Later |
| `/tweets` | Short-form posts |
| `/dashboard` | Dashboard data |
| `/healthcheck` | Backend health check |

## Repository Layout

```text
backend/
  src/
    controllers/   Request handlers
    db/            MongoDB connection
    middlewares/   Authentication and upload middleware
    models/        Mongoose models
    routes/        API route definitions
    utils/         Shared response, error, and Cloudinary helpers
frontend/
  src/
    components/    Application screens and UI components
    context/       Authentication state
```
