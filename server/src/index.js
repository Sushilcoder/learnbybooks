import "dotenv/config";
import express from "express";
import { existsSync } from "node:fs";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import multer from "multer";
import { del, get } from "@vercel/blob";
import { handleUpload } from "@vercel/blob/client";
import { z } from "zod";
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { randomUUID } from "node:crypto";
import { mkdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./db/pool.js";
import {
  clearSessionCookie,
  hasActiveSubscription,
  issueSession,
  logActivity,
  requireAuth,
  requireRole,
  requireSuperAdmin,
  setSessionCookie,
} from "./security.js";

const app = express();
const port = Number(process.env.PORT || 4000);
const emailSchema = z.string().trim().email().max(254);
const passwordSchema = z.string().min(8).max(128);
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many attempts. Please wait a few minutes and try again." },
});
const uploadDirectory = fileURLToPath(new URL("../uploads/", import.meta.url));
const frontendDirectory = fileURLToPath(new URL("../../client/dist/", import.meta.url));
if (!process.env.VERCEL) await mkdir(uploadDirectory, { recursive: true });
const mediaUpload = multer({
  storage: multer.diskStorage({
    destination: uploadDirectory,
    filename: (_req, file, callback) => {
      const extensions = {
        "video/mp4": ".mp4",
        "video/webm": ".webm",
        "video/ogg": ".ogg",
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
      };
      const extension = extensions[file.mimetype];
      callback(null, `${randomUUID()}${extension}`);
    },
  }),
  limits: { fileSize: 500 * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, callback) => {
    const allowed = file.fieldname === "video"
      ? ["video/mp4", "video/webm", "video/ogg"]
      : ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.mimetype)) {
      const error = new Error(file.fieldname === "video"
        ? "Video must be MP4, WebM, or Ogg."
        : "Thumbnail must be JPEG, PNG, or WebP.");
      error.status = 400;
      return callback(error);
    }
    return callback(null, true);
  },
});

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    const configuredOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
    const deploymentOrigin = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null;
    callback(null, !origin || origin === configuredOrigin || origin === deploymentOrigin);
  },
  credentials: true,
}));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

function mediaFileName(url) {
  const match = /^\/api\/(?:media|public\/thumbnails)\/([0-9a-f-]{36}\.(?:mp4|webm|ogg|jpg|jpeg|png|webp))$/i.exec(url || "");
  return match?.[1] || null;
}

async function removeStoredMedia(urls, message) {
  const filenames = urls.map(mediaFileName).filter(Boolean);
  const results = await Promise.allSettled(filenames.map((filename) => (
    process.env.VERCEL
      ? del(filename)
      : unlink(path.join(uploadDirectory, filename))
  )));
  for (const result of results) {
    if (result.status === "rejected" && result.reason.code !== "ENOENT") {
      console.error(message, result.reason);
    }
  }
}

async function pipePrivateBlob(filename, req, res) {
  const range = req.headers.range;
  const blob = await get(filename, {
    access: "private",
    ...(range ? { headers: { range } } : {}),
  });
  if (!blob) return res.status(404).json({ error: "Lesson file is unavailable." });
  const contentRange = blob.headers.get("content-range");
  const contentLength = blob.headers.get("content-length");
  res.status(contentRange ? 206 : 200);
  res.setHeader("Content-Type", blob.blob.contentType);
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Cache-Control", "private, no-store");
  if (contentRange) res.setHeader("Content-Range", contentRange);
  if (contentLength) res.setHeader("Content-Length", contentLength);
  return Readable.fromWeb(blob.stream).pipe(res);
}

function validate(schema, value) {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => issue.message).join(" ");
    const error = new Error(message);
    error.status = 400;
    throw error;
  }
  return parsed.data;
}

async function createPendingAccount({ fullName, email, password, role, profile }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const board = await client.query(
      "SELECT name FROM boards WHERE LOWER(name) = LOWER($1) AND is_published = TRUE",
      [profile.board],
    );
    if (!board.rowCount) {
      const error = new Error("Please choose an education board currently offered by the platform.");
      error.status = 400;
      throw error;
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const created = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role, status)
       VALUES ($1, LOWER($2), $3, $4, 'pending')
       RETURNING id, full_name, email, role, status, created_at`,
      [fullName, email, passwordHash, role],
    );
    const user = created.rows[0];

    if (role === "student") {
      await client.query(
        `INSERT INTO student_profiles (user_id, phone, board, class_level, school_name)
         VALUES ($1, $2, $3, $4, $5)`,
        [user.id, profile.phone, board.rows[0].name, profile.classLevel, profile.schoolName || null],
      );
    } else {
      await client.query(
        `INSERT INTO school_profiles
           (user_id, registration_number, principal_name, phone, address, board, student_count)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          user.id,
          profile.registrationNumber,
          profile.principalName,
          profile.phone,
          profile.address,
          board.rows[0].name,
          profile.studentCount,
        ],
      );
    }
    await client.query("COMMIT");
    return user;
  } catch (error) {
    await client.query("ROLLBACK");
    if (error.code === "23505") {
      const conflict = new Error("An account with that email or registration number already exists.");
      conflict.status = 409;
      throw conflict;
    }
    throw error;
  } finally {
    client.release();
  }
}

app.get("/api/health", async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok" });
});

app.post("/api/auth/student/register", authLimiter, async (req, res) => {
  const input = validate(z.object({
    fullName: z.string().trim().min(2).max(120),
    email: emailSchema,
    phone: z.string().trim().min(7).max(30),
    password: passwordSchema,
    board: z.string().trim().min(2).max(120),
    classLevel: z.coerce.number().int().min(1).max(12),
    schoolName: z.string().trim().max(160).optional(),
  }), req.body);
  const user = await createPendingAccount({
    ...input,
    role: "student",
    profile: input,
  });
  res.status(201).json({ user, message: "Registration submitted. Your account is pending approval." });
});

app.post("/api/auth/school/register", authLimiter, async (req, res) => {
  const input = validate(z.object({
    fullName: z.string().trim().min(2).max(120),
    email: emailSchema,
    password: passwordSchema,
    registrationNumber: z.string().trim().min(2).max(100),
    principalName: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(7).max(30),
    address: z.string().trim().min(5).max(400),
    board: z.string().trim().min(2).max(120),
    studentCount: z.coerce.number().int().min(0).max(100000),
  }), req.body);
  const user = await createPendingAccount({
    fullName: input.fullName,
    email: input.email,
    password: input.password,
    role: "school",
    profile: input,
  });
  res.status(201).json({ user, message: "School registration submitted for verification." });
});

async function login(req, res, role) {
  const input = validate(z.object({
    email: emailSchema,
    password: passwordSchema,
  }), req.body);
  const result = await pool.query(
    `SELECT id, full_name, email, password_hash, role, status, admin_level
     FROM users WHERE email = LOWER($1) AND role = $2`,
    [input.email, role],
  );
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(input.password, user.password_hash))) {
    return res.status(401).json({ error: "Email or password is incorrect." });
  }
  if (user.status !== "approved") {
    return res.status(403).json({
      error: `Your account is ${user.status}. Please contact the platform administrator.`,
      status: user.status,
    });
  }
  setSessionCookie(res, issueSession(user.id));
  return res.json({
    user: {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
      status: user.status,
      adminLevel: user.admin_level,
    },
  });
}

app.post("/api/auth/student/login", authLimiter, (req, res) => login(req, res, "student"));
app.post("/api/auth/school/login", authLimiter, (req, res) => login(req, res, "school"));
app.post("/api/auth/admin/login", authLimiter, (req, res) => login(req, res, "admin"));
app.post("/api/auth/teacher/login", authLimiter, (req, res) => login(req, res, "teacher"));
app.post("/api/auth/logout", (_req, res) => {
  clearSessionCookie(res);
  res.status(204).end();
});
app.get("/api/auth/me", requireAuth, async (req, res) => {
  const details = req.user.role === "student"
    ? await pool.query("SELECT board, class_level, school_name FROM student_profiles WHERE user_id = $1", [req.user.id])
    : req.user.role === "school"
      ? await pool.query("SELECT registration_number, principal_name, phone, address, board, student_count FROM school_profiles WHERE user_id = $1", [req.user.id])
      : req.user.role === "teacher"
        ? await pool.query(
          `SELECT st.subject, st.school_id, sp.principal_name, sp.board
           FROM school_teachers st
           LEFT JOIN school_profiles sp ON sp.user_id = st.school_id
           WHERE st.user_id = $1`,
          [req.user.id],
        )
        : { rows: [] };
  res.json({ user: { ...req.user, profile: details.rows[0] || null } });
});

app.get("/api/public/catalog", async (_req, res) => {
  const [boards, subjects, videos] = await Promise.all([
    pool.query("SELECT id, name FROM boards WHERE is_published = TRUE ORDER BY name"),
    pool.query(
      `SELECT s.id, s.name, s.description, s.class_level, b.name AS board
       FROM subjects s JOIN boards b ON b.id = s.board_id
       WHERE s.is_published = TRUE AND b.is_published = TRUE
       ORDER BY s.class_level, s.name LIMIT 100`,
    ),
    pool.query(
      `SELECT v.id, v.title, v.description, v.thumbnail_url, v.duration_seconds,
             v.instructor_name,
              s.name AS subject, s.class_level, b.name AS board,
              c.title AS chapter, t.title AS topic
       FROM videos v
       JOIN topics t ON t.id = v.topic_id
       JOIN chapters c ON c.id = t.chapter_id
       JOIN subjects s ON s.id = c.subject_id
       JOIN boards b ON b.id = s.board_id
       WHERE v.is_published = TRUE AND s.is_published = TRUE AND b.is_published = TRUE
       ORDER BY v.created_at DESC LIMIT 200`,
    ),
  ]);
  res.json({ boards: boards.rows, subjects: subjects.rows, videos: videos.rows });
});

