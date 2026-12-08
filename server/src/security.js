import jwt from "jsonwebtoken";
import { pool } from "./db/pool.js";

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  throw new Error("JWT_SECRET must contain at least 32 characters.");
}

export function issueSession(userId) {
  return jwt.sign({ sub: String(userId) }, secret, { expiresIn: "7d" });
}

export function setSessionCookie(res, token) {
  res.cookie("lbb_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

export function clearSessionCookie(res) {
  res.clearCookie("lbb_session", { httpOnly: true, sameSite: "lax", path: "/" });
}

export async function requireAuth(req, res, next) {
  const token = req.cookies.lbb_session;
  if (!token) return res.status(401).json({ error: "Please sign in to continue." });

  try {
    const payload = jwt.verify(token, secret);
    const result = await pool.query(
      `SELECT id, full_name, email, role, status, admin_level
       FROM users WHERE id = $1`,
      [payload.sub],
    );
    const user = result.rows[0];
    if (!user || user.status !== "approved") {
      return res.status(403).json({ error: "This account is not currently approved." });
    }
    req.user = user;
    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ error: "Your session has expired. Please sign in again." });
    }
    return next(error);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "You do not have permission to perform this action." });
    }
    return next();
  };
}

export function requireSuperAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin" || req.user.admin_level !== "super_admin") {
    return res.status(403).json({ error: "Super administrator permission is required." });
  }
  return next();
}

export async function hasActiveSubscription(userId) {
  const result = await pool.query(
    `SELECT 1
     FROM subscriptions sub
     JOIN subscription_plans plan ON plan.id = sub.plan_id
     JOIN users account ON account.id = sub.user_id AND account.status = 'approved'
     WHERE sub.status = 'active' AND sub.expires_at > NOW()
       AND (
         (
           sub.user_id = $1
           AND (
             plan.audience = 'school'
             OR plan.class_limit IS NULL
             OR plan.class_limit = (
               SELECT class_level FROM student_profiles WHERE user_id = $1
             )
           )
         )
         OR EXISTS (
           SELECT 1 FROM school_students ss
           WHERE ss.student_id = $1 AND ss.school_id = sub.user_id
             AND plan.audience = 'school'
         )
       )
     LIMIT 1`,
    [userId],
  );
  return result.rowCount > 0;
}

export async function logActivity(actorId, action, entityType, entityId = null) {
  await pool.query(
    `INSERT INTO activity_logs (actor_id, action, entity_type, entity_id)
     VALUES ($1, $2, $3, $4)`,
    [actorId, action, entityType, entityId],
  );
}
