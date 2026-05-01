# Team Task Manager

A full-stack team task management app built with Next.js, Prisma, PostgreSQL, JWT auth, and a polished dashboard UI.

## Features
- Signup and login with secure httpOnly JWT cookies
- Project creation and member management
- Task creation, assignment, and status updates
- Role-based access control for Admin and Member users
- Dashboard analytics for task counts, status breakdown, overdue tasks, and tasks per user

## Tech Stack
- Next.js 15 App Router
- TypeScript
- Prisma ORM
- PostgreSQL
- JWT auth
- Zod validation

## Local Setup
1. Install dependencies:
   - `npm install`
2. Create a `.env` file from `.env.example`
3. Configure your PostgreSQL database connection
4. Run Prisma generate / migrations:
   - `npx prisma generate`
   - `npx prisma migrate dev`
5. Start the app:
   - `npm run dev`

## Environment Variables
Set these values in `.env`:
- `DATABASE_URL`
- `JWT_SECRET`

## Deployment on Railway
1. Create a Railway project
2. Add a PostgreSQL database
3. Set environment variables:
   - `DATABASE_URL` from Railway PostgreSQL
   - `JWT_SECRET` as a strong random secret
4. Deploy the app from the GitHub repository
5. Run Prisma migrations during deployment:
   - `npx prisma migrate deploy`
6. Verify the deployed app URL is publicly accessible

## Project Structure
- `src/app` – pages and API routes
- `src/components` – UI components
- `src/lib` – auth, Prisma, schema, and dashboard helpers
- `prisma/schema.prisma` – database models

## Notes
- Admins can manage members and tasks in their projects.
- Members can only update tasks assigned to them.
- The application is designed to be deployed with a PostgreSQL backend.