app.post("/api/public/enquiries", async (req, res) => {
  const input = validate(z.object({
    name: z.string().trim().min(2).max(120),
    organization: z.string().trim().max(180).default(""),
    email: emailSchema,
    phone: z.string().trim().max(30).default(""),
    message: z.string().trim().min(10).max(3000),
  }), req.body);
  await pool.query(
    `INSERT INTO enquiries (name, organization, email, phone, message)
     VALUES ($1, $2, LOWER($3), $4, $5)`,
    [input.name, input.organization, input.email, input.phone, input.message],
  );
  res.status(201).json({ message: "Thanks for reaching out. Our team will be in touch." });
});

app.get("/api/admin/overview", requireAuth, requireRole("admin"), async (_req, res) => {
  const result = await pool.query(
    `SELECT
       COUNT(*) FILTER (WHERE role = 'student') AS students,
       COUNT(*) FILTER (WHERE role = 'school') AS schools,
       COUNT(*) FILTER (WHERE role = 'student' AND status = 'pending') AS pending_students,
       COUNT(*) FILTER (WHERE role = 'school' AND status = 'pending') AS pending_schools,
       COUNT(*) FILTER (WHERE role = 'student' AND status = 'approved') AS approved_students,
       COUNT(*) FILTER (WHERE role = 'school' AND status = 'approved') AS approved_schools
     FROM users`,
  );
  const [content, activity] = await Promise.all([
    pool.query(
      `SELECT (SELECT COUNT(*) FROM subjects) AS subjects,
              (SELECT COUNT(*) FROM videos) AS videos,
              (SELECT COUNT(*) FROM assessments) AS assessments,
              (SELECT COUNT(*) FROM subscriptions WHERE status = 'active' AND expires_at > NOW()) AS active_subscriptions`,
    ),
    pool.query(
      `SELECT id, action, entity_type, created_at FROM activity_logs ORDER BY created_at DESC LIMIT 8`,
    ),
  ]);
  res.json({ ...result.rows[0], ...content.rows[0], activity: activity.rows });
});

app.get("/api/admin/admins", requireAuth, requireRole("admin"), async (_req, res) => {
  const result = await pool.query(
    `SELECT id, full_name, email, admin_level, created_at
     FROM users WHERE role = 'admin' ORDER BY admin_level DESC, full_name`,
  );
  res.json({ admins: result.rows });
});

