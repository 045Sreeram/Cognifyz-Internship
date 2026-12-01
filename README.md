# Cognifyz Full Stack Development Internship (Tasks 1–8)

Complete implementation of all 8 tasks across Levels 1–4 from the Cognifyz Full Stack Development Internship curriculum.

## Folder Structure

- **Level-1-Beginner/**
  - `Task-1-HTML-SSR-Express/` — HTML5 forms, Express server, and EJS server-side rendering (`PORT=3001`)
  - `Task-2-Inline-Styles-Validation/` — Inline CSS styling, inline JavaScript validation, server-side validation, and temporary server-side storage (`PORT=3002`)
- **Level-2-Intermediate/**
  - `Task-3-Advanced-CSS-Responsive/` — Multi-section responsive layout with Bootstrap 5, CSS custom properties, transitions, and keyframe animations (`PORT=3003`)
  - `Task-4-Complex-Validation-DOM-Routing/` — Password strength validation, conditional form fields, dynamic DOM manipulation, and hash-based client-side SPA routing (`PORT=3004`)
- **Level-3-Advanced/**
  - `Task-5-REST-API-Frontend/` — Full CRUD RESTful API (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) and interactive Fetch API frontend (`PORT=3005`)
  - `Task-6-Database-Auth/` — Persistent SQLite database (`node:sqlite`), scrypt password hashing, signed HS256 JWT authentication, and authorization ownership checks (`PORT=3006`)
- **Level-4-Expert/**
  - `Task-7-External-API-OAuth-RateLimit/` — OAuth 2.0 Authorization Code + PKCE (S256), Open-Meteo & GitHub external API integration with offline fallback, sliding-window rate limiter, and centralized error handling (`PORT=3007`)
  - `Task-8-Middleware-JobQueue-Caching/` — Request ID & timing logger middleware, async background job queue with retries, and TTL/LRU server-side caching (`PORT=3008`)

## Quick Start

Requires **Node.js 22+** (tested on Node.js v26.13.1; uses built-in `node:sqlite` and `fetch`).

```bash
npm install
npm run test:all
```

Run any individual task:

```bash
npm run task1   # http://localhost:3001
npm run task2   # http://localhost:3002
# Or static/Express tasks:
node Level-2-Intermediate/Task-3-Advanced-CSS-Responsive/server.js   # http://localhost:3003
node Level-2-Intermediate/Task-4-Complex-Validation-DOM-Routing/server.js # http://localhost:3004
npm run task5   # http://localhost:3005
npm run task6   # http://localhost:3006
npm run task7   # http://localhost:3007
npm run task8   # http://localhost:3008
```
