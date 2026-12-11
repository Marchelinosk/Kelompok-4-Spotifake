<?php
session_start();
require_once '../config/database.php';

header('Content-Type: application/json');

if (!isset($_SESSION['user_id']) || ($_SESSION['role'] ?? '') !== 'admin') {
    http_response_code(403);
    echo json_encode(['status' => 'error', 'message' => 'Akses ditolak. Hanya administrator yang diizinkan.']);
    exit;
}

$currentAdminId = (int) $_SESSION['user_id'];
$action = $_POST['action'] ?? $_GET['action'] ?? '';

/**
 * Mengunggah berkas audio ke assets/music/ jika tersedia dan mengembalikan path relatif.
 */
function handleAudioUpload(array $file): array
{
    if ($file['error'] !== UPLOAD_ERR_OK) {
        return ['ok' => false, 'message' => 'Gagal mengunggah berkas audio (kode error: ' . $file['error'] . ').'];
    }

    $allowedExt = ['mp3', 'wav', 'ogg', 'm4a', 'aac'];
    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, $allowedExt, true)) {
        return ['ok' => false, 'message' => 'Format audio tidak didukung. Gunakan MP3, WAV, OGG, M4A, atau AAC.'];
    }

    $maxBytes = 20 * 1024 * 1024; // 20 MB
    if ($file['size'] > $maxBytes) {
        return ['ok' => false, 'message' => 'Ukuran berkas audio melebihi batas 20 MB.'];
    }

    $uploadDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'assets' . DIRECTORY_SEPARATOR . 'music';
    if (!is_dir($uploadDir) && !mkdir($uploadDir, 0775, true)) {
        return ['ok' => false, 'message' => 'Gagal membuat direktori penyimpanan audio.'];
    }

    $safeBase = preg_replace('/[^a-zA-Z0-9_-]/', '_', pathinfo($file['name'], PATHINFO_FILENAME));
    $fileName = time() . '_' . substr($safeBase, 0, 40) . '.' . $ext;
    $destPath = $uploadDir . DIRECTORY_SEPARATOR . $fileName;

    if (!move_uploaded_file($file['tmp_name'], $destPath)) {
        return ['ok' => false, 'message' => 'Gagal memindahkan berkas audio ke server.'];
    }

    return ['ok' => true, 'path' => '../assets/music/' . $fileName];
}