app.post("/api/admin/admins", requireAuth, requireRole("admin"), requireSuperAdmin, async (req, res) => {
  const input = validate(z.object({
    fullName: z.string().trim().min(2).max(120),
    email: emailSchema,
    password: z.string().min(12).max(128),
  }), req.body);
  const passwordHash = await bcrypt.hash(input.password, 12);
  const result = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role, status, admin_level)
     VALUES ($1, LOWER($2), $3, 'admin', 'approved', 'standard')
     RETURNING id, full_name, email, admin_level, created_at`,
    [input.fullName, input.email, passwordHash],
  );
  await logActivity(req.user.id, "created administrator", "user", result.rows[0].id);
  res.status(201).json({ admin: result.rows[0] });
});

app.get("/api/admin/approvals", requireAuth, requireRole("admin"), async (req, res) => {
  const role = req.query.role === "school" ? "school" : "student";
  const status = req.query.status ? String(req.query.status) : "pending";
  if (!["pending", "approved", "rejected", "suspended"].includes(status)) {
    return res.status(400).json({ error: "Unsupported approval status." });
  }
  const result = role === "student"
    ? await pool.query(
      `SELECT u.id, u.full_name, u.email, u.status, u.created_at,
              p.phone, p.board, p.class_level, p.school_name
       FROM users u JOIN student_profiles p ON p.user_id = u.id
       WHERE u.role = 'student' AND u.status = $1 ORDER BY u.created_at DESC`,
      [status],
    )
    : await pool.query(
      `SELECT u.id, u.full_name, u.email, u.status, u.created_at,
              p.registration_number, p.principal_name, p.phone, p.address, p.board, p.student_count
       FROM users u JOIN school_profiles p ON p.user_id = u.id
       WHERE u.role = 'school' AND u.status = $1 ORDER BY u.created_at DESC`,
      [status],
    );
  res.json({ records: result.rows });
});

app.patch("/api/admin/users/:id/status", requireAuth, requireRole("admin"), async (req, res) => {
  const { status } = validate(z.object({
    status: z.enum(["approved", "rejected", "suspended"]),
  }), req.body);
  const result = await pool.query(
    `UPDATE users SET status = $1, updated_at = NOW()
     WHERE id = $2 AND role IN ('student', 'school')
     RETURNING id, full_name, email, role, status`,
    [status, req.params.id],
  );
  if (!result.rowCount) return res.status(404).json({ error: "Account not found." });
  const user = result.rows[0];
  await pool.query("INSERT INTO notifications (user_id, message) VALUES ($1, $2)", [
    user.id,
    `Your ${user.role} account has been ${status}.`,
  ]);
  await logActivity(req.user.id, `${status} ${user.role}`, "user", user.id);
  res.json({ user });
});

app.get("/api/admin/catalog/subjects", requireAuth, requireRole("admin"), async (_req, res) => {
  const result = await pool.query(
    `SELECT s.id, s.name, s.description, s.class_level, s.is_published, b.name AS board
     FROM subjects s JOIN boards b ON b.id = s.board_id ORDER BY b.name, s.class_level, s.name`,
  );
  res.json({ subjects: result.rows });
});

app.post("/api/admin/boards", requireAuth, requireRole("admin"), async (req, res) => {
  const input = validate(z.object({ name: z.string().trim().min(2).max(120) }), req.body);
  const result = await pool.query(
    "INSERT INTO boards (name) VALUES ($1) RETURNING id, name",
    [input.name],
  );
  await logActivity(req.user.id, "created board", "board", result.rows[0].id);
  res.status(201).json({ board: result.rows[0] });
});

app.post("/api/admin/subjects", requireAuth, requireRole("admin"), async (req, res) => {
  const input = validate(z.object({
    boardId: z.coerce.number().int().positive(),
    classLevel: z.coerce.number().int().min(1).max(12),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(1000).default(""),
  }), req.body);
  const result = await pool.query(
    `INSERT INTO subjects (board_id, class_level, name, description)
     VALUES ($1, $2, $3, $4) RETURNING id, name, description, class_level, is_published`,
    [input.boardId, input.classLevel, input.name, input.description],
  );
  await logActivity(req.user.id, "created subject", "subject", result.rows[0].id);
  res.status(201).json({ subject: result.rows[0] });
});

app.post(
  "/api/admin/videos",
  requireAuth,
  requireRole("admin"),
  process.env.VERCEL
    ? (_req, _res, next) => next()
    : mediaUpload.fields([{ name: "video", maxCount: 1 }, { name: "thumbnail", maxCount: 1 }]),
  async (req, res, next) => {
    const files = req.files || {};
    const videoFile = files.video?.[0];
    const thumbnailFile = files.thumbnail?.[0];
    let persisted = false;
    try {
      const input = validate(z.object({
        topicId: z.coerce.number().int().positive(),
        title: z.string().trim().min(2).max(180),
        description: z.string().trim().max(2000).default(""),
        instructorName: z.string().trim().max(180).default(""),
        videoUrl: z.union([
          z.string().url().max(2000),
          z.string().regex(/^\/api\/media\/[0-9a-f-]{36}\.(mp4|webm|ogg)$/i),
        ]).optional().or(z.literal("")),
        thumbnailUrl: z.union([
          z.string().url().max(2000),
          z.string().regex(/^\/api\/public\/thumbnails\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$/i),
        ]).optional().or(z.literal("")),
        durationSeconds: z.coerce.number().int().min(0).max(86400),
      }), req.body);
      const videoUrl = videoFile ? `/api/media/${videoFile.filename}` : input.videoUrl;
      if (!videoUrl) {
        const error = new Error("Upload a video file or provide a video URL.");
        error.status = 400;
        throw error;
      }
      const thumbnailUrl = thumbnailFile
        ? `/api/public/thumbnails/${thumbnailFile.filename}`
        : input.thumbnailUrl || null;
      const isPublished = req.body.isPublished === true
        || req.body.isPublished === "true"
        || req.body.isPublished === "on";
      const result = await pool.query(
        `INSERT INTO videos (topic_id, title, description, video_url, thumbnail_url, duration_seconds, is_published, instructor_name)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id, title, is_published, video_url, thumbnail_url`,
        [
          input.topicId,
          input.title,
          input.description,
          videoUrl,
          thumbnailUrl,
          input.durationSeconds,
          isPublished,
          input.instructorName,
        ],
      );
      persisted = true;
      await logActivity(req.user.id, "created video", "video", result.rows[0].id);
      res.status(201).json({ video: result.rows[0] });
    } catch (error) {
      if (!persisted && !process.env.VERCEL) {
        const cleanup = await Promise.allSettled(
          [videoFile, thumbnailFile].filter(Boolean).map((file) => unlink(file.path)),
        );
        for (const result of cleanup) {
          if (result.status === "rejected" && result.reason.code !== "ENOENT") {
            console.error("Could not remove an uncommitted media upload.", result.reason);
          }
        }
      }
      next(error);
    }
  },
);

app.post("/api/admin/blob-upload", requireAuth, requireRole("admin"), async (req, res) => {
  const result = await handleUpload({
    request: req,
    body: req.body,
    onBeforeGenerateToken: async (pathname, clientPayload) => {
      const allowedTypes = clientPayload === "video"
        ? ["video/mp4", "video/webm", "video/ogg"]
        : clientPayload === "thumbnail"
          ? ["image/jpeg", "image/png", "image/webp"]
          : [];
      const matchesType = allowedTypes.some((type) => {
        const extension = type.split("/")[1].replace("jpeg", "jpg");
        return pathname.toLowerCase().endsWith(`.${extension}`);
      });
      if (!matchesType || !/^[0-9a-f-]{36}\.(mp4|webm|ogg|jpg|png|webp)$/i.test(pathname)) {
        const error = new Error("Unsupported upload file.");
        error.status = 400;
        throw error;
      }
      return {
        allowedContentTypes: allowedTypes,
        maximumSizeInBytes: clientPayload === "video" ? 500 * 1024 * 1024 : 10 * 1024 * 1024,
        addRandomSuffix: false,
      };
    },
  });
  res.json(result);
});

app.patch("/api/admin/videos/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const input = validate(z.object({
    topicId: z.coerce.number().int().positive(),
    title: z.string().trim().min(2).max(180),
    description: z.string().trim().max(2000).default(""),
    instructorName: z.string().trim().max(180).default(""),
    videoUrl: z.union([
      z.string().url().max(2000),
      z.string().regex(/^\/api\/media\/[0-9a-f-]{36}\.(mp4|webm|ogg)$/i),
    ]).optional().or(z.literal("")),
    thumbnailUrl: z.union([
      z.string().url().max(2000),
      z.string().regex(/^\/api\/public\/thumbnails\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$/i),
    ]).optional().or(z.literal("")),
    durationSeconds: z.coerce.number().int().min(0).max(86400),
    isPublished: z.boolean(),
  }), req.body);
  const result = await pool.query(
    `WITH previous AS (
       SELECT id, video_url AS old_video_url, thumbnail_url AS old_thumbnail_url
       FROM videos WHERE id = $9
     ),
     updated AS (
       UPDATE videos AS video
       SET topic_id = $1, title = $2, description = $3,
           video_url = COALESCE(NULLIF($4, ''), video.video_url),
           thumbnail_url = COALESCE(NULLIF($5, ''), video.thumbnail_url),
           duration_seconds = $6, is_published = $7, instructor_name = $8
       WHERE video.id = $9 AND EXISTS (SELECT 1 FROM topics WHERE id = $1)
       RETURNING id, title, is_published, video_url, thumbnail_url
     )
     SELECT updated.*, previous.old_video_url, previous.old_thumbnail_url
     FROM updated JOIN previous ON previous.id = updated.id`,
    [
      input.topicId,
      input.title,
      input.description,
      input.videoUrl || null,
      input.thumbnailUrl || null,
      input.durationSeconds,
      input.isPublished,
      input.instructorName,
      req.params.id,
    ],
  );
  if (!result.rowCount) {
    const error = new Error("Lesson or destination topic not found.");
    error.status = 404;
    throw error;
  }
  const removedMedia = [result.rows[0].old_video_url, result.rows[0].old_thumbnail_url]
    .filter((url) => url !== result.rows[0].video_url && url !== result.rows[0].thumbnail_url);
  await removeStoredMedia(removedMedia, "Could not remove replaced video media.");
  await logActivity(req.user.id, "updated video", "video", req.params.id);
  res.json({ video: result.rows[0] });
});

app.post(
  "/api/admin/videos/:id/upload",
  requireAuth,
  requireRole("admin"),
  process.env.VERCEL
    ? (_req, _res, next) => next()
    : mediaUpload.fields([{ name: "video", maxCount: 1 }, { name: "thumbnail", maxCount: 1 }]),
  async (req, res, next) => {
    const files = req.files || {};
    const videoFile = files.video?.[0];
    const thumbnailFile = files.thumbnail?.[0];
    let updated = false;
    try {
      const input = validate(z.object({
        topicId: z.coerce.number().int().positive(),
        title: z.string().trim().min(2).max(180),
        description: z.string().trim().max(2000).default(""),
        instructorName: z.string().trim().max(180).default(""),
        videoUrl: z.union([
          z.string().url().max(2000),
          z.string().regex(/^\/api\/media\/[0-9a-f-]{36}\.(mp4|webm|ogg)$/i),
        ]).optional().or(z.literal("")),
        thumbnailUrl: z.union([
          z.string().url().max(2000),
          z.string().regex(/^\/api\/public\/thumbnails\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$/i),
        ]).optional().or(z.literal("")),
        durationSeconds: z.coerce.number().int().min(0).max(86400),
      }), req.body);
      if (!videoFile && !input.videoUrl && !thumbnailFile && !input.thumbnailUrl) {
        const error = new Error("Choose replacement media or enter an updated media URL.");
        error.status = 400;
        throw error;
      }
      const videoUrl = videoFile ? `/api/media/${videoFile.filename}` : input.videoUrl || null;
      const thumbnailUrl = thumbnailFile
        ? `/api/public/thumbnails/${thumbnailFile.filename}`
        : input.thumbnailUrl || null;
      const result = await pool.query(
        `WITH previous AS (
           SELECT id, video_url AS old_video_url, thumbnail_url AS old_thumbnail_url
           FROM videos WHERE id = $9
         ),
         updated AS (
           UPDATE videos AS video
           SET topic_id = $1, title = $2, description = $3,
               video_url = COALESCE($4, video.video_url),
               thumbnail_url = COALESCE($5, video.thumbnail_url),
               duration_seconds = $6, is_published = $7, instructor_name = $8
           WHERE video.id = $9 AND EXISTS (SELECT 1 FROM topics WHERE id = $1)
           RETURNING id, title, is_published, video_url, thumbnail_url
         )
         SELECT updated.*, previous.old_video_url, previous.old_thumbnail_url
         FROM updated JOIN previous ON previous.id = updated.id`,
        [
          input.topicId,
          input.title,
          input.description,
          videoUrl,
          thumbnailUrl,
          input.durationSeconds,
          req.body.isPublished === "true" || req.body.isPublished === "on",
          input.instructorName,
          req.params.id,
        ],
      );
      if (!result.rowCount) {
        const error = new Error("Lesson or destination topic not found.");
        error.status = 404;
        throw error;
      }
      updated = true;
      const oldMedia = [result.rows[0].old_video_url, result.rows[0].old_thumbnail_url]
        .filter((url) => url !== result.rows[0].video_url && url !== result.rows[0].thumbnail_url);
      await removeStoredMedia(oldMedia, "Could not remove replaced video media.");
      await logActivity(req.user.id, "replaced video media", "video", req.params.id);
      res.json({ video: { id: result.rows[0].id, title: result.rows[0].title, is_published: result.rows[0].is_published } });
    } catch (error) {
      if (!updated) {
        if (!process.env.VERCEL) {
          const cleanup = await Promise.allSettled(
            [videoFile, thumbnailFile].filter(Boolean).map((file) => unlink(file.path)),
          );
          for (const outcome of cleanup) {
            if (outcome.status === "rejected" && outcome.reason.code !== "ENOENT") {
              console.error("Could not remove an uncommitted media upload.", outcome.reason);
            }
          }
        }
      }
      next(error);
    }
  },
);

app.delete("/api/admin/videos/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const result = await pool.query(
    "DELETE FROM videos WHERE id = $1 RETURNING id, video_url, thumbnail_url",
    [req.params.id],
  );
  if (!result.rowCount) return res.status(404).json({ error: "Lesson not found." });
  await removeStoredMedia(
    [result.rows[0].video_url, result.rows[0].thumbnail_url],
    "Could not remove deleted video media.",
  );
  await logActivity(req.user.id, "deleted video", "video", req.params.id);
  res.status(204).end();
});

app.get("/api/public/thumbnails/:filename", async (req, res) => {
  const filename = req.params.filename;
  if (!/^[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$/i.test(filename)) {
    return res.status(404).end();
  }
  const publicUrl = `/api/public/thumbnails/${filename}`;
  const result = await pool.query(
    "SELECT 1 FROM videos WHERE thumbnail_url = $1 AND is_published = TRUE LIMIT 1",
    [publicUrl],
  );
  if (!result.rowCount) return res.status(404).end();
  if (process.env.VERCEL) {
    return pipePrivateBlob(filename, req, res);
  }
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.sendFile(path.join(uploadDirectory, filename));
});

app.get("/api/admin/videos", requireAuth, requireRole("admin"), async (_req, res) => {
  const result = await pool.query(
    `SELECT v.id, v.title, v.description, v.duration_seconds, v.is_published,
            v.video_url, v.thumbnail_url, v.instructor_name, s.name AS subject, s.class_level, b.name AS board,
            c.title AS chapter, t.title AS topic
     FROM videos v JOIN topics t ON t.id = v.topic_id
     JOIN chapters c ON c.id = t.chapter_id JOIN subjects s ON s.id = c.subject_id
     JOIN boards b ON b.id = s.board_id ORDER BY v.created_at DESC`,
  );
  res.json({ videos: result.rows });
});

app.get("/api/admin/media-config", requireAuth, requireRole("admin"), (_req, res) => {
  res.json({ directUploads: Boolean(process.env.VERCEL) });
});

app.patch("/api/admin/videos/:id/publish", requireAuth, requireRole("admin"), async (req, res) => {
  const { isPublished } = validate(z.object({ isPublished: z.boolean() }), req.body);
  const result = await pool.query(
    "UPDATE videos SET is_published = $1 WHERE id = $2 RETURNING id, title, is_published",
    [isPublished, req.params.id],
  );
  if (!result.rowCount) return res.status(404).json({ error: "Lesson not found." });
  await logActivity(req.user.id, isPublished ? "published video" : "unpublished video", "video", req.params.id);
  res.json({ video: result.rows[0] });
});

app.get("/api/media/:filename", requireAuth, async (req, res) => {
  const filename = req.params.filename;
  if (!/^[0-9a-f-]{36}\.(mp4|webm|ogg)$/i.test(filename)) {
    return res.status(404).json({ error: "Lesson not found." });
  }
  const videoUrl = `/api/media/${filename}`;
  const video = await pool.query(
    `SELECT s.class_level, b.name AS board
     FROM videos v JOIN topics t ON t.id = v.topic_id
     JOIN chapters c ON c.id = t.chapter_id JOIN subjects s ON s.id = c.subject_id
     JOIN boards b ON b.id = s.board_id
     WHERE v.video_url = $1 AND v.is_published = TRUE AND s.is_published = TRUE`,
    [videoUrl],
  );
  if (!video.rowCount) return res.status(404).json({ error: "Lesson not found." });
  let allowed = req.user.role === "admin";
  if (!allowed && req.user.role === "teacher") {
    const profile = await pool.query(
      `SELECT sp.board
       FROM school_teachers st JOIN school_profiles sp ON sp.user_id = st.school_id
       WHERE st.user_id = $1`,
      [req.user.id],
    );
    allowed = profile.rows[0]?.board === video.rows[0].board;
  }
  if (!allowed && await hasActiveSubscription(req.user.id)) {
    if (req.user.role === "student") {
      const profile = await pool.query(
        "SELECT board, class_level FROM student_profiles WHERE user_id = $1",
        [req.user.id],
      );
      allowed = profile.rows[0]?.board === video.rows[0].board
        && profile.rows[0]?.class_level === video.rows[0].class_level;
    } else if (req.user.role === "school") {
      const profile = await pool.query(
        "SELECT board FROM school_profiles WHERE user_id = $1",
        [req.user.id],
      );
      allowed = profile.rows[0]?.board === video.rows[0].board;
    } else if (req.user.role === "teacher") {
      const profile = await pool.query(
        `SELECT sp.board
         FROM school_teachers st JOIN school_profiles sp ON sp.user_id = st.school_id
         WHERE st.user_id = $1`,
        [req.user.id],
      );
      allowed = profile.rows[0]?.board === video.rows[0].board;
    }
  }
  if (!allowed) return res.status(403).json({ error: "Your account cannot access this lesson." });

  if (process.env.VERCEL) {
    return pipePrivateBlob(filename, req, res);
  }
  const filePath = path.join(uploadDirectory, filename);
  let fileInfo;
  try {
    fileInfo = await stat(filePath);
  } catch (error) {
    if (error.code === "ENOENT") return res.status(404).json({ error: "Lesson file is unavailable." });
    throw error;
  }
  if (!fileInfo.isFile()) return res.status(404).json({ error: "Lesson file is unavailable." });
  const range = req.headers.range;
  const extension = path.extname(filename).toLowerCase();
  const contentType = extension === ".mp4" ? "video/mp4" : extension === ".webm" ? "video/webm" : "video/ogg";
  res.setHeader("Content-Type", contentType);
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Cache-Control", "private, no-store");
  if (!range) {
    res.setHeader("Content-Length", fileInfo.size);
    return createReadStream(filePath).pipe(res);
  }
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match) return res.status(416).setHeader("Content-Range", `bytes */${fileInfo.size}`).end();
  const suffixLength = !match[1] && match[2] ? Number(match[2]) : null;
  const start = suffixLength === null ? (match[1] ? Number(match[1]) : 0) : Math.max(0, fileInfo.size - suffixLength);
  const end = suffixLength === null && match[2]
    ? Math.min(Number(match[2]), fileInfo.size - 1)
    : fileInfo.size - 1;
  if (start >= fileInfo.size || start > end) {
    return res.status(416).setHeader("Content-Range", `bytes */${fileInfo.size}`).end();
  }
  res.status(206);
  res.setHeader("Content-Range", `bytes ${start}-${end}/${fileInfo.size}`);
  res.setHeader("Content-Length", end - start + 1);
  return createReadStream(filePath, { start, end }).pipe(res);
});

app.post("/api/admin/subjects/:subjectId/chapters", requireAuth, requireRole("admin"), async (req, res) => {
  const input = validate(z.object({
    title: z.string().trim().min(2).max(180),
    sortOrder: z.coerce.number().int().min(0).default(0),
  }), req.body);
  const result = await pool.query(
    `INSERT INTO chapters (subject_id, title, sort_order)
     SELECT id, $2, $3 FROM subjects WHERE id = $1
     RETURNING id, subject_id, title, sort_order`,
    [req.params.subjectId, input.title, input.sortOrder],
  );
  if (!result.rowCount) return res.status(404).json({ error: "Subject not found." });
  await logActivity(req.user.id, "created chapter", "chapter", result.rows[0].id);
  res.status(201).json({ chapter: result.rows[0] });
});

app.post("/api/admin/chapters/:chapterId/topics", requireAuth, requireRole("admin"), async (req, res) => {
  const input = validate(z.object({
    title: z.string().trim().min(2).max(180),
    sortOrder: z.coerce.number().int().min(0).default(0),
  }), req.body);
  const result = await pool.query(
    `INSERT INTO topics (chapter_id, title, sort_order)
     SELECT id, $2, $3 FROM chapters WHERE id = $1
     RETURNING id, chapter_id, title, sort_order`,
    [req.params.chapterId, input.title, input.sortOrder],
  );
  if (!result.rowCount) return res.status(404).json({ error: "Chapter not found." });
  await logActivity(req.user.id, "created topic", "topic", result.rows[0].id);
  res.status(201).json({ topic: result.rows[0] });
});

app.get("/api/admin/subjects/:subjectId/chapters", requireAuth, requireRole("admin"), async (req, res) => {
  const result = await pool.query(
    "SELECT id, subject_id, title, sort_order FROM chapters WHERE subject_id = $1 ORDER BY sort_order, title",
    [req.params.subjectId],
  );
  res.json({ chapters: result.rows });
});

app.get("/api/admin/chapters/:chapterId/topics", requireAuth, requireRole("admin"), async (req, res) => {
  const result = await pool.query(
    "SELECT id, chapter_id, title, sort_order FROM topics WHERE chapter_id = $1 ORDER BY sort_order, title",
    [req.params.chapterId],
  );
  res.json({ topics: result.rows });
});

const assessmentQuestionSchema = z.object({
  prompt: z.string().trim().min(2).max(2000),
  questionType: z.enum(["mcq", "multiple_select", "true_false", "short_answer"]).default("mcq"),
  choices: z.array(z.string().trim().min(1).max(500)).optional(),
  correctChoice: z.coerce.number().int().min(0).max(3).nullable().optional(),
  correctAnswerText: z.string().trim().max(2000).optional(),
  correctChoices: z.array(z.coerce.number().int().min(0).max(3)).optional(),
  marks: z.coerce.number().positive().max(100).default(1),
});

function validateAssessmentQuestions(questions) {
  for (const [index, question] of questions.entries()) {
    if (question.questionType === "mcq" || question.questionType === "true_false") {
      if (!question.correctChoice && question.correctChoice !== 0) {
        throw new Error(`Question ${index + 1} needs a correct answer.`);
      }
      if (!question.choices?.length) {
        throw new Error(`Question ${index + 1} needs answer choices.`);
      }
    }
    if (question.questionType === "multiple_select") {
      if (!question.correctChoices?.length) {
        throw new Error(`Question ${index + 1} needs at least one correct choice.`);
      }
      if (!question.choices?.length) {
        throw new Error(`Question ${index + 1} needs answer choices.`);
      }
    }
  }
}

async function updateAssessmentQuestions(client, assessmentId, questions) {
  const existing = await client.query(
    "SELECT id FROM assessment_questions WHERE assessment_id = $1 ORDER BY sort_order, id FOR UPDATE",
    [assessmentId],
  );
  for (const [index, question] of questions.entries()) {
    const correctAnswerText = question.questionType === "multiple_select"
      ? JSON.stringify(question.correctChoices)
      : question.correctAnswerText || null;
    const values = [
      assessmentId,
      question.prompt,
      question.choices ? JSON.stringify(question.choices) : null,
      question.correctChoice ?? null,
      correctAnswerText,
      question.questionType,
      question.marks,
      index,
    ];
    if (index < existing.rows.length) {
      await client.query(
        `UPDATE assessment_questions
         SET prompt = $2, choices = $3, correct_choice = $4, correct_answer_text = $5,
             question_type = $6, marks = $7, sort_order = $8
         WHERE assessment_id = $1 AND id = $9`,
        [...values, existing.rows[index].id],
      );
    } else {
      await client.query(
        `INSERT INTO assessment_questions
           (assessment_id, prompt, choices, correct_choice, correct_answer_text,
            question_type, marks, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        values,
      );
    }
  }
  const removedIds = existing.rows.slice(questions.length).map((question) => question.id);
  if (removedIds.length) {
    await client.query(
      "DELETE FROM assessment_questions WHERE assessment_id = $1 AND id = ANY($2::bigint[])",
      [assessmentId, removedIds],
    );
  }
}

