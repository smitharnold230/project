const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'roadmap.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        initDb();
    }
});

function initDb() {
    db.serialize(() => {
        // Users table
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            email TEXT UNIQUE,
            password TEXT,
            xp INTEGER DEFAULT 0,
            level INTEGER DEFAULT 1,
            streak_count INTEGER DEFAULT 0,
            last_activity_date TEXT,
            gender TEXT
        )`, (err) => {
            if (!err) {
                // Check if xp column exists, if not add them (for migration)
                db.all("PRAGMA table_info(users)", (err, rows) => {
                    if (err) return;
                    const hasXp = rows.some(row => row.name === 'xp');
                    if (!hasXp) {
                        db.run("ALTER TABLE users ADD COLUMN xp INTEGER DEFAULT 0");
                        db.run("ALTER TABLE users ADD COLUMN level INTEGER DEFAULT 1");
                        db.run("ALTER TABLE users ADD COLUMN streak_count INTEGER DEFAULT 0");
                        db.run("ALTER TABLE users ADD COLUMN last_activity_date TEXT");
                        console.log("Added gamification columns to users table");
                    }

                    // Check for gender column
                    const hasGender = rows.some(row => row.name === 'gender');
                    if (!hasGender) {
                        db.run("ALTER TABLE users ADD COLUMN gender TEXT");
                        console.log("Added gender column to users table");
                    }
                });
            }
        });

        // Roadmaps table (updated with user_id)
        db.run(`CREATE TABLE IF NOT EXISTS roadmaps (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT,
            user_id INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )`, (err) => {
            if (!err) {
                // Check if user_id column exists, if not add it (for migration)
                db.all("PRAGMA table_info(roadmaps)", (err, rows) => {
                    if (err) {
                        console.error("Error checking table info:", err);
                        return;
                    }
                    const hasUserId = rows.some(row => row.name === 'user_id');
                    if (!hasUserId) {
                        db.run("ALTER TABLE roadmaps ADD COLUMN user_id INTEGER", (err) => {
                            if (err) console.error("Error adding user_id column to roadmaps:", err);
                            else console.log("Added user_id column to roadmaps table");
                        });
                    }
                });
            }
        });

        db.run(`CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            roadmap_id INTEGER,
            title TEXT NOT NULL,
            description TEXT,
            status TEXT DEFAULT 'pending', -- pending, in-progress, completed
            position INTEGER DEFAULT 0,
            time TEXT,
            FOREIGN KEY(roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE
        )`, (err) => {
            if (!err) {
                // Attempt to add column if it doesn't exist (simple migration)
                db.run(`ALTER TABLE items ADD COLUMN time TEXT`, (err) => {
                    // Ignore error if column already exists
                });
            }
        });

        // Substages table
        db.run(`CREATE TABLE IF NOT EXISTS substages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            item_id INTEGER,
            title TEXT NOT NULL,
            status TEXT DEFAULT 'pending', -- pending, completed
            FOREIGN KEY(item_id) REFERENCES items(id) ON DELETE CASCADE
        )`, (err) => {
            if (err) {
                console.error("Error creating substages table:", err);
            } else {
                // Check if we need to add columns (migration) if table exists but old version
                // For now, it's a new table, so likely fine.
                console.log("Substages table ready");
            }
        });
    });
}

module.exports = db;
