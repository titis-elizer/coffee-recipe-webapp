# BeanFlow AI Coffee Recipe Webapp

Full-stack coffee recipe app with a **Spring Boot backend** and **React/Vite frontend**. Users describe beans, variety, roast profile, post-processing, grind preference, and hot/Japanese iced mode. The backend calculates a complete brew recipe and optionally enriches it with an OpenAI-compatible AI summary.

## Features

- Bean profiling: origin/name, variety, roast, process, flavor goal.
- Grind recommendation and hot vs Japanese iced recipe selection.
- Recipe variables: coffee dose, water, ice, ratio, temperature, total brew time, and pour targets.
- Beginner-friendly visual recipe steps.
- Interactive brew timer with active pouring guidance.
- AI integration via environment variables, with deterministic fallback if no API key is configured.
- Structured AI recipe generation: when `AI_API_KEY` is configured, the backend asks AI to return a complete JSON recipe, validates/repairs it, then sends it to the UI.
- AI recipe adjustment endpoint for feedback like sour, bitter, weak, or target goals like sweeter/brighter/stronger.

## Run Backend

```bash
cd backend
mvn spring-boot:run
```

Optional AI configuration:

```bash
set AI_API_KEY=your_api_key
set AI_API_URL=https://api.openai.com/v1/chat/completions
set AI_MODEL=gpt-4o-mini
```

Backend runs on `http://localhost:8080`.

## Run Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`.

By default, the frontend calls a same-origin `/api/recipes/generate` endpoint. On Vercel, this is handled by the included serverless function in `api/recipes/generate.js`. For local Spring Boot development, set `VITE_API_BASE_URL` to your backend URL.

To use a different backend URL, create `frontend/.env`:

```bash
VITE_API_BASE_URL=http://localhost:8080
```

## Deploy to Vercel

This repository includes `vercel.json`, so Vercel can build the React frontend from the repository root:

- Build command: `cd frontend && npm install && npm run build`
- Output directory: `frontend/dist`
- API fallback: `api/recipes/generate.js`

If you deploy the Spring Boot backend separately, set this Vercel environment variable:

```bash
VITE_API_BASE_URL=https://your-backend-domain.com
```

If `VITE_API_BASE_URL` is not set, the Vercel deployment uses the included serverless recipe API fallback.

## API

`POST /api/recipes/generate`

Example request:

```json
{
  "beanName": "Ethiopia Yirgacheffe",
  "variety": "Heirloom",
  "roastProfile": "Light roast",
  "processing": "Washed",
  "flavorGoal": "sweet floral clarity",
  "brewMode": "HOT",
  "grindSize": "",
  "method": "V60 Pour Over",
  "cups": 1
}
```

`POST /api/recipes/adjust`

Example request:

```json
{
  "originalRequest": { "beanName": "Ethiopia Yirgacheffe", "brewMode": "HOT", "cups": 1 },
  "originalRecipe": {},
  "adjustmentGoal": "Make sweeter",
  "tasteFeedback": "a little sharp and thin",
  "drawdownSeconds": 135
}
```

The Spring Boot backend uses the AI model for structured JSON adjustments when `AI_API_KEY` exists. The Vercel fallback route `/api/recipes/adjust` provides safe rule-based adjustments for demos.