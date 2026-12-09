# Learn Beyond Books

A React + Express learning platform with PostgreSQL-backed student, school, and administrator portals.

## Requirements

- Node.js 20 or newer
- PostgreSQL 14 or newer

The database server must be running locally or available through `DATABASE_URL`. Docker is optional; the application does not require it.

## Local setup

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Create a PostgreSQL database named `learn_beyond_books`.

3. Copy the environment template and set a private database URL and JWT secret:

   ```powershell
   Copy-Item server\.env.example server\.env
   ```

   Edit `server\.env`. Set `DATABASE_URL`, `JWT_SECRET` (at least 32 characters), and unique administrator credentials. Do not commit this file.

4. Create the tables and the initial administrator:

   ```powershell
   npm run db:setup
   npm run db:seed-admin
   ```

5. Start the API and Vite development server:

   ```powershell
   npm run dev
   ```

   Open `http://localhost:5173`. The API listens on `http://localhost:4000`.

For production, set `NODE_ENV=production` and `CLIENT_ORIGIN` to the deployed origin. See [Vercel deployment](#vercel-deployment) for Vercel setup.

## Vercel deployment

The project is configured to build the React client from the repository root and run the Express API as a Vercel Function. Lesson videos and thumbnails use a private Vercel Blob store; uploads go directly from the administrator's browser to Blob and are streamed through the API's existing access checks.

1. Push the repository to GitHub, then import it in Vercel with the repository root as the project root. Keep the build command as `npm run build` and the output directory as `client/dist`.
2. Create a PostgreSQL database with a provider such as Neon. Use its pooled connection URL and enable SSL.
3. In the Vercel project, create a **private** Blob store and connect it to the project. Enable the `BLOB_READ_WRITE_TOKEN` environment variable when prompted; the server also uses the connected store's Vercel OIDC credentials.
4. Add these environment variables for Production in Vercel (and Preview if you want preview deployments to use the database and Blob store):
   - `DATABASE_URL`: the PostgreSQL pooled connection URL.
   - `JWT_SECRET`: a unique random secret of at least 32 characters.
   - `NODE_ENV`: `production`.
   - `CLIENT_ORIGIN`: the production site's exact HTTPS origin. Preview deployments also accept their own Vercel deployment URL.
   - `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`: administrator account details; use a unique password of at least 12 characters.
5. Before first use, run the database setup and admin seed commands once against the production database:

   ```powershell
   npm run db:setup
   npm run db:seed-admin
   ```

   Set the production variables in an ignored local `server/.env` file for this one-time setup, and remove that file when finished. Never commit database URLs, passwords, or JWT secrets.
6. Deploy from Vercel and open the Production URL. Set the production `CLIENT_ORIGIN` to your Vercel production domain (or custom domain), then redeploy.

Vercel's filesystem is temporary, so lesson media must be stored in Blob rather than local uploads. Existing media files in `server/uploads` are not automatically migrated; upload them again through the deployed admin dashboard or migrate them to Blob before switching production traffic.

## Implemented workflows

- Separate student, school, and administrator sign-in. Student and school registrations remain pending until an administrator approves them; administrator accounts are created by the seed command.
- Role-checked API sessions use an HttpOnly cookie. Passwords are hashed, registration/login inputs are validated, and authentication attempts are rate limited.
- Administrators can review registrations, create boards and subjects, organize chapters and topics, upload video/thumbnail files or provide media URLs, create multiple-choice assessments, and create/assign subscription plans.
- Published video files are kept outside the public static directory and streamed only after server-side role, subscription, board, and class checks. Public catalog responses contain preview details, not video URLs.
- Students can access lessons and assessments for their selected class, track watched positions/completion, submit assessments, and see results.
- Schools have isolated student, teacher, and class records, with subscription-gated learning resources and school-scoped performance reporting.
- Public contact enquiries are stored for administrator review.

## Media uploads

Video uploads accept MP4, WebM, and Ogg up to 500 MB. Thumbnails accept JPEG, PNG, and WebP. Uploaded media is stored in `server/uploads`, excluded from version control, and is not served as a public static directory. Back up this directory along with the database.

## Operational notes

- Configure PostgreSQL backups, TLS, a strong unique `JWT_SECRET`, and production CORS settings before deployment.
- The application has no payment processor or outbound email provider configured. Subscription assignment and account notifications are database-backed; renewals, payment collection, password-reset email delivery, and automatic expiry reminders require provider configuration.
- The current video manager accepts a URL or a single uploaded file. External media URLs are managed by administrators and should point to media the platform is authorized to distribute.
- Run `npm run build`, `npm test`, and `npm audit` before deployment.
