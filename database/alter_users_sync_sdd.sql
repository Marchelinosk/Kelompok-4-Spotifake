USE spotifake_db;

-- Menyamakan struktur tabel users dengan SDD (Subbab 4.3) dan scheme.sql
ALTER TABLE users
    MODIFY email VARCHAR(150) NOT NULL,
    MODIFY password VARCHAR(225) NOT NULL,
    MODIFY role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    MODIFY created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
