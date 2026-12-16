<?php
session_start();
require_once '../config/database.php';

// Proteksi akses khusus Admin (UI-006)
if (!isset($_SESSION['user_id'])) {
    header("Location: ../pengguna/login.php");
    exit;
}

if (($_SESSION['role'] ?? 'user') !== 'admin') {
    header("Location: ../pengguna/dashboard-pengguna.php");
    exit;
}

$adminId   = (int) $_SESSION['user_id'];
$adminName = $_SESSION['username'] ?? 'Administrator';

// Statistik ringkas
$totalSongs     = (int) $pdo->query("SELECT COUNT(*) FROM songs")->fetchColumn();
$totalUsers     = (int) $pdo->query("SELECT COUNT(*) FROM users")->fetchColumn();
$totalPlaylists = (int) $pdo->query("SELECT COUNT(*) FROM playlists")->fetchColumn();
$totalLikes     = (int) $pdo->query("SELECT COUNT(*) FROM likes")->fetchColumn();

// Daftar lagu & pengguna
$songs = $pdo->query("SELECT * FROM songs ORDER BY id_song DESC")->fetchAll(PDO::FETCH_ASSOC);
$users = $pdo->query("SELECT id_user, username, email, role, created_at FROM users ORDER BY id_user DESC")->fetchAll(PDO::FETCH_ASSOC);
?>
<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard Admin - Spotifake</title>

    <!-- Bootstrap 5.3 CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <!-- Bootstrap Icons -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">

    <!-- Base Synthwave Dashboard & Admin CSS -->
    <link rel="stylesheet" href="../assets/css/pengguna/dashboard-pengguna.css">
    <link rel="stylesheet" href="../assets/css/admin/dashboard-admin.css">
</head>

