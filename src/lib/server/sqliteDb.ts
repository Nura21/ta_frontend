import crypto from "node:crypto";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const globalForSqlite = globalThis as unknown as {
  __digitalBookDb?: DatabaseSync;
};

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function getSqlitePath(): string {
  if (process.env.SQLITE_DB_PATH) {
    return process.env.SQLITE_DB_PATH;
  }
  return path.join(os.tmpdir(), "digital_book_catalog.sqlite");
}

function initializeSchemaAndSeed(db: DatabaseSync): void {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS ta_mtr_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL DEFAULT 'editor',
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ta_mtr_authors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      bio TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ta_mtr_publishers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ta_trs_books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      isbn TEXT NOT NULL UNIQUE,
      published_year INTEGER NOT NULL,
      description TEXT,
      author_id INTEGER NOT NULL,
      publisher_id INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (author_id) REFERENCES ta_mtr_authors(id) ON DELETE RESTRICT,
      FOREIGN KEY (publisher_id) REFERENCES ta_mtr_publishers(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS ta_trs_revoked_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      jti TEXT NOT NULL UNIQUE,
      revoked_at TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();

  // Seed default Admin & Editor accounts if table is empty
  const userCount = db
    .prepare("SELECT COUNT(*) as count FROM ta_mtr_users")
    .get() as { count: number };

  if (userCount.count === 0) {
    const insertUser = db.prepare(
      `INSERT INTO ta_mtr_users (name, email, role, password_hash, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    insertUser.run(
      "Admin",
      "admin@catalog.test",
      "admin",
      hashPassword("Password123!"),
      now,
      now
    );
    insertUser.run(
      "Editor",
      "editor@catalog.test",
      "editor",
      hashPassword("Password123!"),
      now,
      now
    );
  }

  // Seed default Authors, Publishers, and Books if empty
  const authorCount = db
    .prepare("SELECT COUNT(*) as count FROM ta_mtr_authors")
    .get() as { count: number };

  if (authorCount.count === 0) {
    const insertAuthor = db.prepare(
      `INSERT INTO ta_mtr_authors (name, bio, created_at, updated_at) VALUES (?, ?, ?, ?)`
    );
    const a1 = Number(
      insertAuthor.run(
        "Elena Vance",
        "Speculative fiction & digital folklore",
        now,
        now
      ).lastInsertRowid
    );
    const a2 = Number(
      insertAuthor.run(
        "Marcus Thorne",
        "Systems architecture & engineering",
        now,
        now
      ).lastInsertRowid
    );
    const a3 = Number(
      insertAuthor.run(
        "Nadia Kusuma",
        "Human-computer interaction & calm interface craft",
        now,
        now
      ).lastInsertRowid
    );
    const a4 = Number(
      insertAuthor.run(
        "Julian Mercer",
        "Distributed ledgers & archival cryptography",
        now,
        now
      ).lastInsertRowid
    );

    const insertPublisher = db.prepare(
      `INSERT INTO ta_mtr_publishers (name, address, created_at, updated_at) VALUES (?, ?, ?, ?)`
    );
    const p1 = Number(
      insertPublisher.run("Obsidian Press", "Jakarta, Indonesia", now, now)
        .lastInsertRowid
    );
    const p2 = Number(
      insertPublisher.run("Azure Ink Publishing", "Singapore", now, now)
        .lastInsertRowid
    );
    const p3 = Number(
      insertPublisher.run("Lumina Books", "London, UK", now, now)
        .lastInsertRowid
    );

    const insertBook = db.prepare(
      `INSERT INTO ta_trs_books
        (title, isbn, published_year, description, author_id, publisher_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const seedBooks: Array<[string, string, number, string, number, number]> = [
      [
        "The Pixel Grimoire",
        "978-602-1001-01",
        2024,
        "A visual chronicle of enchanted interfaces and digital folklore.",
        a1,
        p1,
      ],
      [
        "Clean API Architecture",
        "978-602-1001-02",
        2025,
        "Practical patterns for resilient REST APIs and strict relational locks.",
        a2,
        p2,
      ],
      [
        "Chronicles of the Cloud Vault",
        "978-602-1001-03",
        2023,
        "Stories of modern archives spanning edge networks and grand libraries.",
        a1,
        p1,
      ],
      [
        "Designing Quiet Interfaces",
        "978-602-1001-04",
        2026,
        "Balancing modern clarity with atmospheric visual craft.",
        a3,
        p3,
      ],
      [
        "Distributed Runes at Scale",
        "978-602-1001-05",
        2024,
        "Engineering guide to high-throughput distributed services.",
        a2,
        p1,
      ],
      [
        "Typography of the Grand Hall",
        "978-602-1001-06",
        2025,
        "Pairing classical serif lettering with clean geometric sans-serif UI.",
        a3,
        p3,
      ],
      [
        "Zero-Trust Archive Seals",
        "978-602-1001-07",
        2026,
        "Token revocation, stateless authentication, and cryptographic guards.",
        a4,
        p2,
      ],
    ];

    for (const [title, isbn, year, desc, authorId, publisherId] of seedBooks) {
      insertBook.run(title, isbn, year, desc, authorId, publisherId, now, now);
    }
  }
}

export function getDb(): DatabaseSync {
  if (!globalForSqlite.__digitalBookDb) {
    const db = new DatabaseSync(getSqlitePath());
    initializeSchemaAndSeed(db);
    globalForSqlite.__digitalBookDb = db;
  }
  return globalForSqlite.__digitalBookDb;
}
