<?php
session_start();
require_once '../config/database.php';

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}

$idUser = (int) $_SESSION['user_id'];
$stmt = $pdo->prepare("SELECT id_user, username, email, role, created_at FROM users WHERE id_user = ?");
$stmt->execute([$idUser]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user) {
    header("Location: logout.php");
    exit;
}

$stmtLikes = $pdo->prepare("SELECT COUNT(*) FROM likes WHERE id_user = ?");
$stmtLikes->execute([$idUser]);
$totalLiked = (int) $stmtLikes->fetchColumn();

$stmtPl = $pdo->prepare("SELECT COUNT(*) FROM playlists WHERE id_user = ?");
$stmtPl->execute([$idUser]);
$totalPlaylists = (int) $stmtPl->fetchColumn();
?>
<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Profil Saya - Spotifake</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
    <link rel="stylesheet" href="../assets/css/landing.css">
    <link rel="stylesheet" href="../assets/css/pengguna/auth.css">
</head>

<body>
    <div class="auth-wrapper">
        <div class="hero-visual-card w-100" style="max-width: 500px; padding: 2.25rem;">
            <div class="d-flex justify-content-between align-items-center mb-4">
                <a href="dashboard-pengguna.php" class="btn btn-sm btn-outline-info">
                    <i class="bi bi-arrow-left me-1"></i> Kembali
                </a>
                <?php if ($user['role'] === 'admin'): ?>
                    <a href="../admin/dashboard-admin.php" class="btn btn-sm btn-outline-light">
                        <i class="bi bi-shield-lock me-1"></i> Dashboard Admin
                    </a>
                <?php endif; ?>
            </div>

            <div class="text-center mb-4">
                <img src="https://ui-avatars.com/api/?name=<?= urlencode($user['username']); ?>&background=0D8ABC&color=fff&size=96"
                     alt="Avatar" class="rounded-circle mb-3 border border-info">
                <h3 class="hero-title mb-1" style="font-size: 1.75rem;"><?= htmlspecialchars($user['username']); ?></h3>
                <span class="badge bg-info text-dark text-uppercase fw-bold"><?= htmlspecialchars($user['role']); ?></span>
            </div>

            <div class="p-3 rounded-3 mb-3" style="background: rgba(15, 23, 42, 0.7); border: 1px solid rgba(255,255,255,0.08);">
                <div class="small text-secondary">Email</div>
                <div class="text-white fw-semibold mb-2"><?= htmlspecialchars($user['email']); ?></div>
                <div class="small text-secondary">Bergabung Sejak</div>
                <div class="text-white fw-semibold"><?= htmlspecialchars($user['created_at']); ?></div>
            </div>

            <div class="row g-2 text-center mb-4">
                <div class="col-6">
                    <div class="p-3 rounded-3" style="background: rgba(56, 189, 248, 0.08); border: 1px solid rgba(56, 189, 248, 0.25);">
                        <div class="fs-4 fw-bold text-info"><?= $totalLiked; ?></div>
                        <div class="small text-secondary">Lagu Disukai</div>
                    </div>
                </div>
                <div class="col-6">
                    <div class="p-3 rounded-3" style="background: rgba(168, 85, 247, 0.08); border: 1px solid rgba(168, 85, 247, 0.25);">
                        <div class="fs-4 fw-bold text-white"><?= $totalPlaylists; ?></div>
                        <div class="small text-secondary">Koleksi Playlist</div>
                    </div>
                </div>
            </div>

            <a href="logout.php" class="btn btn-outline-danger w-100 fw-bold">
                <i class="bi bi-box-arrow-right me-1"></i> Keluar dari Akun
            </a>
        </div>
    </div>
</body>

</html>
