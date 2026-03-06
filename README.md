# AI Website Builder SaaS

A full-stack SaaS starter that lets users describe a website in plain language, generate responsive code with AI, preview instantly, and download as a ZIP package.

## Features

- Marketing landing page (`/`)
- Dashboard (`/dashboard`) with:
  - Prompt input and AI generation
  - Loading animation during generation
  - Live preview in iframe
  - Regenerate by editing prompt
  - Download generated project as ZIP
- Simple authentication (signup/login)
- Saved projects dashboard
- Express API endpoints for auth, generation, project retrieval, and ZIP download
- Works with OpenAI-compatible APIs using environment variables

## Project Structure

```txt
frontend/
  index.html
  dashboard.html
  style.css
  script.js

backend/
  server.js
  routes/
    authRoutes.js
    generateRoutes.js
  controllers/
    authController.js
    generateController.js
    storage.js
  data/
    db.json
```

## API Endpoints

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/generate`
- `GET /api/projects`
- `GET /api/projects/:id`
- `GET /api/projects/:id/download`
- `GET /health`

## Run Locally

### 1. Install dependencies

```bash
npm install
```

### 2. (Optional) Configure AI provider

Create a `.env` file (or export vars in shell):

```bash
OPENAI_API_KEY=your_api_key
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
PORT=3000
```

> If no API key is set, the app uses a styled local fallback generator.

### 3. Start the app

```bash
npm start
```

### 4. Open in browser

- Landing page: `http://localhost:3000/`
- Dashboard: `http://localhost:3000/dashboard`

## Notes

- This example stores data in `backend/data/db.json` for simplicity.
- Authentication is a simple demo flow (no JWT/session middleware).
- For production, move to a real database and secure auth/session strategy.
