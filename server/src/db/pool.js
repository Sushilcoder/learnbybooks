import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Pool } = pg;
const envPath = fileURLToPath(new URL("../../.env", import.meta.url));
dotenv.config({ path: envPath });

if (!process.env.DATABASE_URL) {
  throw new Error(
    `DATABASE_URL is missing. Create ${envPath} from server/.env.example, set DATABASE_URL, and start PostgreSQL.`,
  );
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: true } : false,
  max: process.env.VERCEL ? 3 : 10,
});
