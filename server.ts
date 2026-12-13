import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { db, UPLOADS_DIR } from './server/db.ts';

const PORT = Number(process.env.PORT) || 3000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

const ALLOWED_CATEGORIES = new Set([
  'ছবি',
  'ভিডিও',
  'স্থানীয় অনুষ্ঠান',
  'প্রকৃতি ও সংস্কৃতি',
]);

const MIME_TO_EXT: Record<string, { ext: string; mediaType: 'image' | 'video' }> = {
  'image/jpeg': { ext: '.jpg', mediaType: 'image' },
  'image/png': { ext: '.png', mediaType: 'image' },
  'image/webp': { ext: '.webp', mediaType: 'image' },
  'image/gif': { ext: '.gif', mediaType: 'image' },
  'video/mp4': { ext: '.mp4', mediaType: 'video' },
  'video/webm': { ext: '.webm', mediaType: 'video' },
  'video/quicktime': { ext: '.mov', mediaType: 'video' },
};

const SAFE_UPLOAD_FILENAME = /^[a-f0-9-]+\.(jpg|png|webp|gif|mp4|webm|mov)$/i;
const SAFE_VISITOR_ID = /^[a-zA-Z0-9_-]{8,64}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const RECOVERY_QUESTIONS = new Set([
  'আপনার প্রিয় স্কুলের নাম কী?',
  'আপনার জন্মস্থানের গ্রামের নাম কী?',
  'আপনার প্রিয় শিক্ষকের নাম কী?',
  'আপনার ছোটবেলার ডাকনাম কী?',
]);

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_ATTEMPTS = 8;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(bucketKey: string): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(bucketKey);
  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(bucketKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_ATTEMPTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function clearRateLimit(bucketKey: string) {
  rateLimitStore.delete(bucketKey);
}

const OWNER_EMAIL = (process.env.ADMIN_EMAIL || 'tunitv1997@gmail.com').trim().toLowerCase();

interface AuthUser {
  id: string;
  name: string;
  email: string;
  area: string;
  hasRecoveryQuestion: boolean;
  isOwner: boolean;
}

interface AuthedRequest extends Request {
  user?: AuthUser;
  sessionTokenHash?: string;
}

function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  return new Promise((resolve) => {
    const parts = storedHash.split(':');
    if (parts.length !== 2) {
      resolve(false);
      return;
    }
    const [salt, keyHex] = parts;
    const expected = Buffer.from(keyHex, 'hex');
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err || derivedKey.length !== expected.length) {
        resolve(false);
        return;
      }
      resolve(crypto.timingSafeEqual(derivedKey, expected));
    });
  });
}

function normalizeRecoveryAnswer(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').toLowerCase();
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function createSession(userId: string): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now);
  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
  ).run(tokenHash, userId, expiresAt, now);

  return rawToken;
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }
  const match = authHeader.match(/^Bearer\s+([a-f0-9]{64})$/i);
  return match ? match[1] : null;
}

function attachOptionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const rawToken = extractBearerToken(req);
  if (!rawToken) {
    next();
    return;
  }
  const tokenHash = hashToken(rawToken);
  const now = new Date().toISOString();

  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.area, u.recovery_hash, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .get(tokenHash) as
    | {
        id: string;
        name: string;
        email: string;
        area: string;
        recovery_hash: string | null;
        expires_at: string;
      }
    | undefined;

  if (row && row.expires_at > now) {
    req.user = {
      id: row.id,
      name: row.name,
      email: row.email,
      area: row.area,
      hasRecoveryQuestion: Boolean(row.recovery_hash),
      isOwner: row.email.toLowerCase() === OWNER_EMAIL,
    };
    req.sessionTokenHash = tokenHash;
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({
      error: 'ছবি বা ভিডিও আপলোড বা পরিচালনার জন্য আগে লগইন করুন।',
    });
    return;
  }
  next();
}

function getVisitorKey(req: Request): string | null {
  const raw = req.headers['x-visitor-id'];
  if (typeof raw === 'string' && SAFE_VISITOR_ID.test(raw)) {
    return `visitor:${raw}`;
  }
  return null;
}

function safeUnlinkUpload(mediaUrl: string) {
  if (!mediaUrl.startsWith('/uploads/')) {
    return;
  }
  const filename = mediaUrl.slice('/uploads/'.length);
  if (!SAFE_UPLOAD_FILENAME.test(filename)) {
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return;
  }
  fs.promises.unlink(resolved).catch(() => {});
}

