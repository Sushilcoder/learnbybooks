import "dotenv/config";
import bcrypt from "bcryptjs";
import { pool } from "./pool.js";

const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = "Platform Administrator" } = process.env;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters.");
}

try {
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const result = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role, status, admin_level)
     VALUES ($1, LOWER($2), $3, 'admin', 'approved', 'super_admin')
     ON CONFLICT (email) DO UPDATE
       SET full_name = EXCLUDED.full_name,
           password_hash = EXCLUDED.password_hash,
           status = 'approved',
           admin_level = 'super_admin',
           updated_at = NOW()
       WHERE users.role = 'admin'
     RETURNING id`,
    [ADMIN_NAME, ADMIN_EMAIL, passwordHash],
  );
  if (!result.rowCount) {
    throw new Error("The configured administrator email already belongs to a non-admin account.");
  }
  console.log(`Administrator account is ready for ${ADMIN_EMAIL}.`);
} finally {
  await pool.end();
}