app.post("/api/admin/assessments", requireAuth, requireRole("admin"), async (req, res) => {
  const input = validate(z.object({
    subjectId: z.coerce.number().int().positive(),
    title: z.string().trim().min(2).max(180),
    durationMinutes: z.coerce.number().int().min(1).max(600),
    isPublished: z.boolean().default(false),
    description: z.string().trim().max(2000).default(""),
    instructions: z.string().trim().max(5000).default(""),
    startsAt: z.string().datetime().nullable().optional(),
    endsAt: z.string().datetime().nullable().optional(),
    resultReleaseAt: z.string().datetime().nullable().optional(),
    negativeMarks: z.coerce.number().min(0).max(100).default(0),
    questions: z.array(assessmentQuestionSchema).min(1).max(100),
  }), req.body);
  validateAssessmentQuestions(input.questions);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const assessment = await client.query(
      `INSERT INTO assessments
         (subject_id, title, duration_minutes, is_published, description, instructions,
          starts_at, ends_at, result_release_at, negative_marks)
       SELECT id, $2, $3, $4, $5, $6, $7::timestamptz, $8::timestamptz,
              $9::timestamptz, $10
       FROM subjects WHERE id = $1
       RETURNING id, subject_id, title, duration_minutes, is_published`,
      [
        input.subjectId,
        input.title,
        input.durationMinutes,
        input.isPublished,
        input.description,
        input.instructions,
        input.startsAt || null,
        input.endsAt || null,
        input.resultReleaseAt || null,
        input.negativeMarks,
      ],
    );
    if (!assessment.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Subject not found." });
    }
    for (const [index, question] of input.questions.entries()) {
      const correctAnswerText = question.questionType === "multiple_select"
        ? JSON.stringify(question.correctChoices)
        : question.correctAnswerText || null;
      await client.query(
        `INSERT INTO assessment_questions
           (assessment_id, prompt, choices, correct_choice, correct_answer_text,
            question_type, marks, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          assessment.rows[0].id,
          question.prompt,
          question.choices ? JSON.stringify(question.choices) : null,
          question.correctChoice ?? null,
          correctAnswerText,
          question.questionType,
          question.marks,
          index,
        ],
      );
    }
    await client.query("COMMIT");
    await logActivity(req.user.id, "created assessment", "assessment", assessment.rows[0].id);
    res.status(201).json({ assessment: assessment.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

app.get("/api/admin/assessments", requireAuth, requireRole("admin"), async (_req, res) => {
  const result = await pool.query(
    `SELECT a.id, a.subject_id, a.title, a.duration_minutes, a.is_published,
            s.name AS subject, s.class_level, b.name AS board,
            COUNT(q.id)::int AS question_count
     FROM assessments a JOIN subjects s ON s.id = a.subject_id
     JOIN boards b ON b.id = s.board_id
     LEFT JOIN assessment_questions q ON q.assessment_id = a.id
     GROUP BY a.id, s.name, s.class_level, b.name
     ORDER BY a.created_at DESC`,
  );
  res.json({ assessments: result.rows });
});

app.get("/api/admin/assessments/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const assessmentResult = await pool.query(
    `SELECT id, subject_id, title, duration_minutes, is_published
     FROM assessments WHERE id = $1`,
    [req.params.id],
  );
  if (!assessmentResult.rowCount) return res.status(404).json({ error: "Assessment not found." });
  const questionsResult = await pool.query(
    `SELECT prompt, choices, correct_choice, correct_answer_text, question_type, marks
     FROM assessment_questions WHERE assessment_id = $1 ORDER BY sort_order, id`,
    [req.params.id],
  );
  const questions = questionsResult.rows.map((question) => ({
    prompt: question.prompt,
    choices: question.choices || [],
    correctChoice: question.correct_choice ?? 0,
    correctChoices: question.question_type === "multiple_select"
      ? JSON.parse(question.correct_answer_text || "[]")
      : [],
    correctAnswerText: question.question_type === "multiple_select" ? "" : question.correct_answer_text || "",
    questionType: question.question_type,
    marks: Number(question.marks),
  }));
  res.json({ assessment: assessmentResult.rows[0], questions });
});

app.put("/api/admin/assessments/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const input = validate(z.object({
    subjectId: z.coerce.number().int().positive(),
    title: z.string().trim().min(2).max(180),
    durationMinutes: z.coerce.number().int().min(1).max(600),
    isPublished: z.boolean(),
    questions: z.array(assessmentQuestionSchema).min(1).max(100),
  }), req.body);
  validateAssessmentQuestions(input.questions);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `UPDATE assessments
       SET subject_id = $1, title = $2, duration_minutes = $3, is_published = $4
       WHERE id = $5 AND EXISTS (SELECT 1 FROM subjects WHERE id = $1)
       RETURNING id, subject_id, title, duration_minutes, is_published`,
      [input.subjectId, input.title, input.durationMinutes, input.isPublished, req.params.id],
    );
    if (!result.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Assessment or subject not found." });
    }
    await updateAssessmentQuestions(client, req.params.id, input.questions);
    await client.query("COMMIT");
    await logActivity(req.user.id, "updated assessment", "assessment", req.params.id);
    res.json({ assessment: result.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

app.delete("/api/admin/assessments/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const result = await pool.query(
    "DELETE FROM assessments WHERE id = $1 RETURNING id",
    [req.params.id],
  );
  if (!result.rowCount) return res.status(404).json({ error: "Assessment not found." });
  await logActivity(req.user.id, "deleted assessment", "assessment", req.params.id);
  res.status(204).end();
});

app.post("/api/admin/plans", requireAuth, requireRole("admin"), async (req, res) => {
  const input = validate(z.object({
    name: z.string().trim().min(2).max(120),
    audience: z.enum(["school", "student"]),
    durationDays: z.coerce.number().int().min(1).max(3650),
    priceCents: z.coerce.number().int().min(0).max(100000000),
    classLimit: z.coerce.number().int().min(1).max(12).nullable().optional(),
  }), req.body);
  const result = await pool.query(
    `INSERT INTO subscription_plans (name, audience, duration_days, price_cents, class_limit)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, audience, duration_days, price_cents, class_limit, is_active`,
    [input.name, input.audience, input.durationDays, input.priceCents, input.classLimit ?? null],
  );
  await logActivity(req.user.id, "created subscription plan", "subscription_plan", result.rows[0].id);
  res.status(201).json({ plan: result.rows[0] });
});

app.get("/api/admin/plans", requireAuth, requireRole("admin"), async (_req, res) => {
  const result = await pool.query(
    "SELECT id, name, audience, duration_days, price_cents, class_limit, is_active FROM subscription_plans ORDER BY audience, name",
  );
  res.json({ plans: result.rows });
});

app.post("/api/admin/subscriptions", requireAuth, requireRole("admin"), async (req, res) => {
  const input = validate(z.object({
    userId: z.coerce.number().int().positive(),
    planId: z.coerce.number().int().positive(),
  }), req.body);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const assigned = await client.query(
      `SELECT u.id, u.role, p.id AS plan_id, p.audience, p.duration_days
       FROM users u CROSS JOIN subscription_plans p
       WHERE u.id = $1 AND p.id = $2 AND u.status = 'approved'
         AND p.is_active = TRUE AND u.role = p.audience
         AND (
           u.role = 'school' OR p.class_limit IS NULL
           OR EXISTS (
             SELECT 1 FROM student_profiles sp
             WHERE sp.user_id = u.id AND sp.class_level = p.class_limit
           )
         )`,
      [input.userId, input.planId],
    );
    if (!assigned.rowCount) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Choose an approved account and a matching active plan." });
    }
    await client.query(
      "UPDATE subscriptions SET status = 'expired' WHERE user_id = $1 AND status = 'active'",
      [input.userId],
    );
    const result = await client.query(
      `INSERT INTO subscriptions (user_id, plan_id, status, starts_at, expires_at)
       VALUES ($1, $2, 'active', NOW(), NOW() + ($3 * INTERVAL '1 day'))
       RETURNING id, user_id, plan_id, status, starts_at, expires_at`,
      [input.userId, input.planId, assigned.rows[0].duration_days],
    );
    await client.query(
      "INSERT INTO notifications (user_id, message) VALUES ($1, 'Your learning subscription is now active.')",
      [input.userId],
    );
    await client.query("COMMIT");
    await logActivity(req.user.id, "activated subscription", "subscription", result.rows[0].id);
    res.status(201).json({ subscription: result.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

app.get("/api/admin/accounts", requireAuth, requireRole("admin"), async (req, res) => {
  const role = req.query.role === "school" ? "school" : "student";
  const result = await pool.query(
    `SELECT id, full_name, email, status FROM users
     WHERE role = $1 AND status = 'approved' ORDER BY full_name LIMIT 500`,
    [role],
  );
  res.json({ accounts: result.rows });
});

app.get("/api/admin/subscriptions", requireAuth, requireRole("admin"), async (_req, res) => {
  const result = await pool.query(
    `SELECT sub.id, sub.status, sub.starts_at, sub.expires_at,
            u.id AS user_id, u.full_name, u.email, u.role, p.name AS plan_name
     FROM subscriptions sub JOIN users u ON u.id = sub.user_id
     JOIN subscription_plans p ON p.id = sub.plan_id
     ORDER BY sub.created_at DESC LIMIT 300`,
  );
  res.json({ subscriptions: result.rows });
});

app.get("/api/school/students", requireAuth, requireRole("school"), async (req, res) => {
  const result = await pool.query(
    `SELECT u.id, u.full_name, u.email, u.status, ss.class_label,
            p.board, p.class_level, p.phone
     FROM school_students ss JOIN users u ON u.id = ss.student_id
     JOIN student_profiles p ON p.user_id = u.id
     WHERE ss.school_id = $1 ORDER BY u.full_name`,
    [req.user.id],
  );
  res.json({ students: result.rows });
});

app.post("/api/school/students", requireAuth, requireRole("school"), async (req, res) => {
  const input = validate(z.object({
    fullName: z.string().trim().min(2).max(120),
    email: emailSchema,
    password: passwordSchema,
    phone: z.string().trim().min(7).max(30),
    classLevel: z.coerce.number().int().min(1).max(12),
    classLabel: z.string().trim().min(1).max(80),
  }), req.body);
  const school = await pool.query(
    "SELECT full_name, board FROM school_profiles JOIN users ON users.id = user_id WHERE user_id = $1",
    [req.user.id],
  );
  if (!school.rowCount) return res.status(404).json({ error: "School profile not found." });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const hash = await bcrypt.hash(input.password, 12);
    const created = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role, status)
       VALUES ($1, LOWER($2), $3, 'student', 'approved')
       RETURNING id, full_name, email, role, status`,
      [input.fullName, input.email, hash],
    );
    await client.query(
      `INSERT INTO student_profiles (user_id, phone, board, class_level, school_name)
       VALUES ($1, $2, $3, $4, $5)`,
      [created.rows[0].id, input.phone, school.rows[0].board, input.classLevel, school.rows[0].full_name],
    );
    await client.query(
      "INSERT INTO school_students (school_id, student_id, class_label) VALUES ($1, $2, $3)",
      [req.user.id, created.rows[0].id, input.classLabel],
    );
    await client.query("COMMIT");
    res.status(201).json({ student: created.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    if (error.code === "23505") {
      const conflict = new Error("An account with that email already exists.");
      conflict.status = 409;
      throw conflict;
    }
    throw error;
  } finally {
    client.release();
  }
});

app.delete("/api/school/students/:id", requireAuth, requireRole("school"), async (req, res) => {
  const result = await pool.query(
    "DELETE FROM school_students WHERE school_id = $1 AND student_id = $2 RETURNING student_id",
    [req.user.id, req.params.id],
  );
  if (!result.rowCount) return res.status(404).json({ error: "Student is not linked to this school." });
  res.status(204).end();
});

app.get("/api/school/classes", requireAuth, requireRole("school"), async (req, res) => {
  const result = await pool.query(
    "SELECT id, name, class_level FROM school_classes WHERE school_id = $1 ORDER BY class_level, name",
    [req.user.id],
  );
  res.json({ classes: result.rows });
});

app.post("/api/school/classes", requireAuth, requireRole("school"), async (req, res) => {
  const input = validate(z.object({
    name: z.string().trim().min(1).max(80),
    classLevel: z.coerce.number().int().min(1).max(12),
  }), req.body);
  const result = await pool.query(
    `INSERT INTO school_classes (school_id, name, class_level)
     VALUES ($1, $2, $3) RETURNING id, name, class_level`,
    [req.user.id, input.name, input.classLevel],
  );
  res.status(201).json({ schoolClass: result.rows[0] });
});

app.get("/api/school/teachers", requireAuth, requireRole("school"), async (req, res) => {
  const result = await pool.query(
    `SELECT id, full_name, email, phone, subject FROM school_teachers
     WHERE school_id = $1 ORDER BY full_name`,
    [req.user.id],
  );
  res.json({ teachers: result.rows });
});

app.post("/api/school/teachers", requireAuth, requireRole("school"), async (req, res) => {
  const input = validate(z.object({
    fullName: z.string().trim().min(2).max(120),
    email: emailSchema,
    phone: z.string().trim().max(30).default(""),
    subject: z.string().trim().max(120).default(""),
    password: passwordSchema.optional(),
  }), req.body);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    let userId = null;
    if (input.password) {
      const passwordHash = await bcrypt.hash(input.password, 12);
      const user = await client.query(
        `INSERT INTO users (full_name, email, password_hash, role, status)
         VALUES ($1, LOWER($2), $3, 'teacher', 'approved')
         RETURNING id`,
        [input.fullName, input.email, passwordHash],
      );
      userId = user.rows[0].id;
    }
    const result = await client.query(
      `INSERT INTO school_teachers (school_id, user_id, full_name, email, phone, subject)
       VALUES ($1, $2, $3, LOWER($4), $5, $6)
       RETURNING id, full_name, email, phone, subject, user_id`,
      [req.user.id, userId, input.fullName, input.email, input.phone, input.subject],
    );
    await client.query("COMMIT");
    res.status(201).json({ teacher: result.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

app.delete("/api/school/teachers/:id", requireAuth, requireRole("school"), async (req, res) => {
  const result = await pool.query(
    "DELETE FROM school_teachers WHERE school_id = $1 AND id = $2 RETURNING id",
    [req.user.id, req.params.id],
  );
  if (!result.rowCount) return res.status(404).json({ error: "Teacher not found in this school." });
  res.status(204).end();
});

app.get("/api/teacher/overview", requireAuth, requireRole("teacher"), async (req, res) => {
  const result = await pool.query(
    `SELECT st.subject, st.school_id, sp.principal_name, sp.board,
            (SELECT COUNT(*) FROM school_students ss WHERE ss.school_id = st.school_id) AS students
     FROM school_teachers st LEFT JOIN school_profiles sp ON sp.user_id = st.school_id
     WHERE st.user_id = $1`,
    [req.user.id],
  );
  res.json({ profile: result.rows[0] || null });
});

app.get("/api/teacher/videos", requireAuth, requireRole("teacher"), async (req, res) => {
  const result = await pool.query(
    `SELECT v.id, v.title, v.description, v.thumbnail_url, v.duration_seconds,
            v.instructor_name, s.name AS subject, s.class_level, c.title AS chapter,
            t.title AS topic
     FROM school_teachers st
     JOIN school_profiles sp ON sp.user_id = st.school_id
     JOIN subjects s ON s.board_id = (SELECT id FROM boards WHERE name = sp.board)
     JOIN chapters c ON c.subject_id = s.id
     JOIN topics t ON t.chapter_id = c.id
     JOIN videos v ON v.topic_id = t.id
     WHERE st.user_id = $1
       AND LOWER(s.name) = LOWER(NULLIF(st.subject, ''))
       AND v.is_published = TRUE
     ORDER BY v.created_at DESC`,
    [req.user.id],
  );
  res.json({ videos: result.rows });
});

app.get("/api/teacher/assessments", requireAuth, requireRole("teacher"), async (req, res) => {
  const result = await pool.query(
    `SELECT a.id, a.title, a.duration_minutes, a.is_published,
            s.name AS subject, s.class_level,
            COUNT(q.id)::int AS question_count
     FROM school_teachers st
     JOIN school_profiles sp ON sp.user_id = st.school_id
     JOIN subjects s ON s.board_id = (SELECT id FROM boards WHERE name = sp.board)
     JOIN assessments a ON a.subject_id = s.id
     LEFT JOIN assessment_questions q ON q.assessment_id = a.id
     WHERE st.user_id = $1
       AND LOWER(s.name) = LOWER(NULLIF(st.subject, ''))
     GROUP BY a.id, s.name, s.class_level
     ORDER BY a.created_at DESC`,
    [req.user.id],
  );
  res.json({ assessments: result.rows });
});

app.get("/api/teacher/performance", requireAuth, requireRole("teacher"), async (req, res) => {
  const result = await pool.query(
    `SELECT u.id, u.full_name, ss.class_label,
            COUNT(aa.id)::int AS attempts,
            COALESCE(ROUND(AVG(aa.score / NULLIF(aa.total_marks, 0) * 100), 1), 0) AS average_percentage
     FROM school_teachers st
     JOIN school_students ss ON ss.school_id = st.school_id
     JOIN users u ON u.id = ss.student_id
     LEFT JOIN assessment_attempts aa ON aa.student_id = u.id
     WHERE st.user_id = $1
     GROUP BY u.id, u.full_name, ss.class_label
     ORDER BY u.full_name`,
    [req.user.id],
  );
  res.json({ students: result.rows });
});

app.post("/api/auth/change-password", requireAuth, async (req, res) => {
  const input = validate(z.object({
    currentPassword: passwordSchema,
    newPassword: passwordSchema.min(12),
  }), req.body);
  const result = await pool.query("SELECT password_hash FROM users WHERE id = $1", [req.user.id]);
  if (!result.rowCount || !(await bcrypt.compare(input.currentPassword, result.rows[0].password_hash))) {
    return res.status(400).json({ error: "Current password is incorrect." });
  }
  const hash = await bcrypt.hash(input.newPassword, 12);
  await pool.query("UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2", [hash, req.user.id]);
  clearSessionCookie(res);
  res.json({ message: "Password updated. Please sign in again." });
});

app.get("/api/student/overview", requireAuth, requireRole("student"), async (req, res) => {
  const [profile, attempts, videos, subscription] = await Promise.all([
    pool.query("SELECT board, class_level FROM student_profiles WHERE user_id = $1", [req.user.id]),
    pool.query("SELECT COUNT(*) FROM assessment_attempts WHERE student_id = $1", [req.user.id]),
    pool.query(
      `SELECT COUNT(DISTINCT v.id) FROM videos v
       JOIN topics t ON t.id = v.topic_id JOIN chapters c ON c.id = t.chapter_id
       JOIN subjects s ON s.id = c.subject_id JOIN boards b ON b.id = s.board_id
       WHERE b.name = (SELECT board FROM student_profiles WHERE user_id = $1)
         AND s.class_level = (SELECT class_level FROM student_profiles WHERE user_id = $1)
         AND v.is_published = TRUE`,
      [req.user.id],
    ),
    pool.query(
      `SELECT sp.name, sub.status, sub.expires_at
       FROM subscriptions sub JOIN subscription_plans sp ON sp.id = sub.plan_id
       WHERE sub.user_id = $1 ORDER BY sub.created_at DESC LIMIT 1`,
      [req.user.id],
    ),
  ]);
  res.json({
    profile: profile.rows[0],
    testAttempts: Number(attempts.rows[0].count),
    availableVideos: Number(videos.rows[0].count),
    subscription: subscription.rows[0] || null,
  });
});

app.get("/api/school/overview", requireAuth, requireRole("school"), async (req, res) => {
  const [profile, students, subscription, counts] = await Promise.all([
    pool.query("SELECT * FROM school_profiles WHERE user_id = $1", [req.user.id]),
    pool.query("SELECT COUNT(*) FROM school_students WHERE school_id = $1", [req.user.id]),
    pool.query(
      `SELECT sp.name, sub.status, sub.expires_at
       FROM subscriptions sub JOIN subscription_plans sp ON sp.id = sub.plan_id
       WHERE sub.user_id = $1 ORDER BY sub.created_at DESC LIMIT 1`,
      [req.user.id],
    ),
    pool.query(
      `SELECT (SELECT COUNT(*) FROM school_teachers WHERE school_id = $1) AS teachers,
              (SELECT COUNT(*) FROM school_classes WHERE school_id = $1) AS classes`,
      [req.user.id],
    ),
  ]);
  res.json({
    profile: profile.rows[0],
    studentCount: Number(students.rows[0].count),
    subscription: subscription.rows[0] || null,
    teachers: Number(counts.rows[0].teachers),
    classes: Number(counts.rows[0].classes),
  });
});

app.get("/api/student/videos", requireAuth, requireRole("student"), async (req, res) => {
  if (!(await hasActiveSubscription(req.user.id))) {
    return res.status(403).json({ error: "An active subscription is required to watch lessons." });
  }
  const result = await pool.query(
    `SELECT v.id, v.title, v.description, v.video_url, v.thumbnail_url, v.duration_seconds,
            v.instructor_name, s.name AS subject, s.class_level, c.title AS chapter, t.title AS topic,
            COALESCE(vp.last_position_seconds, 0) AS last_position_seconds,
            COALESCE(vp.completed, FALSE) AS completed
     FROM videos v
     JOIN topics t ON t.id = v.topic_id
     JOIN chapters c ON c.id = t.chapter_id
     JOIN subjects s ON s.id = c.subject_id
     JOIN boards b ON b.id = s.board_id
     JOIN student_profiles p ON p.user_id = $1
     LEFT JOIN video_progress vp ON vp.video_id = v.id AND vp.user_id = $1
     WHERE v.is_published = TRUE AND s.is_published = TRUE
       AND b.name = p.board AND s.class_level = p.class_level
     ORDER BY v.created_at DESC`,
    [req.user.id],
  );
  res.json({ videos: result.rows });
});

app.get("/api/student/videos/:id", requireAuth, requireRole("student"), async (req, res) => {
  if (!(await hasActiveSubscription(req.user.id))) {
    return res.status(403).json({ error: "An active subscription is required to watch lessons." });
  }
  const result = await pool.query(
    `SELECT v.id, v.title, v.description, v.video_url, v.thumbnail_url, v.duration_seconds,
            v.instructor_name, s.id AS subject_id, s.name AS subject, s.class_level,
            c.id AS chapter_id, c.title AS chapter, t.id AS topic_id, t.title AS topic,
            COALESCE(vp.last_position_seconds, 0) AS last_position_seconds,
            COALESCE(vp.completed, FALSE) AS completed
     FROM videos v
     JOIN topics t ON t.id = v.topic_id
     JOIN chapters c ON c.id = t.chapter_id
     JOIN subjects s ON s.id = c.subject_id
     JOIN boards b ON b.id = s.board_id
     JOIN student_profiles p ON p.user_id = $1
     LEFT JOIN video_progress vp ON vp.video_id = v.id AND vp.user_id = $1
     WHERE v.id = $2 AND v.is_published = TRUE AND s.is_published = TRUE
       AND b.name = p.board AND s.class_level = p.class_level`,
    [req.user.id, req.params.id],
  );
  if (!result.rowCount) return res.status(404).json({ error: "Lesson not found for your class." });

  const related = await pool.query(
    `SELECT v.id, v.title, v.thumbnail_url, v.duration_seconds
     FROM videos v JOIN topics t ON t.id = v.topic_id
     JOIN chapters c ON c.id = t.chapter_id
     JOIN subjects s ON s.id = c.subject_id
     WHERE v.is_published = TRUE
       AND s.id = $1 AND v.id <> $2
     ORDER BY v.created_at DESC LIMIT 6`,
    [result.rows[0].subject_id, req.params.id],
  );
  res.json({ video: result.rows[0], related: related.rows });
});

app.post("/api/student/videos/:id/progress", requireAuth, requireRole("student"), async (req, res) => {
  const input = validate(z.object({
    positionSeconds: z.coerce.number().int().min(0).max(86400),
    completed: z.boolean().default(false),
  }), req.body);
  if (!(await hasActiveSubscription(req.user.id))) {
    return res.status(403).json({ error: "An active subscription is required to save lesson progress." });
  }
  const result = await pool.query(
    `INSERT INTO video_progress (user_id, video_id, last_position_seconds, completed)
     SELECT $1, v.id, $3, $4
     FROM videos v JOIN topics t ON t.id = v.topic_id
     JOIN chapters c ON c.id = t.chapter_id JOIN subjects s ON s.id = c.subject_id
     JOIN boards b ON b.id = s.board_id JOIN student_profiles p ON p.user_id = $1
     WHERE v.id = $2 AND v.is_published = TRUE
       AND b.name = p.board AND s.class_level = p.class_level
     ON CONFLICT (user_id, video_id) DO UPDATE SET
       last_position_seconds = EXCLUDED.last_position_seconds,
       completed = video_progress.completed OR EXCLUDED.completed,
       updated_at = NOW()
     RETURNING video_id, last_position_seconds, completed, updated_at`,
    [req.user.id, req.params.id, input.positionSeconds, input.completed],
  );
  if (!result.rowCount) return res.status(404).json({ error: "Lesson not found for your class." });
  res.json({ progress: result.rows[0] });
});

app.get("/api/school/videos", requireAuth, requireRole("school"), async (req, res) => {
  if (!(await hasActiveSubscription(req.user.id))) {
    return res.status(403).json({ error: "An active school subscription is required to watch lessons." });
  }
  const result = await pool.query(
    `SELECT v.id, v.title, v.description, v.video_url, v.thumbnail_url, v.duration_seconds,
            s.name AS subject, c.title AS chapter, t.title AS topic, s.class_level
     FROM videos v JOIN topics t ON t.id = v.topic_id
     JOIN chapters c ON c.id = t.chapter_id JOIN subjects s ON s.id = c.subject_id
     JOIN boards b ON b.id = s.board_id
     JOIN school_profiles p ON p.user_id = $1
     WHERE v.is_published = TRUE AND s.is_published = TRUE AND b.name = p.board
     ORDER BY s.class_level, s.name, v.created_at DESC`,
    [req.user.id],
  );
  res.json({ videos: result.rows });
});

app.get("/api/school/assessments", requireAuth, requireRole("school"), async (req, res) => {
  if (!(await hasActiveSubscription(req.user.id))) {
    return res.status(403).json({ error: "An active school subscription is required to view assessments." });
  }
  const result = await pool.query(
    `SELECT a.id, a.title, a.duration_minutes, s.name AS subject, s.class_level,
            COUNT(q.id)::int AS question_count
     FROM assessments a JOIN subjects s ON s.id = a.subject_id
     JOIN boards b ON b.id = s.board_id
     LEFT JOIN assessment_questions q ON q.assessment_id = a.id
     JOIN school_profiles p ON p.user_id = $1
     WHERE a.is_published = TRUE AND b.name = p.board
     GROUP BY a.id, s.name, s.class_level ORDER BY s.class_level, a.title`,
    [req.user.id],
  );
  res.json({ assessments: result.rows });
});

app.get("/api/school/performance", requireAuth, requireRole("school"), async (req, res) => {
  const result = await pool.query(
    `SELECT u.id, u.full_name, ss.class_label,
            COUNT(aa.id)::int AS attempts,
            COALESCE(ROUND(AVG(aa.score / NULLIF(aa.total_marks, 0) * 100), 1), 0) AS average_percentage
     FROM school_students ss JOIN users u ON u.id = ss.student_id
     LEFT JOIN assessment_attempts aa ON aa.student_id = u.id
     WHERE ss.school_id = $1
     GROUP BY u.id, u.full_name, ss.class_label ORDER BY u.full_name`,
    [req.user.id],
  );
  res.json({ students: result.rows });
});

app.get("/api/student/assessments", requireAuth, requireRole("student"), async (req, res) => {
  if (!(await hasActiveSubscription(req.user.id))) {
    return res.status(403).json({ error: "An active subscription is required to take assessments." });
  }
  const result = await pool.query(
    `SELECT a.id, a.title, a.duration_minutes, a.starts_at, a.ends_at,
            a.description, a.instructions, s.name AS subject,
            COUNT(q.id)::int AS question_count
     FROM assessments a JOIN subjects s ON s.id = a.subject_id
     JOIN boards b ON b.id = s.board_id
     LEFT JOIN assessment_questions q ON q.assessment_id = a.id
     JOIN student_profiles p ON p.user_id = $1
     WHERE a.is_published = TRUE
       AND (a.starts_at IS NULL OR a.starts_at <= NOW())
       AND (a.ends_at IS NULL OR a.ends_at >= NOW())
       AND b.name = p.board AND s.class_level = p.class_level
     GROUP BY a.id, s.name ORDER BY a.created_at DESC`,
    [req.user.id],
  );
  res.json({ assessments: result.rows });
});

app.get("/api/student/assessments/:id", requireAuth, requireRole("student"), async (req, res) => {
  if (!(await hasActiveSubscription(req.user.id))) {
    return res.status(403).json({ error: "An active subscription is required to take assessments." });
  }
  const result = await pool.query(
    `SELECT a.id, a.title, a.duration_minutes, s.name AS subject, s.class_level, b.name AS board,
            q.id AS question_id, q.prompt, q.choices, q.question_type, q.marks, q.sort_order
     FROM assessments a JOIN subjects s ON s.id = a.subject_id
     JOIN boards b ON b.id = s.board_id
     JOIN assessment_questions q ON q.assessment_id = a.id
     JOIN student_profiles p ON p.user_id = $2
     WHERE a.id = $1 AND a.is_published = TRUE
       AND (a.starts_at IS NULL OR a.starts_at <= NOW())
       AND (a.ends_at IS NULL OR a.ends_at >= NOW())
       AND b.name = p.board AND s.class_level = p.class_level
     ORDER BY q.sort_order, q.id`,
    [req.params.id, req.user.id],
  );
  if (!result.rowCount) return res.status(404).json({ error: "Assessment not found." });
  const existingSession = await pool.query(
    `SELECT id, started_at, expires_at
     FROM assessment_sessions
     WHERE assessment_id = $1 AND student_id = $2
       AND submitted_at IS NULL AND expires_at > NOW()
     ORDER BY started_at DESC LIMIT 1`,
    [req.params.id, req.user.id],
  );
  const sessionResult = existingSession.rowCount
    ? existingSession
    : await pool.query(
      `INSERT INTO assessment_sessions (assessment_id, student_id, expires_at)
       SELECT id, $2, NOW() + (duration_minutes * INTERVAL '1 minute')
       FROM assessments WHERE id = $1
       RETURNING id, started_at, expires_at`,
      [req.params.id, req.user.id],
    );
  const first = result.rows[0];
  const savedAnswers = await pool.query(
    `SELECT sa.question_id, sa.answer
     FROM student_answers sa
     WHERE sa.session_id = $1`,
    [sessionResult.rows[0].id],
  );
  res.json({
    assessment: {
      id: first.id,
      title: first.title,
      durationMinutes: first.duration_minutes,
      sessionId: sessionResult.rows[0].id,
      expiresAt: sessionResult.rows[0].expires_at,
      subject: first.subject,
      savedAnswers: Object.fromEntries(savedAnswers.rows.map((row) => [
        String(row.question_id),
        typeof row.answer === "object" && row.answer !== null
          ? row.answer
          : row.answer,
      ])),
      questions: result.rows.map((row) => ({
        id: row.question_id,
        prompt: row.prompt,
        choices: row.choices || (row.question_type === "true_false" ? ["True", "False"] : []),
        questionType: row.question_type,
        marks: row.marks,
      })),
    },
  });
});

app.post("/api/student/assessments/:id/answers", requireAuth, requireRole("student"), async (req, res) => {
  const input = validate(z.object({
    sessionId: z.coerce.number().int().positive(),
    questionId: z.coerce.number().int().positive(),
    answer: z.any(),
  }), req.body);
  const result = await pool.query(
    `INSERT INTO student_answers (session_id, question_id, answer)
     SELECT session.id, question.id, $4::jsonb
     FROM assessment_sessions session
     JOIN assessment_questions question ON question.assessment_id = session.assessment_id
     WHERE session.id = $1
       AND session.assessment_id = $2
       AND session.student_id = $3
       AND session.submitted_at IS NULL
       AND session.expires_at > NOW()
       AND question.id = $5
     ON CONFLICT (session_id, question_id) DO UPDATE
       SET answer = EXCLUDED.answer, updated_at = NOW()
     RETURNING updated_at`,
    [input.sessionId, req.params.id, req.user.id, JSON.stringify(input.answer), input.questionId],
  );
  if (!result.rowCount) return res.status(409).json({ error: "The assessment session is not active." });
  res.json({ saved: true, updatedAt: result.rows[0].updated_at });
});

app.post("/api/student/assessments/:id/attempts", requireAuth, requireRole("student"), async (req, res) => {
  if (!(await hasActiveSubscription(req.user.id))) {
    return res.status(403).json({ error: "An active subscription is required to submit assessments." });
  }
  const input = validate(z.object({
    sessionId: z.coerce.number().int().positive(),
    answers: z.record(z.string(), z.any()),
  }), req.body);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const assessment = await client.query(
      `SELECT a.id FROM assessments a
       JOIN subjects s ON s.id = a.subject_id JOIN boards b ON b.id = s.board_id
       JOIN student_profiles p ON p.user_id = $2
       WHERE a.id = $1 AND a.is_published = TRUE
         AND b.name = p.board AND s.class_level = p.class_level`,
      [req.params.id, req.user.id],
    );
    if (!assessment.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Assessment not found for your class." });
    }
    const activeSession = await client.query(
      `SELECT session.id, session.started_at, session.expires_at, session.submitted_at,
              assessment.duration_minutes
       FROM assessment_sessions session
       JOIN assessments assessment ON assessment.id = session.assessment_id
       WHERE session.id = $1 AND session.assessment_id = $2 AND session.student_id = $3
       FOR UPDATE OF session`,
      [input.sessionId, req.params.id, req.user.id],
    );
    if (!activeSession.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Assessment attempt was not found." });
    }
    if (activeSession.rows[0].submitted_at) {
      await client.query("ROLLBACK");
      return res.status(409).json({ error: "This assessment attempt has already been submitted." });
    }
    if (Date.now() > new Date(activeSession.rows[0].expires_at).getTime() + 15000) {
      await client.query("ROLLBACK");
      return res.status(410).json({ error: "The assessment time limit has expired." });
    }
    const questions = await client.query(
      `SELECT id, correct_choice, correct_answer_text, question_type, marks FROM assessment_questions
       WHERE assessment_id = $1 ORDER BY sort_order, id`,
      [req.params.id],
    );
    if (!questions.rowCount) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "This assessment has no questions." });
    }
    const total = questions.rows.reduce((sum, question) => sum + Number(question.marks), 0);
    const negativeMarksResult = await client.query(
      "SELECT negative_marks FROM assessments WHERE id = $1",
      [req.params.id],
    );
    const negativeMarks = Number(negativeMarksResult.rows[0]?.negative_marks || 0);
    const score = questions.rows.reduce((sum, question) => {
      if (!(question.id in input.answers)) return sum;
      const answer = input.answers[question.id];
      let correct = false;
      if (question.question_type === "multiple_select") {
        let correctIndexes = [];
        try { correctIndexes = JSON.parse(question.correct_answer_text || "[]"); } catch {}
        const selected = Array.isArray(answer) ? answer.map(Number).sort((a, b) => a - b) : [];
        correct = JSON.stringify(selected) === JSON.stringify(correctIndexes.map(Number).sort((a, b) => a - b));
      } else if (question.question_type === "short_answer") {
        correct = typeof answer === "string"
          && answer.trim().toLowerCase() === String(question.correct_answer_text || "").trim().toLowerCase();
      } else {
        correct = Number(answer) === question.correct_choice;
      }
      return correct ? sum + Number(question.marks) : sum - negativeMarks;
    }, 0);
    const elapsedSeconds = Math.min(
      activeSession.rows[0].duration_minutes * 60,
      Math.max(0, Math.floor((Date.now() - new Date(activeSession.rows[0].started_at).getTime()) / 1000)),
    );
    const saved = await client.query(
      `INSERT INTO assessment_attempts
         (session_id, assessment_id, student_id, answers, score, total_marks, time_taken_seconds)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, score, total_marks, submitted_at`,
      [input.sessionId, req.params.id, req.user.id, JSON.stringify(input.answers), score, total, elapsedSeconds],
    );
    await client.query("UPDATE assessment_sessions SET submitted_at = NOW() WHERE id = $1", [input.sessionId]);
    await client.query("COMMIT");
    res.status(201).json({ result: saved.rows[0], percentage: total ? Math.round((score / total) * 100) : 0 });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

app.get("/api/student/results", requireAuth, requireRole("student"), async (req, res) => {
  const result = await pool.query(
    `SELECT aa.id, a.title, s.name AS subject, aa.score, aa.total_marks,
            aa.submitted_at, aa.time_taken_seconds
     FROM assessment_attempts aa JOIN assessments a ON a.id = aa.assessment_id
     JOIN subjects s ON s.id = a.subject_id
     WHERE aa.student_id = $1 ORDER BY aa.submitted_at DESC`,
    [req.user.id],
  );
  res.json({ results: result.rows });
});

app.get("/api/student/progress", requireAuth, requireRole("student"), async (req, res) => {
  const [subjects, assessments] = await Promise.all([
    pool.query(
      `SELECT s.id, s.name,
              COUNT(DISTINCT v.id)::int AS total_videos,
              COUNT(DISTINCT vp.video_id)::int AS watched_videos,
              (COUNT(DISTINCT vp.video_id) FILTER (WHERE vp.completed))::int AS completed_videos
       FROM student_profiles p JOIN boards b ON b.name = p.board
       JOIN subjects s ON s.board_id = b.id AND s.class_level = p.class_level AND s.is_published = TRUE
       LEFT JOIN chapters c ON c.subject_id = s.id
       LEFT JOIN topics t ON t.chapter_id = c.id
       LEFT JOIN videos v ON v.topic_id = t.id AND v.is_published = TRUE
       LEFT JOIN video_progress vp ON vp.video_id = v.id AND vp.user_id = p.user_id
       WHERE p.user_id = $1
       GROUP BY s.id, s.name ORDER BY s.name`,
      [req.user.id],
    ),
    pool.query(
      `SELECT COUNT(*)::int AS attempts,
              COALESCE(ROUND(AVG(score / NULLIF(total_marks, 0) * 100), 1), 0) AS average_percentage
       FROM assessment_attempts WHERE student_id = $1`,
      [req.user.id],
    ),
  ]);
  res.json({ subjects: subjects.rows, assessments: assessments.rows[0] });
});

app.get("/api/student/subscription", requireAuth, requireRole("student"), async (req, res) => {
  const result = await pool.query(
    `SELECT p.name AS plan_name, sub.status, sub.starts_at, sub.expires_at, p.price_cents
     FROM subscriptions sub JOIN subscription_plans p ON p.id = sub.plan_id
     WHERE sub.user_id = $1 ORDER BY sub.created_at DESC LIMIT 1`,
    [req.user.id],
  );
  res.json({ subscription: result.rows[0] || null });
});

app.get("/api/school/subscription", requireAuth, requireRole("school"), async (req, res) => {
  const result = await pool.query(
    `SELECT p.name AS plan_name, sub.status, sub.starts_at, sub.expires_at, p.price_cents
     FROM subscriptions sub JOIN subscription_plans p ON p.id = sub.plan_id
     WHERE sub.user_id = $1 ORDER BY sub.created_at DESC LIMIT 1`,
    [req.user.id],
  );
  res.json({ subscription: result.rows[0] || null });
});

app.get("/api/admin/enquiries", requireAuth, requireRole("admin"), async (_req, res) => {
  const result = await pool.query(
    "SELECT id, name, organization, email, phone, message, created_at FROM enquiries ORDER BY created_at DESC LIMIT 100",
  );
  res.json({ enquiries: result.rows });
});

app.get("/api/admin/boards", requireAuth, requireRole("admin"), async (_req, res) => {
  const result = await pool.query("SELECT id, name, is_published FROM boards ORDER BY name");
  res.json({ boards: result.rows });
});

app.use("/api", (_req, res) => res.status(404).json({ error: "API endpoint not found." }));
app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return res.status(status).json({
      error: status === 413 ? "Uploaded files must be no larger than 500 MB." : "The uploaded files could not be processed.",
    });
  }
  if (error.code === "23505") {
    return res.status(409).json({ error: "That record already exists." });
  }
  const status = Number(error.status) || 500;
  if (status >= 500) console.error(error);
  return res.status(status).json({
    error: status === 500 ? "An unexpected server error occurred." : error.message,
  });
});

if (!process.env.VERCEL && existsSync(path.join(frontendDirectory, "index.html"))) {
  app.use(express.static(frontendDirectory));
  app.get(/.*/, (_req, res) => res.sendFile(path.join(frontendDirectory, "index.html")));
}

export default app;

if (!process.env.VERCEL) {
  const server = app.listen(port, () => console.log(`Learn Beyond Books API listening on http://localhost:${port}`));
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    });
  }
}
