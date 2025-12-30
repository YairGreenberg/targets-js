const Docker = require('dockerode');
const mysql = require('mysql2/promise');
const express = require('express');

const docker = new Docker();
const app = express();
app.use(express.json());

const DB_CONFIG = {
    host: '127.0.0.1',
    user: 'root',
    password: 'my-secret-password',
    database: 'targets_firepower'
};

// --- שלב א: ניהול דוקר דרך JS ---
async function setupDocker() {
    console.log("Checking Docker container...");
    const containers = await docker.listContainers({ all: true });
    let container = containers.find(c => c.Names.includes('/targets_db'));

    if (!container) {
        console.log("Creating new MySQL container...");
        const mysqlContainer = await docker.createContainer({
            Image: 'mysql:8.0',
            name: 'targets_db',
            Env: ['MYSQL_ROOT_PASSWORD=my-secret-password', 'MYSQL_DATABASE=targets_firepower'],
            HostConfig: { PortBindings: { '3306/tcp': [{ HostPort: '3306' }] } }
        });
        await mysqlContainer.start();
        console.log("Waiting for MySQL to warm up (20s)...");
        await new Promise(res => setTimeout(res, 20000)); // המתנה לסידור פנימי של MySQL
    } else if (container.State !== 'running') {
        const c = docker.getContainer(container.Id);
        await c.start();
        console.log("Started existing container.");
    }
}

// --- שלב ב: יצירת טבלאות ---
async function initDB() {
    const connection = await mysql.createConnection({
        host: DB_CONFIG.host,
        user: DB_CONFIG.user,
        password: DB_CONFIG.password,
        database: DB_CONFIG.database
    });

    await connection.query(`
        CREATE TABLE IF NOT EXISTS weapons (
            id INT PRIMARY KEY AUTO_INCREMENT,
            name VARCHAR(255) NOT NULL,
            type ENUM('RIFLE', 'AIRCRAFT', 'ARTILLERY', 'MISSILE') NOT NULL,
            targets_attacked_count INT NOT NULL DEFAULT 0
        )`);

    await connection.query(`
        CREATE TABLE IF NOT EXISTS targets (
            id INT PRIMARY KEY AUTO_INCREMENT,
            sector ENUM('GAZA', 'LEBANON', 'IRAN') NOT NULL,
            description TEXT NOT NULL,
            terrorists_count INT NOT NULL,
            was_attacked BOOLEAN DEFAULT FALSE,
            attacked_by_weapon_id INT NULL,
            FOREIGN KEY (attacked_by_weapon_id) REFERENCES weapons(id)
        )`);
    console.log("DB Tables Ready.");
    return connection;
}

// --- שלב ג: Endpoints (דוגמה לתקיפה עם Transaction) ---

app.post('/targets/:id/attack', async (req, res) => {
    const { weaponId } = req.body;
    const targetId = req.params.id;
    const pool = mysql.createPool(DB_CONFIG);
    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        const [target] = await conn.execute('SELECT * FROM targets WHERE id = ? FOR UPDATE', [targetId]);
        if (!target.length || target[0].was_attacked) throw new Error("Target unavailable");

        await conn.execute('UPDATE targets SET was_attacked = 1, attacked_by_weapon_id = ? WHERE id = ?', [weaponId, targetId]);
        await conn.execute('UPDATE weapons SET targets_attacked_count = targets_attacked_count + 1 WHERE id = ?', [weaponId]);

        await conn.commit();
        res.json({ status: "Target Neutralized" });
    } catch (err) {
        await conn.rollback();
        res.status(400).json({ error: err.message });
    } finally {
        conn.release();
    }
});

// --- הפעלה ---
(async () => {
    try {
        await setupDocker();
        await initDB();
        app.listen(3000, () => console.log("Server running on port 3000 with Docker DB"));
    } catch (err) {
        console.error("Setup failed:", err);
    }
})();