<body>
    <div class="app-container">

        <!-- ==================== SIDEBAR ADMIN ==================== -->
        <aside class="sidebar" style="padding-bottom: 1.5rem;">
            <a href="dashboard-admin.php" class="brand-wrapper">
                <div class="brand-icon">
                    <i class="bi bi-shield-lock-fill"></i>
                </div>
                <span class="brand-name">Spotifake</span>
            </a>

            <div class="sidebar-heading">PANEL ADMIN</div>
            <ul class="sidebar-nav">
                <li>
                    <a href="#ringkasan" class="nav-link-custom admin-nav-link active">
                        <i class="bi bi-speedometer2"></i>
                        <span>Ringkasan</span>
                    </a>
                </li>
                <li>
                    <a href="#kelola-lagu" class="nav-link-custom admin-nav-link">
                        <i class="bi bi-music-note-list"></i>
                        <span>Kelola Lagu</span>
                    </a>
                </li>
                <li>
                    <a href="#kelola-pengguna" class="nav-link-custom admin-nav-link">
                        <i class="bi bi-people-fill"></i>
                        <span>Kelola Pengguna</span>
                    </a>
                </li>
            </ul>

            <div class="sidebar-heading mt-3">NAVIGASI</div>
            <ul class="sidebar-nav">
                <li>
                    <a href="../pengguna/dashboard-pengguna.php" class="nav-link-custom">
                        <i class="bi bi-headphones"></i>
                        <span>Mode Pendengar</span>
                    </a>
                </li>
                <li>
                    <a href="../pengguna/logout.php" class="nav-link-custom text-danger">
                        <i class="bi bi-box-arrow-right"></i>
                        <span>Keluar</span>
                    </a>
                </li>
            </ul>
        </aside>

        <!-- ==================== MAIN AREA ==================== -->
        <div class="main-wrapper">

            <!-- Topbar -->
            <header class="topbar">
                <div class="topbar-left">
                    <div class="topbar-search">
                        <i class="bi bi-search search-icon"></i>
                        <input type="text" id="adminSearchInput" placeholder="Cari lagu, artis, genre, atau pengguna...">
                        <span class="shortcut-badge">⌘K</span>
                    </div>
                </div>

                <div class="topbar-right">
                    <div class="user-profile dropdown">
                        <div data-bs-toggle="dropdown" aria-expanded="false" style="cursor: pointer; display: flex; align-items: center; gap: 0.5rem;">
                            <img src="https://ui-avatars.com/api/?name=<?= urlencode($adminName); ?>&background=a855f7&color=fff" alt="Admin Profile" class="user-avatar" style="border-radius: 50%;">
                            <span class="user-name"><?= htmlspecialchars($adminName); ?> <span class="badge bg-purple text-white ms-1" style="background:#a855f7;">Admin</span></span>
                        </div>
                        <ul class="dropdown-menu dropdown-menu-dark dropdown-menu-end shadow" style="background-color: #1a1a1a; border: 1px solid #333;">
                            <li><a class="dropdown-item text-white" href="../pengguna/dashboard-pengguna.php"><i class="bi bi-headphones me-2"></i>Mode Pendengar</a></li>
                            <li><hr class="dropdown-divider border-secondary"></li>
                            <li><a class="dropdown-item text-danger fw-bold" href="../pengguna/logout.php"><i class="bi bi-box-arrow-right me-2"></i>Keluar</a></li>
                        </ul>
                    </div>
                </div>
            </header>

            <!-- Scrollable Content -->
            <main class="admin-main-scroll">

                <section id="ringkasan" class="mb-4">
                    <span class="section-pretitle text-info">UI-006 &bull; ADMINISTRATOR</span>
                    <h1 class="section-main-title mb-3">Dashboard Pengelolaan Spotifake</h1>

                    <div class="admin-stats-grid">
                        <div class="admin-stat-card">
                            <div class="admin-stat-icon cyan"><i class="bi bi-music-note-beamed"></i></div>
                            <div>
                                <div class="admin-stat-value"><?= $totalSongs; ?></div>
                                <div class="admin-stat-label">Total Lagu</div>
                            </div>
                        </div>
                        <div class="admin-stat-card">
                            <div class="admin-stat-icon purple"><i class="bi bi-people"></i></div>
                            <div>
                                <div class="admin-stat-value"><?= $totalUsers; ?></div>
                                <div class="admin-stat-label">Total Pengguna</div>
                            </div>
                        </div>
                        <div class="admin-stat-card">
                            <div class="admin-stat-icon emerald"><i class="bi bi-collection-play"></i></div>
                            <div>
                                <div class="admin-stat-value"><?= $totalPlaylists; ?></div>
                                <div class="admin-stat-label">Total Playlist</div>
                            </div>
                        </div>
                        <div class="admin-stat-card">
                            <div class="admin-stat-icon rose"><i class="bi bi-heart-fill"></i></div>
                            <div>
                                <div class="admin-stat-value"><?= $totalLikes; ?></div>
                                <div class="admin-stat-label">Total Lagu Disukai</div>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- ==================== KELOLA LAGU (ACT-ADM-008) ==================== -->
                <section id="kelola-lagu" class="admin-panel">
                    <div class="admin-panel-header">
                        <div>
                            <span class="section-pretitle">ACT-ADM-008</span>
                            <h2 class="section-main-title mb-0">Kelola Katalog Lagu</h2>
                        </div>
                        <button type="button" class="btn btn-info text-dark fw-bold" id="btnOpenAddSong">
                            <i class="bi bi-plus-lg me-1"></i> Tambah Lagu Baru
                        </button>
                    </div>

                    <div class="admin-table-wrap">
                        <table class="admin-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Judul Lagu</th>
                                    <th>Artis</th>
                                    <th>Album</th>
                                    <th>Genre</th>
                                    <th>Durasi</th>
                                    <th>Sumber Audio</th>
                                    <th>Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                <?php if (empty($songs)): ?>
                                    <tr>
                                        <td colspan="8" class="text-center text-secondary py-4">Belum ada data lagu di katalog.</td>
                                    </tr>
                                <?php else: ?>
                                    <?php foreach ($songs as $s): ?>
                                        <tr class="admin-searchable-row">
                                            <td>#<?= (int)$s['id_song']; ?></td>
                                            <td class="fw-semibold text-white col-wrap"><?= htmlspecialchars($s['title']); ?></td>
                                            <td class="col-wrap"><?= htmlspecialchars($s['artist']); ?></td>
                                            <td class="col-wrap"><?= htmlspecialchars($s['album'] ?: '-'); ?></td>
                                            <td><?= htmlspecialchars($s['genre'] ?: '-'); ?></td>
                                            <td><?= gmdate('i:s', (int)$s['duration']); ?></td>
                                            <td>
                                                <span class="admin-source-badge" title="<?= htmlspecialchars($s['file_path']); ?>">
                                                    <?= htmlspecialchars($s['file_path']); ?>
                                                </span>
                                            </td>
                                            <td class="text-nowrap">
                                                <button type="button"
                                                    class="btn btn-sm btn-outline-info me-1 btn-edit-song"
                                                    data-id="<?= (int)$s['id_song']; ?>"
                                                    data-title="<?= htmlspecialchars($s['title']); ?>"
                                                    data-artist="<?= htmlspecialchars($s['artist']); ?>"
                                                    data-album="<?= htmlspecialchars($s['album'] ?? ''); ?>"
                                                    data-genre="<?= htmlspecialchars($s['genre'] ?? ''); ?>"
                                                    data-duration="<?= (int)$s['duration']; ?>"
                                                    data-filepath="<?= htmlspecialchars($s['file_path']); ?>"
                                                    title="Edit Lagu">
                                                    <i class="bi bi-pencil"></i>
                                                </button>
                                                <button type="button"
                                                    class="btn btn-sm btn-outline-danger btn-delete-song"
                                                    data-id="<?= (int)$s['id_song']; ?>"
                                                    data-title="<?= htmlspecialchars($s['title']); ?>"
                                                    title="Hapus Lagu">
                                                    <i class="bi bi-trash"></i>
                                                </button>
                                            </td>
                                        </tr>
                                    <?php endforeach; ?>
                                <?php endif; ?>
                            </tbody>
                        </table>
                    </div>
                </section>

                <!-- ==================== KELOLA PENGGUNA (ACT-ADM-009) ==================== -->
                <section id="kelola-pengguna" class="admin-panel">
                    <div class="admin-panel-header">
                        <div>
                            <span class="section-pretitle">ACT-ADM-009</span>
                            <h2 class="section-main-title mb-0">Kelola Data Pengguna</h2>
                        </div>
                        <span class="text-secondary small">Total: <?= $totalUsers; ?> akun terdaftar</span>
                    </div>

                    <div class="admin-table-wrap">
                        <table class="admin-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Username</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Terdaftar</th>
                                    <th>Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                <?php foreach ($users as $u): ?>
                                    <?php $isSelf = ((int)$u['id_user'] === $adminId); ?>
                                    <tr class="admin-searchable-row">
                                        <td>#<?= (int)$u['id_user']; ?></td>
                                        <td class="fw-semibold text-white">
                                            <?= htmlspecialchars($u['username']); ?>
                                            <?php if ($isSelf): ?>
                                                <span class="badge bg-secondary ms-1">Anda</span>
                                            <?php endif; ?>
                                        </td>
                                        <td><?= htmlspecialchars($u['email']); ?></td>
                                        <td>
                                            <span class="admin-badge-role <?= $u['role'] === 'admin' ? 'admin' : 'user'; ?>">
                                                <i class="bi <?= $u['role'] === 'admin' ? 'bi-shield-check' : 'bi-person'; ?>"></i>
                                                <?= htmlspecialchars(ucfirst($u['role'])); ?>
                                            </span>
                                        </td>
                                        <td><?= htmlspecialchars($u['created_at']); ?></td>
                                        <td class="text-nowrap">
                                            <button type="button"
                                                class="btn btn-sm btn-outline-info me-1 btn-edit-user"
                                                data-id="<?= (int)$u['id_user']; ?>"
                                                data-username="<?= htmlspecialchars($u['username']); ?>"
                                                data-email="<?= htmlspecialchars($u['email']); ?>"
                                                data-role="<?= htmlspecialchars($u['role']); ?>"
                                                title="Edit Pengguna">
                                                <i class="bi bi-pencil"></i>
                                            </button>
                                            <?php if (!$isSelf): ?>
                                                <button type="button"
                                                    class="btn btn-sm btn-outline-danger btn-delete-user"
                                                    data-id="<?= (int)$u['id_user']; ?>"
                                                    data-username="<?= htmlspecialchars($u['username']); ?>"
                                                    title="Hapus Pengguna">
                                                    <i class="bi bi-trash"></i>
                                                </button>
                                            <?php endif; ?>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                </section>

            </main>
        </div>
    </div>

    <!-- Toast Notification -->
    <div class="spotifake-toast" id="toastNotification">
        <i class="bi bi-info-circle-fill text-info"></i>
        <span id="toastMessage">Pemberitahuan</span>
    </div>

    <!-- ==================== MODAL: TAMBAH / EDIT LAGU ==================== -->
    <div class="modal fade" id="modalSongForm" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content text-white" style="background: #131c2e; border: 1px solid rgba(56, 189, 248, 0.35);">
                <div class="modal-header border-secondary">
                    <h5 class="modal-title" id="songModalTitle"><i class="bi bi-music-note-beamed text-info me-2"></i>Tambah Lagu Baru</h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                </div>
                <form id="formSong" enctype="multipart/form-data">
                    <input type="hidden" name="action" id="songFormAction" value="create_song">
                    <input type="hidden" name="id_song" id="songIdInput" value="0">
                    <div class="modal-body">
                        <div class="mb-3">
                            <label class="form-label fw-bold">Judul Lagu *</label>
                            <input type="text" name="title" id="songTitleInput" class="form-control bg-dark text-white border-secondary" required>
                        </div>
                        <div class="row g-2 mb-3">
                            <div class="col-md-6">
                                <label class="form-label fw-bold">Artis *</label>
                                <input type="text" name="artist" id="songArtistInput" class="form-control bg-dark text-white border-secondary" required>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-bold">Durasi (detik) *</label>
                                <input type="number" name="duration" id="songDurationInput" min="1" value="30" class="form-control bg-dark text-white border-secondary" required>
                            </div>
                        </div>
                        <div class="row g-2 mb-3">
                            <div class="col-md-6">
                                <label class="form-label fw-bold">Album</label>
                                <input type="text" name="album" id="songAlbumInput" class="form-control bg-dark text-white border-secondary" placeholder="Single">
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-bold">Genre</label>
                                <input type="text" name="genre" id="songGenreInput" class="form-control bg-dark text-white border-secondary" placeholder="Pop / Indie">
                            </div>
                        </div>
                        <div class="mb-3">
                            <label class="form-label fw-bold">Unggah Berkas Audio (MP3/WAV/OGG/M4A)</label>
                            <input type="file" name="audio_file" id="songAudioFileInput" accept=".mp3,.wav,.ogg,.m4a,.aac,audio/*" class="form-control bg-dark text-white border-secondary">
                        </div>
                        <div class="mb-2">
                            <label class="form-label fw-bold">Atau URL / Path Audio</label>
                            <input type="text" name="file_path" id="songFilePathInput" class="form-control bg-dark text-white border-secondary" placeholder="https://... atau ../assets/music/lagu.mp3">
                        </div>
                    </div>
                    <div class="modal-footer border-secondary">
                        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Batal</button>
                        <button type="submit" class="btn btn-info text-dark fw-bold" id="songSubmitBtn">Simpan Lagu</button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    <!-- ==================== MODAL: EDIT PENGGUNA ==================== -->
    <div class="modal fade" id="modalUserForm" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content text-white" style="background: #131c2e; border: 1px solid rgba(168, 85, 247, 0.4);">
                <div class="modal-header border-secondary">
                    <h5 class="modal-title"><i class="bi bi-person-gear text-info me-2"></i>Edit Data Pengguna</h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                </div>
                <form id="formUser">
                    <input type="hidden" name="id_user" id="userIdInput" value="0">
                    <div class="modal-body">
                        <div class="mb-3">
                            <label class="form-label fw-bold">Username *</label>
                            <input type="text" name="username" id="userNameInput" class="form-control bg-dark text-white border-secondary" required>
                        </div>
                        <div class="mb-3">
                            <label class="form-label fw-bold">Email *</label>
                            <input type="email" name="email" id="userEmailInput" class="form-control bg-dark text-white border-secondary" required>
                        </div>
                        <div class="mb-2">
                            <label class="form-label fw-bold">Role *</label>
                            <select name="role" id="userRoleInput" class="form-select bg-dark text-white border-secondary" required>
                                <option value="user">User (Pengguna Umum)</option>
                                <option value="admin">Admin (Administrator)</option>
                            </select>
                        </div>
                    </div>
                    <div class="modal-footer border-secondary">
                        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Batal</button>
                        <button type="submit" class="btn btn-info text-dark fw-bold">Simpan Perubahan</button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    <!-- ==================== NATIVE DIALOG: KONFIRMASI HAPUS ==================== -->
    <dialog id="confirmDeleteDialog" class="admin-confirm-dialog" closedby="any" aria-labelledby="confirmDeleteTitle">
        <div class="admin-confirm-body">
            <h1 id="confirmDeleteTitle" class="admin-confirm-title">Konfirmasi Hapus</h1>
            <p id="confirmDeleteMessage" class="small text-secondary mb-0">Data yang dihapus tidak dapat dikembalikan.</p>
            <form method="dialog" class="admin-confirm-actions">
                <button value="cancel" class="btn btn-sm btn-outline-secondary" autofocus>Batal</button>
                <button value="confirm" class="btn btn-sm btn-danger fw-bold">Ya, Hapus</button>
            </form>
        </div>
    </dialog>

    <!-- Bootstrap 5 JS Bundle -->
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
    <!-- Custom Admin JS -->
    <script src="../assets/js/admin/dashboard-admin.js?v=<?= time(); ?>"></script>
</body>

</html>
