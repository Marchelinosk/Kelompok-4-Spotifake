document.addEventListener('DOMContentLoaded', () => {
    const songModalEl = document.getElementById('modalSongForm');
    const songModal = songModalEl ? new bootstrap.Modal(songModalEl) : null;
    const formSong = document.getElementById('formSong');

    const userModalEl = document.getElementById('modalUserForm');
    const userModal = userModalEl ? new bootstrap.Modal(userModalEl) : null;
    const formUser = document.getElementById('formUser');

    const confirmDialog = document.getElementById('confirmDeleteDialog');
    const confirmTitle = document.getElementById('confirmDeleteTitle');
    const confirmMessage = document.getElementById('confirmDeleteMessage');

    let pendingDelete = null;

    // Fallback light dismiss untuk <dialog closedby="any"> di browser lama
    if (confirmDialog && !('closedBy' in HTMLDialogElement.prototype)) {
        const isOutside = (e) => {
            const r = confirmDialog.getBoundingClientRect();
            return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        let pressedOutside = false;
        confirmDialog.addEventListener('pointerdown', (e) => {
            pressedOutside = isOutside(e);
        });
        confirmDialog.addEventListener('pointerup', (e) => {
            if (pressedOutside && isOutside(e)) confirmDialog.close('');
        });
    }

    // Pencarian real-time untuk tabel lagu dan pengguna + shortcut Ctrl+K / Cmd+K
    const searchInput = document.getElementById('adminSearchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const q = e.target.value.toLowerCase().trim();
            document.querySelectorAll('.admin-searchable-row').forEach((row) => {
                row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
            });
        });

        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                searchInput.focus();
            }
        });
    }

    // Active state pada navigasi sidebar admin
    document.querySelectorAll('.admin-nav-link').forEach((link) => {
        link.addEventListener('click', () => {
            document.querySelectorAll('.admin-nav-link').forEach((l) => l.classList.remove('active'));
            link.classList.add('active');
        });
    });

    // Tombol Tambah Lagu
    document.getElementById('btnOpenAddSong')?.addEventListener('click', () => {
        if (!formSong || !songModal) return;
        formSong.reset();
        document.getElementById('songFormAction').value = 'create_song';
        document.getElementById('songIdInput').value = '0';
        document.getElementById('songModalTitle').innerHTML = '<i class="bi bi-music-note-beamed text-info me-2"></i>Tambah Lagu Baru';
        document.getElementById('songSubmitBtn').textContent = 'Simpan Lagu';
        songModal.show();
    });

    // Tombol Edit Lagu
    document.addEventListener('click', (e) => {
        const btnEditSong = e.target.closest('.btn-edit-song');
        if (btnEditSong && formSong && songModal) {
            formSong.reset();
            document.getElementById('songFormAction').value = 'update_song';
            document.getElementById('songIdInput').value = btnEditSong.dataset.id || '0';
            document.getElementById('songTitleInput').value = btnEditSong.dataset.title || '';
            document.getElementById('songArtistInput').value = btnEditSong.dataset.artist || '';
            document.getElementById('songAlbumInput').value = btnEditSong.dataset.album || '';
            document.getElementById('songGenreInput').value = btnEditSong.dataset.genre || '';
            document.getElementById('songDurationInput').value = btnEditSong.dataset.duration || '30';
            document.getElementById('songFilePathInput').value = btnEditSong.dataset.filepath || '';
            document.getElementById('songModalTitle').innerHTML = '<i class="bi bi-pencil-square text-info me-2"></i>Edit Metadata Lagu';
            document.getElementById('songSubmitBtn').textContent = 'Perbarui Lagu';
            songModal.show();
            return;
        }

        // Tombol Hapus Lagu
        const btnDeleteSong = e.target.closest('.btn-delete-song');
        if (btnDeleteSong && confirmDialog) {
            pendingDelete = {
                action: 'delete_song',
                idField: 'id_song',
                idValue: btnDeleteSong.dataset.id
            };
            confirmTitle.textContent = 'Hapus Lagu?';
            confirmMessage.textContent = `Lagu "${btnDeleteSong.dataset.title}" akan dihapus permanen dari katalog.`;
            confirmDialog.showModal();
            return;
        }

        // Tombol Edit Pengguna
        const btnEditUser = e.target.closest('.btn-edit-user');
        if (btnEditUser && formUser && userModal) {
            document.getElementById('userIdInput').value = btnEditUser.dataset.id || '0';
            document.getElementById('userNameInput').value = btnEditUser.dataset.username || '';
            document.getElementById('userEmailInput').value = btnEditUser.dataset.email || '';
            document.getElementById('userRoleInput').value = btnEditUser.dataset.role || 'user';
            userModal.show();
            return;
        }

        // Tombol Hapus Pengguna
        const btnDeleteUser = e.target.closest('.btn-delete-user');
        if (btnDeleteUser && confirmDialog) {
            pendingDelete = {
                action: 'delete_user',
                idField: 'id_user',
                idValue: btnDeleteUser.dataset.id
            };
            confirmTitle.textContent = 'Hapus Akun Pengguna?';
            confirmMessage.textContent = `Akun "${btnDeleteUser.dataset.username}" beserta playlist dan likes miliknya akan dihapus permanen.`;
            confirmDialog.showModal();
        }
    });

    // Submit Form Lagu (Tambah / Edit)
    formSong?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(formSong);
        try {
            const res = await fetch('api_admin.php', { method: 'POST', body: formData });
            const data = await res.json();
            showAdminToast(data.message);
            if (data.status === 'success') {
                songModal?.hide();
                setTimeout(() => location.reload(), 650);
            }
        } catch (err) {
            showAdminToast('Gagal terhubung ke server.');
        }
    });

    // Submit Form Edit Pengguna
    formUser?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(formUser);
        formData.append('action', 'update_user');
        try {
            const res = await fetch('api_admin.php', { method: 'POST', body: formData });
            const data = await res.json();
            showAdminToast(data.message);
            if (data.status === 'success') {
                userModal?.hide();
                setTimeout(() => location.reload(), 650);
            }
        } catch (err) {
            showAdminToast('Gagal terhubung ke server.');
        }
    });

    // Proses Konfirmasi Hapus pada <dialog>
    confirmDialog?.addEventListener('close', async () => {
        const choice = confirmDialog.returnValue;
        confirmDialog.returnValue = '';

        if (choice !== 'confirm' || !pendingDelete) {
            pendingDelete = null;
            return;
        }

        const formData = new FormData();
        formData.append('action', pendingDelete.action);
        formData.append(pendingDelete.idField, pendingDelete.idValue);
        pendingDelete = null;

        try {
            const res = await fetch('api_admin.php', { method: 'POST', body: formData });
            const data = await res.json();
            showAdminToast(data.message);
            if (data.status === 'success') {
                setTimeout(() => location.reload(), 650);
            }
        } catch (err) {
            showAdminToast('Gagal menghapus data.');
        }
    });
});

function showAdminToast(message) {
    const toast = document.getElementById('toastNotification');
    const toastMsg = document.getElementById('toastMessage');
    if (!toast || !toastMsg) return;
    toastMsg.textContent = message;
    toast.classList.add('show');
    clearTimeout(window._adminToastTimer);
    window._adminToastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}
