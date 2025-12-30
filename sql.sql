-- יצירת טבלת נשקים
CREATE TABLE weapons (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT CHECK (type IN ('RIFLE', 'AIRCRAFT', 'ARTILLERY', 'MISSILE')),
  targets_attacked_count INT DEFAULT 0
);

-- יצירת טבלת מטרות
CREATE TABLE targets (
  id SERIAL PRIMARY KEY,
  sector TEXT CHECK (sector IN ('GAZA', 'LEBANON', 'IRAN')),
  description TEXT NOT NULL,
  terrorists_count INT DEFAULT 0,
  was_attacked BOOLEAN DEFAULT FALSE,
  attacked_by_weapon_id INT REFERENCES weapons(id) ON DELETE SET NULL
);