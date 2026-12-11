<?php
require_once '../config/database.php';

$username = 'Administrator';
$email    = 'admin@spotifake.com';
$password = password_hash('admin123', PASSWORD_DEFAULT);
$role     = 'admin';

$check = $pdo->prepare("SELECT id_user FROM users WHERE email = ?");
$check->execute([$email]);

if ($check->fetch()) {
    $upd = $pdo->prepare("UPDATE users SET role = 'admin', password = ? WHERE email = ?");
    $upd->execute([$password, $email]);
    echo "<h3>Akun admin ({$email}) sudah diperbarui (role: admin, password: admin123).</h3>";
} else {
    $ins = $pdo->prepare("INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)");
    $ins->execute([$username, $email, $password, $role]);
    echo "<h3>Akun admin berhasil dibuat!</h3>";
    echo "<p>Email: <strong>{$email}</strong> | Password: <strong>admin123</strong></p>";
}
