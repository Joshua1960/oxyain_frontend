# OXYAIN Frontend (Next.js 16)

Cognitive STEM & Olympiad learning platform UI backed by the OXYAIN Laravel 13 API (`C:\xampp\htdocs\laravel\oxyain-backend`).

## Local Development Setup

### 1. Start the Backend API
In `C:\xampp\htdocs\laravel\oxyain-backend`:

```bash
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate --seed
php artisan oxyain:create-super-admin
php artisan serve --host=localhost --port=8000
```

See `C:\xampp\htdocs\laravel\oxyain-backend\DEPLOYMENT_AND_ARCHITECTURE.md` for full backend architecture, environment variables, and Railway deployment instructions.

### 2. Configure & Start the Frontend
In `c:\Users\MarkThaValor\Documents\oxyain-original`:

1. Ensure `.env.local` (or copy `.env.example`) sets the backend API URL:
   ```env
   NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
   ```
2. Install dependencies and start the development server:
   ```bash
   npm install
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000). Use the **same** hostname (`localhost` for both frontend `:3000` and backend `:8000`) so Sanctum HttpOnly session cookies and CSRF tokens work seamlessly.

## Key Routes

- `/` — Public landing & scholar workspace
- `/auth` & `/verify-email` & `/reset-password` — User registration, cookie login, email OTP verification, and password reset
- `/games/[slug]`, `/subjects/[slug]`, `/challenges`, `/streaks`, `/mastery`, `/teams`, `/community`, `/invite` — Real database-backed learning & progression views
- `/admin/login` — Dedicated Super Admin login + mandatory TOTP 2FA enrollment/challenge
- `/admin` — System overview, DB/queue/cache health, and recent security events
- `/admin/users` — Account search, status controls (`active` / `restricted` / `suspended`), and audited XP adjustments
- `/admin/activity` — Application activity stream & immutable HMAC-chained security audit logs
- `/admin/games` — Game difficulty/XP editor, quiz question bank, and daily challenge controls
- `/admin/settings` — Runtime platform controls, 2FA recovery code regeneration, and active session revocation

## Verification Commands

```bash
npm run lint
npm run build
```