try {
    // 1. Tambah Lagu Baru
    if ($action === 'create_song') {
        $title    = trim($_POST['title'] ?? '');
        $artist   = trim($_POST['artist'] ?? '');
        $album    = trim($_POST['album'] ?? '');
        $genre    = trim($_POST['genre'] ?? '');
        $duration = (int) ($_POST['duration'] ?? 0);
        $filePath = trim($_POST['file_path'] ?? '');

        if ($title === '' || $artist === '' || $duration <= 0) {
            echo json_encode(['status' => 'error', 'message' => 'Judul, artis, dan durasi (> 0 detik) wajib diisi.']);
            exit;
        }

        if (!empty($_FILES['audio_file']['name'])) {
            $upload = handleAudioUpload($_FILES['audio_file']);
            if (!$upload['ok']) {
                echo json_encode(['status' => 'error', 'message' => $upload['message']]);
                exit;
            }
            $filePath = $upload['path'];
        }

        if ($filePath === '') {
            echo json_encode(['status' => 'error', 'message' => 'Unggah berkas audio atau masukkan URL/path audio.']);
            exit;
        }

        $stmt = $pdo->prepare("INSERT INTO songs (title, artist, album, genre, duration, file_path) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $title,
            $artist,
            $album !== '' ? $album : null,
            $genre !== '' ? $genre : null,
            $duration,
            $filePath
        ]);

        echo json_encode([
            'status' => 'success',
            'message' => "Lagu \"{$title}\" berhasil ditambahkan."
        ]);
        exit;
    }

    // 2. Perbarui Data Lagu
    if ($action === 'update_song') {
        $idSong   = (int) ($_POST['id_song'] ?? 0);
        $title    = trim($_POST['title'] ?? '');
        $artist   = trim($_POST['artist'] ?? '');
        $album    = trim($_POST['album'] ?? '');
        $genre    = trim($_POST['genre'] ?? '');
        $duration = (int) ($_POST['duration'] ?? 0);
        $filePath = trim($_POST['file_path'] ?? '');

        if ($idSong <= 0 || $title === '' || $artist === '' || $duration <= 0) {
            echo json_encode(['status' => 'error', 'message' => 'Data lagu tidak lengkap atau ID tidak valid.']);
            exit;
        }

        $existing = $pdo->prepare("SELECT file_path FROM songs WHERE id_song = ?");
        $existing->execute([$idSong]);
        $song = $existing->fetch(PDO::FETCH_ASSOC);

        if (!$song) {
            echo json_encode(['status' => 'error', 'message' => 'Lagu tidak ditemukan.']);
            exit;
        }

        if (!empty($_FILES['audio_file']['name'])) {
            $upload = handleAudioUpload($_FILES['audio_file']);
            if (!$upload['ok']) {
                echo json_encode(['status' => 'error', 'message' => $upload['message']]);
                exit;
            }
            $filePath = $upload['path'];
        } elseif ($filePath === '') {
            $filePath = $song['file_path'];
        }

        $stmt = $pdo->prepare("UPDATE songs SET title = ?, artist = ?, album = ?, genre = ?, duration = ?, file_path = ? WHERE id_song = ?");
        $stmt->execute([
            $title,
            $artist,
            $album !== '' ? $album : null,
            $genre !== '' ? $genre : null,
            $duration,
            $filePath,
            $idSong
        ]);

        echo json_encode([
            'status' => 'success',
            'message' => "Metadata lagu \"{$title}\" berhasil diperbarui."
        ]);
        exit;
    }

    // 3. Hapus Lagu
    if ($action === 'delete_song') {
        $idSong = (int) ($_POST['id_song'] ?? 0);
        if ($idSong <= 0) {
            echo json_encode(['status' => 'error', 'message' => 'ID lagu tidak valid.']);
            exit;
        }

        $stmt = $pdo->prepare("SELECT title, file_path FROM songs WHERE id_song = ?");
        $stmt->execute([$idSong]);
        $song = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$song) {
            echo json_encode(['status' => 'error', 'message' => 'Lagu tidak ditemukan.']);
            exit;
        }

        $pdo->prepare("DELETE FROM songs WHERE id_song = ?")->execute([$idSong]);

        // Hapus berkas audio lokal jika tersimpan di assets/music/
        if (strpos($song['file_path'], '../assets/music/') === 0) {
            $localFile = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'assets' . DIRECTORY_SEPARATOR . 'music' . DIRECTORY_SEPARATOR . basename($song['file_path']);
            if (is_file($localFile)) {
                @unlink($localFile);
            }
        }

        echo json_encode([
            'status' => 'success',
            'message' => "Lagu \"{$song['title']}\" berhasil dihapus."
        ]);
        exit;
    }

    // 4. Perbarui Data / Role Pengguna
    if ($action === 'update_user') {
        $idUser   = (int) ($_POST['id_user'] ?? 0);
        $username = trim($_POST['username'] ?? '');
        $email    = trim($_POST['email'] ?? '');
        $role     = trim($_POST['role'] ?? 'user');

        if ($idUser <= 0 || $username === '' || $email === '' || !in_array($role, ['user', 'admin'], true)) {
            echo json_encode(['status' => 'error', 'message' => 'Data pengguna tidak valid.']);
            exit;
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            echo json_encode(['status' => 'error', 'message' => 'Format email tidak valid.']);
            exit;
        }

        $dup = $pdo->prepare("SELECT COUNT(*) FROM users WHERE email = ? AND id_user != ?");
        $dup->execute([$email, $idUser]);
        if ($dup->fetchColumn() > 0) {
            echo json_encode(['status' => 'error', 'message' => 'Email sudah digunakan oleh akun lain.']);
            exit;
        }

        $stmt = $pdo->prepare("UPDATE users SET username = ?, email = ?, role = ? WHERE id_user = ?");
        $stmt->execute([$username, $email, $role, $idUser]);

        if ($idUser === $currentAdminId) {
            $_SESSION['username'] = $username;
            $_SESSION['role'] = $role;
        }

        echo json_encode([
            'status' => 'success',
            'message' => "Data pengguna \"{$username}\" berhasil diperbarui."
        ]);
        exit;
    }

    // 5. Hapus Pengguna
    if ($action === 'delete_user') {
        $idUser = (int) ($_POST['id_user'] ?? 0);
        if ($idUser <= 0) {
            echo json_encode(['status' => 'error', 'message' => 'ID pengguna tidak valid.']);
            exit;
        }

        if ($idUser === $currentAdminId) {
            echo json_encode(['status' => 'error', 'message' => 'Tidak dapat menghapus akun admin yang sedang login.']);
            exit;
        }

        $stmt = $pdo->prepare("SELECT username FROM users WHERE id_user = ?");
        $stmt->execute([$idUser]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$user) {
            echo json_encode(['status' => 'error', 'message' => 'Pengguna tidak ditemukan.']);
            exit;
        }

        $pdo->prepare("DELETE FROM users WHERE id_user = ?")->execute([$idUser]);

        echo json_encode([
            'status' => 'success',
            'message' => "Akun pengguna \"{$user['username']}\" berhasil dihapus."
        ]);
        exit;
    }

    echo json_encode(['status' => 'error', 'message' => 'Aksi tidak dikenali.']);
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'Kesalahan database: ' . $e->getMessage()]);
}
