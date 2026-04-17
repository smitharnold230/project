const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./roadmap.db');

db.serialize(() => {
    console.log("--- USERS ---");
    db.each("SELECT id, username, email, gender, xp, level FROM users", (err, row) => {
        if (err) console.error(err);
        else console.log(row);
    });

    console.log("\n--- ROADMAPS ---");
    db.each("SELECT id, title, user_id FROM roadmaps", (err, row) => {
        if (err) console.error(err);
        else console.log(row);
    });
});

db.close();