const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const info = MIME_TO_EXT[file.mimetype];
    if (!info) {
      cb(new Error('UNSUPPORTED_MEDIA_TYPE'), '');
      return;
    }
    cb(null, `${crypto.randomUUID()}${info.ext}`);
  },
});

const uploadMiddleware = multer({
  storage: uploadStorage,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (MIME_TO_EXT[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('UNSUPPORTED_MEDIA_TYPE'));
    }
  },
});

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.use(attachOptionalAuth);

  // Safely serve uploaded media with strict filename and path confinement
  app.get('/uploads/:filename', (req, res) => {
    const { filename } = req.params;
    if (!SAFE_UPLOAD_FILENAME.test(filename)) {
      res.status(400).json({ error: 'অবৈধ ফাইল নাম।' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'ফাইল পাওয়া যায়নি।' });
      return;
    }
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(resolved);
  });

  // --- Auth API ---
  app.post('/api/auth/register', async (req, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const email =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const area =
        typeof req.body?.area === 'string' && req.body.area.trim()
          ? req.body.area.trim().slice(0, 60)
          : 'লালমনিরহাট সদর';
      const recoveryQuestion =
        typeof req.body?.recoveryQuestion === 'string' ? req.body.recoveryQuestion.trim() : '';
      const recoveryAnswerRaw =
        typeof req.body?.recoveryAnswer === 'string' ? req.body.recoveryAnswer : '';
      const normalizedAnswer = normalizeRecoveryAnswer(recoveryAnswerRaw);

      if (name.length < 2 || name.length > 60) {
        res.status(400).json({ error: 'আপনার নাম কমপক্ষে ২ অক্ষরের হতে হবে।' });
        return;
      }
      if (!EMAIL_REGEX.test(email) || email.length > 120) {
        res.status(400).json({ error: 'সঠিক ইমেইল ঠিকানা লিখুন।' });
        return;
      }
      if (password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
        return;
      }
      if (!RECOVERY_QUESTIONS.has(recoveryQuestion)) {
        res.status(400).json({ error: 'অনুগ্রহ করে একটি নিরাপত্তা প্রশ্ন নির্বাচন করুন।' });
        return;
      }
      if (normalizedAnswer.length < 2 || normalizedAnswer.length > 100) {
        res.status(400).json({
          error: 'পাসওয়ার্ড পুনরুদ্ধারের জন্য নিরাপত্তা উত্তর কমপক্ষে ২ অক্ষরের হতে হবে।',
        });
        return;
      }

      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) {
        res.status(409).json({
          error: 'এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট তৈরি করা আছে। অনুগ্রহ করে লগইন করুন।',
        });
        return;
      }

      const userId = `usr-${crypto.randomUUID()}`;
      const passwordHash = await hashPassword(password);
      const recoveryHash = await hashPassword(normalizedAnswer);
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO users (id, name, email, area, password_hash, recovery_question, recovery_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(userId, name, email, area, passwordHash, recoveryQuestion, recoveryHash, now);

      const token = createSession(userId);
      res.status(201).json({
        token,
        user: {
          id: userId,
          name,
          email,
          area,
          hasRecoveryQuestion: true,
          isOwner: email === OWNER_EMAIL,
        },
      });
    } catch {
      res.status(500).json({ error: 'অ্যাকাউন্ট তৈরি করতে সমস্যা হয়েছে।' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const email =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !password) {
        res.status(400).json({ error: 'ইমেইল এবং পাসওয়ার্ড দিন।' });
        return;
      }

      const limitKey = `login:${req.ip}:${email}`;
      if (!checkRateLimit(limitKey)) {
        res.status(429).json({
          error: 'অনেকবার ভুল চেষ্টা করা হয়েছে। অনুগ্রহ করে ১৫ মিনিট পর আবার চেষ্টা করুন।',
        });
        return;
      }

      const row = db
        .prepare(
          'SELECT id, name, email, area, password_hash, recovery_hash FROM users WHERE email = ?',
        )
        .get(email) as
        | {
            id: string;
            name: string;
            email: string;
            area: string;
            password_hash: string;
            recovery_hash: string | null;
          }
        | undefined;

      if (!row) {
        res.status(401).json({ error: 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।' });
        return;
      }

      const valid = await verifyPassword(password, row.password_hash);
      if (!valid) {
        res.status(401).json({ error: 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।' });
        return;
      }

      clearRateLimit(limitKey);
      const token = createSession(row.id);
      res.json({
        token,
        user: {
          id: row.id,
          name: row.name,
          email: row.email,
          area: row.area,
          hasRecoveryQuestion: Boolean(row.recovery_hash),
          isOwner: row.email.toLowerCase() === OWNER_EMAIL,
        },
      });
    } catch {
      res.status(500).json({ error: 'লগইন করতে সমস্যা হয়েছে।' });
    }
  });

  // Set or update security recovery question for logged-in user
  app.post('/api/auth/recovery-setup', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const recoveryQuestion =
        typeof req.body?.recoveryQuestion === 'string' ? req.body.recoveryQuestion.trim() : '';
      const recoveryAnswerRaw =
        typeof req.body?.recoveryAnswer === 'string' ? req.body.recoveryAnswer : '';
      const normalizedAnswer = normalizeRecoveryAnswer(recoveryAnswerRaw);

      if (!RECOVERY_QUESTIONS.has(recoveryQuestion)) {
        res.status(400).json({ error: 'সঠিক নিরাপত্তা প্রশ্ন নির্বাচন করুন।' });
        return;
      }
      if (normalizedAnswer.length < 2 || normalizedAnswer.length > 100) {
        res.status(400).json({ error: 'নিরাপত্তা উত্তর কমপক্ষে ২ অক্ষরের হতে হবে।' });
        return;
      }

      const recoveryHash = await hashPassword(normalizedAnswer);
      db.prepare('UPDATE users SET recovery_question = ?, recovery_hash = ? WHERE id = ?').run(
        recoveryQuestion,
        recoveryHash,
        req.user!.id,
      );

      res.json({
        user: {
          ...req.user!,
          hasRecoveryQuestion: true,
        },
      });
    } catch {
      res.status(500).json({ error: 'নিরাপত্তা প্রশ্ন সংরক্ষণ করতে সমস্যা হয়েছে।' });
    }
  });

  // Forgot Password Step 1: Fetch account's configured security question
  app.post('/api/auth/forgot/question', (req, res) => {
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

    if (!EMAIL_REGEX.test(email) || email.length > 120) {
      res.status(400).json({ error: 'সঠিক ইমেইল ঠিকানা লিখুন।' });
      return;
    }

    const limitKey = `forgot-q:${req.ip}`;
    if (!checkRateLimit(limitKey)) {
      res.status(429).json({
        error: 'অনেকবার অনুরোধ পাঠানো হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর চেষ্টা করুন।',
      });
      return;
    }

    const row = db
      .prepare('SELECT recovery_question, recovery_hash FROM users WHERE email = ?')
      .get(email) as
      | { recovery_question: string | null; recovery_hash: string | null }
      | undefined;

    if (!row) {
      res.status(404).json({ error: 'এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি।' });
      return;
    }

    if (!row.recovery_question || !row.recovery_hash) {
      res.status(400).json({
        error:
          'এই পুরনো অ্যাকাউন্টে নিরাপত্তা প্রশ্ন যুক্ত করা নেই। অনুগ্রহ করে নতুন অ্যাকাউন্ট তৈরি করুন।',
      });
      return;
    }

    res.json({ recoveryQuestion: row.recovery_question });
  });

  // Forgot Password Step 2: Verify security answer & set new password (revoking old sessions)
  app.post('/api/auth/forgot/reset', async (req, res) => {
    try {
      const email =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const recoveryAnswerRaw =
        typeof req.body?.recoveryAnswer === 'string' ? req.body.recoveryAnswer : '';
      const newPassword =
        typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
      const normalizedAnswer = normalizeRecoveryAnswer(recoveryAnswerRaw);

      if (!EMAIL_REGEX.test(email)) {
        res.status(400).json({ error: 'সঠিক ইমেইল ঠিকানা দিন।' });
        return;
      }
      if (normalizedAnswer.length < 2) {
        res.status(400).json({ error: 'আপনার নিরাপত্তা প্রশ্নের উত্তর লিখুন।' });
        return;
      }
      if (newPassword.length < 6 || newPassword.length > 128) {
        res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
        return;
      }

      const limitKey = `forgot-reset:${req.ip}:${email}`;
      if (!checkRateLimit(limitKey)) {
        res.status(429).json({
          error: 'অনেকবার ভুল উত্তর দেওয়া হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।',
        });
        return;
      }

      const row = db
        .prepare('SELECT id, recovery_hash FROM users WHERE email = ?')
        .get(email) as { id: string; recovery_hash: string | null } | undefined;

      if (!row || !row.recovery_hash) {
        res.status(401).json({ error: 'ইমেইল বা নিরাপত্তা উত্তর সঠিক নয়।' });
        return;
      }

      const answerValid = await verifyPassword(normalizedAnswer, row.recovery_hash);
      if (!answerValid) {
        res.status(401).json({ error: 'নিরাপত্তা প্রশ্নের উত্তর সঠিক নয়।' });
        return;
      }

      const newPasswordHash = await hashPassword(newPassword);
      const tx = db.transaction(() => {
        db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
          newPasswordHash,
          row.id,
        );
        // Revoke all previous sessions after password change
        db.prepare('DELETE FROM sessions WHERE user_id = ?').run(row.id);
      });
      tx();

      clearRateLimit(limitKey);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'পাসওয়ার্ড পরিবর্তন করতে সমস্যা হয়েছে।' });
    }
  });

  app.get('/api/auth/me', (req: AuthedRequest, res) => {
    if (!req.user) {
      res.status(401).json({ error: 'লগইন করা নেই।' });
      return;
    }
    res.json({ user: req.user });
  });

  app.post('/api/auth/logout', (req: AuthedRequest, res) => {
    if (req.sessionTokenHash) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.sessionTokenHash);
    }
    res.json({ ok: true });
  });

  // --- Gallery Posts API (Public approved posts only) ---
  app.get('/api/posts', (req: AuthedRequest, res) => {
    try {
      const likerKey = req.user ? `user:${req.user.id}` : getVisitorKey(req);

      const postRows = db
        .prepare(
          `SELECT id, user_id, title, category, media_type, media_url, author, area, description, likes, status, created_at
           FROM posts
           WHERE status = 'approved'
           ORDER BY created_at DESC`,
        )
        .all() as Array<{
        id: string;
        user_id: string | null;
        title: string;
        category: string;
        media_type: 'image' | 'video';
        media_url: string;
        author: string;
        area: string;
        description: string;
        likes: number;
        status: 'pending' | 'approved' | 'rejected';
        created_at: string;
      }>;

      const likedPostIds = new Set<string>();
      if (likerKey) {
        const likeRows = db
          .prepare('SELECT post_id FROM post_likes WHERE liker_key = ?')
          .all(likerKey) as Array<{ post_id: string }>;
        for (const r of likeRows) {
          likedPostIds.add(r.post_id);
        }
      }

      const commentRows = db
        .prepare(
          `SELECT c.id, c.post_id, c.user_id, c.visitor_key, c.author, c.text, c.created_at
           FROM comments c
           JOIN posts p ON p.id = c.post_id
           WHERE p.status = 'approved'
           ORDER BY c.created_at ASC`,
        )
        .all() as Array<{
        id: string;
        post_id: string;
        user_id: string | null;
        visitor_key: string | null;
        author: string;
        text: string;
        created_at: string;
      }>;

      const postOwnerById = new Map<string, string | null>();
      for (const p of postRows) {
        postOwnerById.set(p.id, p.user_id);
      }

      const visitorKey = getVisitorKey(req);
      const commentsByPost = new Map<
        string,
        Array<{
          id: string;
          author: string;
          text: string;
          createdAt: string;
          canDelete: boolean;
        }>
      >();

      for (const c of commentRows) {
        const postOwnerId = postOwnerById.get(c.post_id) ?? null;
        const canDelete = Boolean(
          (req.user && (c.user_id === req.user.id || postOwnerId === req.user.id)) ||
            (visitorKey && c.visitor_key === visitorKey),
        );
        const list = commentsByPost.get(c.post_id) ?? [];
        list.push({
          id: c.id,
          author: c.author,
          text: c.text,
          createdAt: c.created_at,
          canDelete,
        });
        commentsByPost.set(c.post_id, list);
      }

      const formatted = postRows.map((p) => ({
        id: p.id,
        title: p.title,
        category: p.category,
        mediaType: p.media_type,
        mediaUrl: p.media_url,
        author: p.author,
        area: p.area,
        description: p.description,
        createdAt: p.created_at,
        likes: p.likes,
        status: p.status,
        isLiked: likedPostIds.has(p.id),
        comments: commentsByPost.get(p.id) ?? [],
        canDelete: Boolean(req.user && p.user_id === req.user.id),
      }));

      res.json({ posts: formatted });
    } catch {
      res.status(500).json({ error: 'গ্যালারি লোড করতে সমস্যা হয়েছে।' });
    }
  });

  // Upload post (Strictly requires logged-in user; starts as 'pending' awaiting admin approval)
  app.post('/api/posts', requireAuth, (req: AuthedRequest, res) => {
    uploadMiddleware.single('media')(req, res, (uploadErr) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({ error: 'ফাইলের আকার ৫০ এমবির বেশি হতে পারবে না।' });
          return;
        }
        if (uploadErr instanceof Error && uploadErr.message === 'UNSUPPORTED_MEDIA_TYPE') {
          res.status(400).json({
            error: 'শুধুমাত্র JPG, PNG, WebP, GIF ছবি অথবা MP4, WebM, MOV ভিডিও আপলোড করা যাবে।',
          });
          return;
        }
        res.status(400).json({ error: 'ফাইল আপলোড করতে সমস্যা হয়েছে।' });
        return;
      }

      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'অনুগ্রহ করে একটি ছবি বা ভিডিও ফাইল নির্বাচন করুন।' });
        return;
      }

      const cleanupUploadedFile = () => {
        fs.promises.unlink(file.path).catch(() => {});
      };

      const mediaInfo = MIME_TO_EXT[file.mimetype];
      if (!mediaInfo) {
        cleanupUploadedFile();
        res.status(400).json({ error: 'অসমর্থিত ফাইল ফরম্যাট।' });
        return;
      }

      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
      const area = typeof req.body?.area === 'string' ? req.body.area.trim() : '';
      const rawDescription =
        typeof req.body?.description === 'string' ? req.body.description.trim() : '';

      if (!title || title.length > 120) {
        cleanupUploadedFile();
        res.status(400).json({ error: 'সঠিক শিরোনাম লিখুন (সর্বোচ্চ ১২০ অক্ষর)।' });
        return;
      }
      if (!ALLOWED_CATEGORIES.has(category)) {
        cleanupUploadedFile();
        res.status(400).json({ error: 'সঠিক ক্যাটাগরি নির্বাচন করুন।' });
        return;
      }
      if (!area || area.length > 60) {
        cleanupUploadedFile();
        res.status(400).json({ error: 'লালমনিরহাটের এলাকার নাম উল্লেখ করুন।' });
        return;
      }

      const description =
        rawDescription.slice(0, 400) ||
        `${area} এলাকা থেকে শেয়ার করা লালমনিরহাটের একটি সুন্দর মুহূর্ত।`;

      const postId = `post-${crypto.randomUUID()}`;
      const mediaUrl = `/uploads/${file.filename}`;
      const createdAt = new Date().toISOString();
      const user = req.user!;

      try {
        db.prepare(
          `INSERT INTO posts (id, user_id, title, category, media_type, media_url, author, area, description, likes, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'pending', ?)`,
        ).run(
          postId,
          user.id,
          title,
          category,
          mediaInfo.mediaType,
          mediaUrl,
          user.name,
          area,
          description,
          createdAt,
        );

        res.status(201).json({
          pendingApproval: true,
          message:
            'আপনার ছবি/ভিডিওটি সফলভাবে জমা দেওয়া হয়েছে! অ্যাডমিন অনুমোদন (পারমিশন) দেওয়ার পর এটি গ্যালারিতে প্রকাশিত হবে।',
          post: {
            id: postId,
            title,
            category,
            mediaType: mediaInfo.mediaType,
            mediaUrl,
            author: user.name,
            area,
            description,
            createdAt,
            likes: 0,
            status: 'pending',
            isLiked: false,
            comments: [],
            canDelete: true,
          },
        });
      } catch {
        cleanupUploadedFile();
        res.status(500).json({ error: 'পোস্ট সংরক্ষণ করতে সমস্যা হয়েছে।' });
      }
    });
  });

  // Delete own post (Strictly requires authenticated owner)
  app.delete('/api/posts/:id', requireAuth, (req: AuthedRequest, res) => {
    const postId = req.params.id;
    const post = db
      .prepare('SELECT id, user_id, media_url FROM posts WHERE id = ?')
      .get(postId) as { id: string; user_id: string | null; media_url: string } | undefined;

    if (!post) {
      res.status(404).json({ error: 'পোস্ট পাওয়া যায়নি।' });
      return;
    }
    if (post.user_id !== req.user!.id) {
      res.status(403).json({ error: 'আপনি শুধুমাত্র নিজের আপলোড করা পোস্ট মুছতে পারবেন।' });
      return;
    }

    db.prepare('DELETE FROM posts WHERE id = ?').run(postId);
    safeUnlinkUpload(post.media_url);
    res.json({ ok: true });
  });

  // Toggle Like (approved posts only)
  app.post('/api/posts/:id/like', (req: AuthedRequest, res) => {
    const postId = req.params.id;
    const likerKey = req.user ? `user:${req.user.id}` : getVisitorKey(req);

    if (!likerKey) {
      res.status(400).json({ error: 'লাইক দেওয়ার জন্য সেশন শনাক্ত করা যায়নি।' });
      return;
    }

    const exists = db
      .prepare("SELECT id, likes FROM posts WHERE id = ? AND status = 'approved'")
      .get(postId) as { id: string; likes: number } | undefined;
    if (!exists) {
      res.status(404).json({ error: 'পোস্ট পাওয়া যায়নি।' });
      return;
    }

    const tx = db.transaction(() => {
      const existingLike = db
        .prepare('SELECT 1 FROM post_likes WHERE post_id = ? AND liker_key = ?')
        .get(postId, likerKey);

      if (existingLike) {
        db.prepare('DELETE FROM post_likes WHERE post_id = ? AND liker_key = ?').run(
          postId,
          likerKey,
        );
        db.prepare('UPDATE posts SET likes = MAX(0, likes - 1) WHERE id = ?').run(postId);
        const updated = db.prepare('SELECT likes FROM posts WHERE id = ?').get(postId) as {
          likes: number;
        };
        return { likes: updated.likes, isLiked: false };
      }

      db.prepare(
        'INSERT INTO post_likes (post_id, liker_key, created_at) VALUES (?, ?, ?)',
      ).run(postId, likerKey, new Date().toISOString());
      db.prepare('UPDATE posts SET likes = likes + 1 WHERE id = ?').run(postId);
      const updated = db.prepare('SELECT likes FROM posts WHERE id = ?').get(postId) as {
        likes: number;
      };
      return { likes: updated.likes, isLiked: true };
    });

    const result = tx();
    res.json(result);
  });

  // Add Comment (approved posts only)
  app.post('/api/posts/:id/comments', (req: AuthedRequest, res) => {
    const postId = req.params.id;
    const postExists = db
      .prepare("SELECT id FROM posts WHERE id = ? AND status = 'approved'")
      .get(postId);
    if (!postExists) {
      res.status(404).json({ error: 'পোস্ট পাওয়া যায়নি।' });
      return;
    }

    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text || text.length > 300) {
      res.status(400).json({ error: 'অনুগ্রহ করে ১ থেকে ৩০০ অক্ষরের মধ্যে মন্তব্য লিখুন।' });
      return;
    }

    const rawAuthor = typeof req.body?.author === 'string' ? req.body.author.trim() : '';
    const author = req.user ? req.user.name : rawAuthor.slice(0, 50) || 'অতিথি';

    const commentId = `cmt-${crypto.randomUUID()}`;
    const createdAt = new Date().toISOString();
    const visitorKey = req.user ? null : getVisitorKey(req);

    db.prepare(
      `INSERT INTO comments (id, post_id, user_id, visitor_key, author, text, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(commentId, postId, req.user?.id ?? null, visitorKey, author, text, createdAt);

    res.status(201).json({
      comment: {
        id: commentId,
        author,
        text,
        createdAt,
        canDelete: true,
      },
    });
  });

  // Delete Comment (only comment author, post owner, or matching guest visitor)
  app.delete('/api/posts/:id/comments/:commentId', (req: AuthedRequest, res) => {
    const { id: postId, commentId } = req.params;
    const comment = db
      .prepare('SELECT id, post_id, user_id, visitor_key FROM comments WHERE id = ? AND post_id = ?')
      .get(commentId, postId) as
      | {
          id: string;
          post_id: string;
          user_id: string | null;
          visitor_key: string | null;
        }
      | undefined;

    if (!comment) {
      res.status(404).json({ error: 'কমেন্ট পাওয়া যায়নি।' });
      return;
    }

    const post = db.prepare('SELECT user_id FROM posts WHERE id = ?').get(postId) as
      | { user_id: string | null }
      | undefined;

    const visitorKey = getVisitorKey(req);
    const allowed = Boolean(
      (req.user &&
        (comment.user_id === req.user.id || (post && post.user_id === req.user.id))) ||
        (visitorKey && comment.visitor_key === visitorKey),
    );

    if (!allowed) {
      res.status(403).json({ error: 'আপনি শুধুমাত্র নিজের কমেন্ট মুছতে পারবেন।' });
      return;
    }

    db.prepare('DELETE FROM comments WHERE id = ?').run(commentId);
    res.json({ ok: true });
  });

  // --- Admin Dashboard Auth & Moderation API ---
  const getEnvAdminPasscode = () => (process.env.ADMIN_PASSCODE || '').trim();

  const getStoredAdminHash = (): string | null => {
    const row = db
      .prepare("SELECT value FROM app_settings WHERE key = 'admin_passcode_hash'")
      .get() as { value: string } | undefined;
    return row?.value ?? null;
  };

  const createAdminSession = (): string => {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
    db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(now);
    db.prepare(
      'INSERT INTO admin_sessions (token_hash, expires_at, created_at) VALUES (?, ?, ?)',
    ).run(tokenHash, expiresAt, now);
    return rawToken;
  };

  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    const rawToken = extractBearerToken(req);
    if (!rawToken) {
      res.status(401).json({ error: 'অ্যাডমিন অনুমোদন প্রয়োজন।' });
      return;
    }
    const tokenHash = hashToken(rawToken);
    const now = new Date().toISOString();
    const session = db
      .prepare('SELECT token_hash, expires_at FROM admin_sessions WHERE token_hash = ?')
      .get(tokenHash) as { token_hash: string; expires_at: string } | undefined;

    if (!session || session.expires_at <= now) {
      res.status(401).json({ error: 'অ্যাডমিন সেশনের মেয়াদ শেষ হয়েছে। আবার লগইন করুন।' });
      return;
    }
    next();
  };

  app.get('/api/admin/status', (_req, res) => {
    const viaEnv = getEnvAdminPasscode().length > 0;
    const configured = viaEnv || Boolean(getStoredAdminHash());
    res.json({ configured, viaEnv });
  });

  // One-time atomic first-run admin setup (locked once claimed or when ADMIN_PASSCODE env is set)
  app.post('/api/admin/setup', async (req, res) => {
    try {
      if (getEnvAdminPasscode().length > 0) {
        res.status(409).json({ error: 'অ্যাডমিন পাসওয়ার্ড ইতিমধ্যে সার্ভার থেকে নির্ধারিত আছে।' });
        return;
      }

      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'অ্যাডমিন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
        return;
      }

      const passwordHash = await hashPassword(password);
      const now = new Date().toISOString();

      const claimed = db.transaction(() => {
        const existing = db
          .prepare("SELECT value FROM app_settings WHERE key = 'admin_passcode_hash'")
          .get();
        if (existing) {
          return false;
        }
        db.prepare(
          "INSERT INTO app_settings (key, value, updated_at) VALUES ('admin_passcode_hash', ?, ?)",
        ).run(passwordHash, now);
        return true;
      })();

      if (!claimed) {
        res.status(409).json({
          error: 'অ্যাডমিন পাসওয়ার্ড ইতিমধ্যে সেট করা আছে। অনুগ্রহ করে লগইন করুন।',
        });
        return;
      }

      const token = createAdminSession();
      res.status(201).json({ token });
    } catch {
      res.status(500).json({ error: 'অ্যাডমিন পাসওয়ার্ড সেট করতে সমস্যা হয়েছে।' });
    }
  });

  app.post('/api/admin/login', async (req, res) => {
    try {
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!password) {
        res.status(400).json({ error: 'অ্যাডমিন পাসওয়ার্ড লিখুন।' });
        return;
      }

      const limitKey = `admin-login:${req.ip}`;
      if (!checkRateLimit(limitKey)) {
        res.status(429).json({
          error: 'অনেকবার ভুল অ্যাডমিন পাসওয়ার্ড দেওয়া হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।',
        });
        return;
      }

      const envPasscode = getEnvAdminPasscode();
      let isValid = false;

      if (envPasscode.length > 0) {
        // Timing-safe SHA-256 comparison against env passcode
        const expectedDigest = crypto.createHash('sha256').update(envPasscode).digest();
        const providedDigest = crypto.createHash('sha256').update(password).digest();
        isValid = crypto.timingSafeEqual(expectedDigest, providedDigest);
      } else {
        const storedHash = getStoredAdminHash();
        if (!storedHash) {
          res.status(400).json({ error: 'প্রথমে অ্যাডমিন পাসওয়ার্ড সেটআপ করুন।' });
          return;
        }
        isValid = await verifyPassword(password, storedHash);
      }

      if (!isValid) {
        res.status(401).json({ error: 'অ্যাডমিন পাসওয়ার্ড সঠিক নয়।' });
        return;
      }

      clearRateLimit(limitKey);
      const token = createAdminSession();
      res.json({ token });
    } catch {
      res.status(500).json({ error: 'অ্যাডমিন লগইন করতে সমস্যা হয়েছে।' });
    }
  });

  app.post('/api/admin/logout', (req, res) => {
    const rawToken = extractBearerToken(req);
    if (rawToken) {
      db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(hashToken(rawToken));
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/posts', requireAdmin, (_req, res) => {
    try {
      const postRows = db
        .prepare(
          `SELECT id, user_id, title, category, media_type, media_url, author, area, description, likes, status, created_at
           FROM posts
           ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, created_at DESC`,
        )
        .all() as Array<{
        id: string;
        user_id: string | null;
        title: string;
        category: string;
        media_type: 'image' | 'video';
        media_url: string;
        author: string;
        area: string;
        description: string;
        likes: number;
        status: 'pending' | 'approved' | 'rejected';
        created_at: string;
      }>;

      const commentRows = db
        .prepare(
          'SELECT id, post_id, author, text, created_at FROM comments ORDER BY created_at ASC',
        )
        .all() as Array<{
        id: string;
        post_id: string;
        author: string;
        text: string;
        created_at: string;
      }>;

      const commentsByPost = new Map<
        string,
        Array<{ id: string; author: string; text: string; createdAt: string }>
      >();
      for (const c of commentRows) {
        const list = commentsByPost.get(c.post_id) ?? [];
        list.push({ id: c.id, author: c.author, text: c.text, createdAt: c.created_at });
        commentsByPost.set(c.post_id, list);
      }

      const userCountRow = db.prepare('SELECT COUNT(*) as count FROM users').get() as {
        count: number;
      };

      let pendingCount = 0;
      let approvedCount = 0;
      let rejectedCount = 0;
      for (const p of postRows) {
        if (p.status === 'pending') pendingCount += 1;
        else if (p.status === 'approved') approvedCount += 1;
        else rejectedCount += 1;
      }

      res.json({
        stats: {
          pendingCount,
          approvedCount,
          rejectedCount,
          totalUsers: userCountRow.count,
          totalComments: commentRows.length,
        },
        posts: postRows.map((p) => ({
          id: p.id,
          title: p.title,
          category: p.category,
          mediaType: p.media_type,
          mediaUrl: p.media_url,
          author: p.author,
          area: p.area,
          description: p.description,
          createdAt: p.created_at,
          likes: p.likes,
          status: p.status,
          comments: commentsByPost.get(p.id) ?? [],
        })),
      });
    } catch {
      res.status(500).json({ error: 'ড্যাশবোর্ডের তথ্য লোড করতে সমস্যা হয়েছে।' });
    }
  });

  app.patch('/api/admin/posts/:id/status', requireAdmin, (req, res) => {
    const postId = req.params.id;
    const status = typeof req.body?.status === 'string' ? req.body.status : '';
    if (status !== 'approved' && status !== 'pending' && status !== 'rejected') {
      res.status(400).json({ error: 'অবৈধ স্ট্যাটাস।' });
      return;
    }

    const result = db.prepare('UPDATE posts SET status = ? WHERE id = ?').run(status, postId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'পোস্ট পাওয়া যায়নি।' });
      return;
    }
    res.json({ ok: true, status });
  });

  app.delete('/api/admin/posts/:id', requireAdmin, (req, res) => {
    const postId = req.params.id;
    const post = db
      .prepare('SELECT id, media_url FROM posts WHERE id = ?')
      .get(postId) as { id: string; media_url: string } | undefined;

    if (!post) {
      res.status(404).json({ error: 'পোস্ট পাওয়া যায়নি।' });
      return;
    }

    db.prepare('DELETE FROM posts WHERE id = ?').run(postId);
    safeUnlinkUpload(post.media_url);
    res.json({ ok: true });
  });

  app.delete('/api/admin/posts/:id/comments/:commentId', requireAdmin, (req, res) => {
    const { id: postId, commentId } = req.params;
    const result = db
      .prepare('DELETE FROM comments WHERE id = ? AND post_id = ?')
      .run(commentId, postId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'কমেন্ট পাওয়া যায়নি।' });
      return;
    }
    res.json({ ok: true });
  });

  // Mount Vite dev middleware or static production dist
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/|\/uploads\/).*/, (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Alokito Lalmonirhat server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
