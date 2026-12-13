import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_PATH = path.resolve(DATA_DIR, 'alokito_lalmonirhat.db');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    area TEXT NOT NULL DEFAULT 'লালমনিরহাট সদর',
    password_hash TEXT NOT NULL,
    recovery_question TEXT,
    recovery_hash TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash TEXT PRIMARY KEY,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS posts (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    media_type TEXT NOT NULL CHECK(media_type IN ('image', 'video')),
    media_url TEXT NOT NULL,
    author TEXT NOT NULL,
    area TEXT NOT NULL,
    description TEXT NOT NULL,
    likes INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'approved' CHECK(status IN ('pending', 'approved', 'rejected')),
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS post_likes (
    post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    liker_key TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (post_id, liker_key)
  );

  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    visitor_key TEXT,
    author TEXT NOT NULL,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id, created_at ASC);
  CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
  CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions(expires_at);
`);

function ensureSchemaMigrations() {
  const userCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  const userColNames = new Set(userCols.map((c) => c.name));
  if (!userColNames.has('recovery_question')) {
    db.exec('ALTER TABLE users ADD COLUMN recovery_question TEXT');
  }
  if (!userColNames.has('recovery_hash')) {
    db.exec('ALTER TABLE users ADD COLUMN recovery_hash TEXT');
  }

  const postCols = db.prepare('PRAGMA table_info(posts)').all() as Array<{ name: string }>;
  const postColNames = new Set(postCols.map((c) => c.name));
  if (!postColNames.has('status')) {
    db.exec("ALTER TABLE posts ADD COLUMN status TEXT NOT NULL DEFAULT 'approved'");
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_posts_status_created ON posts(status, created_at DESC)');
}

ensureSchemaMigrations();

const SEED_POSTS = [
  {
    id: 'post-teesta-sunset',
    title: 'তিস্তা নদীর গোধূলি বেলা ও মাঝিদের নৌকা',
    category: 'প্রকৃতি ও সংস্কৃতি',
    media_type: 'image',
    media_url: '/src/assets/images/gallery_teesta_sunset_1797152744933.jpg',
    author: 'রাশেদুল ইসলাম',
    area: 'হাতীবান্ধা',
    description:
      'পড়ন্ত বিকেলে তিস্তার শান্ত জলে সূর্যের সোনালি প্রতিফলন আর পাড়ে বাঁধা সারি সারি নৌকা—লালমনিরহাটের প্রকৃতির এক অনন্য দৃশ্য।',
    created_at: '2026-12-10T11:30:00.000Z',
    likes: 42,
    comments: [
      {
        id: 'cmt-seed-1',
        author: 'তানজিনা আক্তার',
        text: 'খুবই স্নিগ্ধ একটি ছবি! তিস্তা পাড়ে বিকেল কাটানোর স্মৃতি মনে পড়ে গেল।',
        created_at: '2026-12-10T14:15:00.000Z',
      },
      {
        id: 'cmt-seed-2',
        author: 'মাহমুদুল হাসান',
        text: 'আলো আর নদীর রঙটা অসাধারণ এসেছে।',
        created_at: '2026-12-11T08:40:00.000Z',
      },
    ],
  },
  {
    id: 'post-harano-masjid',
    title: 'পঞ্চগ্রামের ঐতিহাসিক মসজিদ ও সবুজ প্রাঙ্গণ',
    category: 'ছবি',
    media_type: 'image',
    media_url: '/src/assets/images/gallery_harano_masjid_1797152743705.jpg',
    author: 'ফারহানা ইয়াসমিন',
    area: 'পঞ্চগ্রাম, লালমনিরহাট সদর',
    description:
      'শতবর্ষী লাল ইটের স্থাপত্য আর চারপাশে ছায়াঘেরা আম-বটগাছ। ভোরের নরম রোদে ঐতিহ্যবাহী এই স্থাপনা যেন ইতিহাসের গল্প বলে।',
    created_at: '2026-12-09T06:20:00.000Z',
    likes: 58,
    comments: [
      {
        id: 'cmt-seed-3',
        author: 'আব্দুর রহমান',
        text: 'আমাদের জেলার গর্বের ঐতিহ্য। নতুন প্রজন্মের কাছে এসব স্থাপনা তুলে ধরা খুব জরুরি।',
        created_at: '2026-12-09T10:05:00.000Z',
      },
    ],
  },
  {
    id: 'post-tushbhandar-fair',
    title: 'তুষভান্ডারে গ্রামীণ মেলা ও মৃৎশিল্পের সমাহার',
    category: 'স্থানীয় অনুষ্ঠান',
    media_type: 'image',
    media_url: '/src/assets/images/gallery_tushbhandar_fair_1797152747099.jpg',
    author: 'সোহেল রানা',
    area: 'তুষভান্ডার, কালীগঞ্জ',
    description:
      'মাটির হাঁড়ি-পাতিল, বাঁশ-বেতের কাজ আর মানুষের প্রাণবন্ত উপস্থিতিতে মুখরিত তুষভান্ডারের ঐতিহ্যবাহী গ্রামীণ মেলা।',
    created_at: '2026-12-08T10:45:00.000Z',
    likes: 37,
    comments: [
      {
        id: 'cmt-seed-4',
        author: 'নুসরাত জাহান',
        text: 'মেলায় মাটির জিনিসপত্র দেখতে খুব ভালো লাগে। চমৎকার ফ্রেম!',
        created_at: '2026-12-08T16:20:00.000Z',
      },
    ],
  },
  {
    id: 'post-burimari-mustard',
    title: 'পাটগ্রামের কুয়াশাচ্ছন্ন সকালে হলুদ সরিষা ক্ষেত',
    category: 'প্রকৃতি ও সংস্কৃতি',
    media_type: 'image',
    media_url: '/src/assets/images/gallery_burimari_mustard_1797152747201.jpg',
    author: 'মেহেদী হাসান',
    area: 'পাটগ্রাম',
    description:
      'শীতের ভোরে দিগন্তজোড়া সরিষা ফুলের মাঠ আর মাঝ দিয়ে চলে যাওয়া মেঠোপথ। উত্তরের এই সৌন্দর্য যে কারও মন ভরিয়ে দেয়।',
    created_at: '2026-12-07T02:15:00.000Z',
    likes: 64,
    comments: [
      {
        id: 'cmt-seed-5',
        author: 'অতিথি',
        text: 'শীতের সকালে পাটগ্রামের দৃশ্য আসলেই মনোরম।',
        created_at: '2026-12-07T09:10:00.000Z',
      },
    ],
  },
  {
    id: 'post-railway-station',
    title: 'লালমনিরহাট রেলস্টেশনের শান্ত সকাল',
    category: 'ছবি',
    media_type: 'image',
    media_url: '/src/assets/images/gallery_railway_station_1797152748006.jpg',
    author: 'কামরুল আহসান',
    area: 'লালমনিরহাট সদর',
    description:
      'ব্রিটিশ আমলের লাল ইটের স্টেশন ভবন, ছায়াদানকারী শতবর্ষী গাছ আর সকালের ট্রেনের আগমন—লালমনিরহাট শহরের চিরচেনা ছবি।',
    created_at: '2026-12-06T03:00:00.000Z',
    likes: 51,
    comments: [],
  },
];

function seedInitialData() {
  const row = db.prepare('SELECT COUNT(*) as count FROM posts').get() as { count: number };
  if (row.count > 0) {
    return;
  }

  const insertPost = db.prepare(`
    INSERT INTO posts (id, user_id, title, category, media_type, media_url, author, area, description, likes, created_at)
    VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertComment = db.prepare(`
    INSERT INTO comments (id, post_id, user_id, visitor_key, author, text, created_at)
    VALUES (?, ?, NULL, NULL, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    for (const post of SEED_POSTS) {
      insertPost.run(
        post.id,
        post.title,
        post.category,
        post.media_type,
        post.media_url,
        post.author,
        post.area,
        post.description,
        post.likes,
        post.created_at,
      );
      for (const cmt of post.comments) {
        insertComment.run(cmt.id, post.id, cmt.author, cmt.text, cmt.created_at);
      }
    }
  });

  tx();
}

seedInitialData();
