/**
 * Spotifake - Interactive User Player, Collection & Share Script
 */

document.addEventListener('DOMContentLoaded', () => {
    // Player State
    let isPlaying = false;
    let isMuted = false;
    let isRepeat = false;
    let isShuffle = false;
    let currentVolume = 0.7;
    let currentTrackIndex = -1;
    let currentSongId = 0;

    const likedSet = new Set(window.LIKED_SONG_IDS || []);

    // DOM Elements
    const audioPlayer = document.getElementById('audioPlayer');
    const btnMainPlay = document.getElementById('btnMainPlay');
    const playIcon = document.getElementById('playIcon');
    const currentTitle = document.getElementById('currentTitle');
    const currentArtist = document.getElementById('currentArtist');
    const currentCover = document.getElementById('currentCover');
    const currentTimeText = document.getElementById('currentTimeText');
    const durationTimeText = document.getElementById('durationTimeText');
    const seekBar = document.getElementById('seekBar');
    const seekProgress = document.getElementById('seekProgress');
    const volumeBar = document.getElementById('volumeBar');
    const volumeProgress = document.getElementById('volumeProgress');
    const btnVolume = document.getElementById('btnVolume');
    const volumeIcon = document.getElementById('volumeIcon');
    const btnLike = document.getElementById('btnLike');
    const searchInput = document.getElementById('searchInput');
    const btnShuffle = document.getElementById('btnShuffle');
    const btnRepeat = document.getElementById('btnRepeat');
    const navSearchTrigger = document.getElementById('navSearchTrigger');

    // Set volume awal
    if (audioPlayer) {
        audioPlayer.volume = currentVolume;
        if (volumeProgress) volumeProgress.style.width = `${currentVolume * 100}%`;
    }

    function formatTime(seconds) {
        if (isNaN(seconds) || !isFinite(seconds)) return '00:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    function setPlayButtonState(playing) {
        isPlaying = playing;
        if (!playIcon) return;
        playIcon.className = isPlaying ? 'bi bi-pause-fill' : 'bi bi-play-fill';
    }

    function syncLikeButtonUI(songId) {
        if (!btnLike) return;
        const heartIcon = btnLike.querySelector('i');
        if (likedSet.has(Number(songId))) {
            btnLike.classList.add('liked');
            heartIcon.className = 'bi bi-heart-fill text-danger';
        } else {
            btnLike.classList.remove('liked');
            heartIcon.className = 'bi bi-heart';
        }
    }

    // ==================== FUNGSI MODAL SHARE LAGU & PLAYLIST ====================
    function openShareModal(type, id, title, subtitle) {
        const baseUrl = window.location.origin + window.location.pathname;
        const shareUrl = type === 'song'
            ? `${baseUrl}?share_song=${id}`
            : `${baseUrl}?share_playlist=${id}`;

        const badge = document.getElementById('shareItemTypeBadge');
        const modalTitle = document.getElementById('shareModalTitle');
        const itemTitle = document.getElementById('shareItemTitle');
        const itemSub = document.getElementById('shareItemSubtitle');
        const linkInput = document.getElementById('shareLinkInput');
        const waBtn = document.getElementById('btnShareWhatsApp');

        if (badge) badge.textContent = type === 'song' ? 'BAGIKAN LAGU' : 'BAGIKAN PLAYLIST';
        if (modalTitle) {
            modalTitle.innerHTML = type === 'song'
                ? '<i class="bi bi-share-fill text-info me-2"></i>Bagikan Lagu'
                : '<i class="bi bi-share-fill text-info me-2"></i>Bagikan Playlist';
        }
        if (itemTitle) itemTitle.textContent = title;
        if (itemSub) itemSub.textContent = subtitle;
        if (linkInput) linkInput.value = shareUrl;

        const shareText = type === 'song'
            ? `Dengarkan lagu "${title}" (${subtitle}) di Spotifake: ${shareUrl}`
            : `Cek playlist "${title}" di Spotifake: ${shareUrl}`;

        if (waBtn) {
            waBtn.href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
        }

        const modal = new bootstrap.Modal(document.getElementById('modalShare'));
        modal.show();
    }

    // Salin tautan share ke clipboard
    document.getElementById('btnCopyShareLink')?.addEventListener('click', async () => {
        const linkInput = document.getElementById('shareLinkInput');
        if (!linkInput || !linkInput.value) return;

        try {
            await navigator.clipboard.writeText(linkInput.value);
            showToast('Tautan berhasil disalin ke clipboard! 📋');
        } catch (err) {
            linkInput.select();
            document.execCommand('copy');
            showToast('Tautan berhasil disalin! 📋');
        }
    });

    // Play specific track
    function playTrack(songId, title, artist, imgUrl, audioUrl, index = -1) {
        if (!audioPlayer || !audioUrl) {
            showToast('Tautan audio tidak tersedia untuk lagu ini.');
            return;
        }

        currentSongId = Number(songId) || 0;
        if (index !== -1) currentTrackIndex = index;

        if (currentTitle) currentTitle.textContent = title || 'Lagu Pilihan';
        if (currentArtist) currentArtist.textContent = artist || 'Artis Spotifake';
        if (imgUrl && currentCover) currentCover.src = imgUrl;
        if (btnLike) btnLike.setAttribute('data-song-id', currentSongId);

        syncLikeButtonUI(currentSongId);

        if (seekProgress) seekProgress.style.width = '0%';
        if (currentTimeText) currentTimeText.textContent = '00:00';

        audioPlayer.src = audioUrl;
        audioPlayer.play()
            .then(() => {
                setPlayButtonState(true);
                showToast(`Memutar: ${title} - ${artist}`);
            })
            .catch(err => {
                console.error('Playback error:', err);
                setPlayButtonState(false);
                showToast('Gagal memutar stream audio. Cek koneksi internet.');
            });
    }

    // Delegasi Klik Global
    document.addEventListener('click', async (e) => {
        // 1. Klik tombol Share pada kartu lagu
        const shareSongBtn = e.target.closest('.share-song-btn');
        if (shareSongBtn) {
            e.preventDefault();
            e.stopPropagation();
            openShareModal(
                'song',
                shareSongBtn.getAttribute('data-song-id'),
                shareSongBtn.getAttribute('data-song-title'),
                shareSongBtn.getAttribute('data-song-artist')
            );
            return;
        }

        // 2. Klik tombol '+' Tambah ke Koleksi di pojok kartu
        const addPlaylistBtn = e.target.closest('.open-add-playlist');
        if (addPlaylistBtn) {
            e.preventDefault();
            e.stopPropagation();
            const sId = addPlaylistBtn.getAttribute('data-song-id');
            const sTitle = addPlaylistBtn.getAttribute('data-song-title');
            document.getElementById('targetSongIdInput').value = sId;
            document.getElementById('selectedSongForPlaylist').textContent = sTitle;
            const modal = new bootstrap.Modal(document.getElementById('modalAddToPlaylist'));
            modal.show();
            return;
        }

        // 3. Klik tombol '×' Hapus Lagu Tertentu dari dalam Koleksi
        const removeBtn = e.target.closest('.remove-from-playlist-btn');
        if (removeBtn) {
            e.preventDefault();
            e.stopPropagation();

            const playlistId = removeBtn.getAttribute('data-playlist-id');
            const songId     = removeBtn.getAttribute('data-song-id');
            const songTitle  = removeBtn.getAttribute('data-song-title');

            if (!confirm(`Hapus lagu "${songTitle}" dari koleksi ini?`)) return;

            const formData = new FormData();
            formData.append('action', 'remove_from_playlist');
            formData.append('id_playlist', playlistId);
            formData.append('id_song', songId);

            try {
                const res = await fetch('api_koleksi.php', { method: 'POST', body: formData });
                const data = await res.json();

                if (data.status === 'success') {
                    showToast(data.message);
                    const card = removeBtn.closest('.track-card');
                    const grid = document.getElementById('activePlaylistGrid');
                    card?.remove();

                    if (grid && grid.querySelectorAll('.track-card').length === 0) {
                        grid.innerHTML = '<p class="text-secondary">Koleksi ini masih kosong. Klik tombol <strong>+</strong> pada kartu lagu di bawah untuk menambahkannya.</p>';
                    }
                } else {
                    showToast(data.message || 'Gagal menghapus lagu dari koleksi.');
                }
            } catch (err) {
                showToast('Gagal terhubung ke server.');
            }
            return;
        }

        // 4. Klik Kartu Lagu / Tombol Play
        const trigger = e.target.closest('.play-trigger');
        if (trigger) {
            e.preventDefault();
            const allTriggers = Array.from(document.querySelectorAll('.play-trigger[data-audio]'));
            const idx = allTriggers.indexOf(trigger);
            playTrack(
                trigger.getAttribute('data-id'),
                trigger.getAttribute('data-track'),
                trigger.getAttribute('data-artist'),
                trigger.getAttribute('data-img'),
                trigger.getAttribute('data-audio'),
                idx
            );
        }
    });

    // Tombol Share Lagu yang Sedang Diputar di Bottom Player
    document.getElementById('btnShareCurrentSong')?.addEventListener('click', () => {
        if (!currentSongId) {
            showToast('Putar lagu terlebih dahulu untuk membagikannya.');
            return;
        }
        openShareModal(
            'song',
            currentSongId,
            currentTitle?.textContent || 'Lagu Spotifake',
            currentArtist?.textContent || 'Artis Spotifake'
        );
    });

    // Tombol Share Playlist di Sidebar & Header Detail Koleksi
    document.querySelectorAll('.share-playlist-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            openShareModal(
                'playlist',
                btn.getAttribute('data-id'),
                btn.getAttribute('data-name'),
                'Playlist Kurasi Pengguna Spotifake'
            );
        });
    });

    document.getElementById('btnShareActivePlaylist')?.addEventListener('click', function () {
        const plId = this.getAttribute('data-id');
        const plName = this.getAttribute('data-name');
        if (!plId || plId === '0') return;
        openShareModal('playlist', plId, plName, 'Playlist Kurasi Pengguna Spotifake');
    });

    // Tombol Simpan Lagu yang Sedang Diputar di Bottom Player ke Koleksi
    document.getElementById('btnAddCurrentToPlaylist')?.addEventListener('click', () => {
        if (!currentSongId) {
            showToast('Putar lagu terlebih dahulu untuk menyimpannya ke koleksi.');
            return;
        }
        document.getElementById('targetSongIdInput').value = currentSongId;
        document.getElementById('selectedSongForPlaylist').textContent = currentTitle.textContent;
        const modal = new bootstrap.Modal(document.getElementById('modalAddToPlaylist'));
        modal.show();
    });

    // ==================== FITUR LIKE REAL-TIME KE DATABASE ====================
    if (btnLike) {
        btnLike.addEventListener('click', async () => {
            if (!currentSongId) {
                showToast('Putar lagu terlebih dahulu sebelum menyukai.');
                return;
            }

            const formData = new FormData();
            formData.append('action', 'toggle_like');
            formData.append('id_song', currentSongId);

            try {
                const res = await fetch('api_koleksi.php', { method: 'POST', body: formData });
                const data = await res.json();

                if (data.status === 'success') {
                    const likedGrid = document.getElementById('likedSongsGrid');
                    const emptyMsg = document.getElementById('emptyLikedMsg');

                    if (data.liked) {
                        likedSet.add(currentSongId);
                        if (emptyMsg) emptyMsg.remove();

                        if (likedGrid && !likedGrid.querySelector(`.track-card[data-id="${currentSongId}"]`)) {
                            const sourceCard = document.querySelector(`.play-trigger[data-id="${currentSongId}"]`);
                            const title = currentTitle?.textContent || 'Lagu Pilihan';
                            const artist = currentArtist?.textContent || 'Artis Spotifake';
                            const cover = currentCover?.src || 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=400&auto=format&fit=crop';
                            const audio = audioPlayer?.src || sourceCard?.getAttribute('data-audio') || '';

                            const cardHTML = `
                                <div class="track-card play-trigger" 
                                     data-id="${currentSongId}"
                                     data-track="${title}" 
                                     data-artist="${artist}" 
                                     data-img="${cover}"
                                     data-audio="${audio}">
                                    <div class="card-action-group">
                                        <button type="button" class="btn-share-card share-song-btn" 
                                                data-song-id="${currentSongId}" 
                                                data-song-title="${title}"
                                                data-song-artist="${artist}"
                                                title="Bagikan Lagu">
                                            <i class="bi bi-share"></i>
                                        </button>
                                        <button type="button" class="btn-add-playlist-card open-add-playlist" 
                                                data-song-id="${currentSongId}" 
                                                data-song-title="${title}"
                                                title="Simpan ke Koleksi">
                                            <i class="bi bi-plus-lg"></i>
                                        </button>
                                    </div>
                                    <div class="track-img-wrapper">
                                        <img src="${cover}" alt="${title}" class="track-img">
                                        <div class="track-play-btn"><i class="bi bi-play-fill"></i></div>
                                    </div>
                                    <div class="track-card-title">${title}</div>
                                    <div class="track-card-artist">${artist}</div>
                                    <div class="track-card-meta">
                                        <span class="text-danger"><i class="bi bi-heart-fill"></i> Disukai</span>
                                    </div>
                                </div>`;
                            likedGrid.insertAdjacentHTML('afterbegin', cardHTML);
                        }
                    } else {
                        likedSet.delete(currentSongId);

                        const cardToRemove = likedGrid?.querySelector(`.track-card[data-id="${currentSongId}"]`);
                        if (cardToRemove) cardToRemove.remove();

                        if (likedGrid && likedSet.size === 0) {
                            likedGrid.innerHTML = `<div class="text-secondary small" id="emptyLikedMsg">Belum ada lagu yang disukai. Putar lagu apa saja lalu klik ikon <i class="bi bi-heart text-danger"></i> di pemutar bawah.</div>`;
                        }
                    }

                    syncLikeButtonUI(currentSongId);

                    const badge = document.getElementById('likedCountBadge');
                    const sidebarBadge = document.getElementById('sidebarLikedCount');
                    if (badge) badge.textContent = likedSet.size;
                    if (sidebarBadge) sidebarBadge.textContent = likedSet.size;

                    showToast(data.message);
                } else {
                    showToast(data.message || 'Gagal memproses suka.');
                }
            } catch (err) {
                showToast('Gagal terhubung ke server.');
            }
        });
    }

    // ==================== FITUR BUAT KOLEKSI BARU ====================
    const formCreatePlaylist = document.getElementById('formCreatePlaylist');
    if (formCreatePlaylist) {
        formCreatePlaylist.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(formCreatePlaylist);
            formData.append('action', 'create_playlist');

            try {
                const res = await fetch('api_koleksi.php', { method: 'POST', body: formData });
                const data = await res.json();

                if (data.status === 'success') {
                    showToast(data.message);
                    setTimeout(() => location.reload(), 700);
                } else {
                    showToast(data.message);
                }
            } catch (err) {
                showToast('Gagal membuat koleksi.');
            }
        });
    }

    // ==================== FITUR TAMBAH LAGU KE KOLEKSI ====================
    document.querySelectorAll('.confirm-add-to-playlist').forEach(btn => {
        btn.addEventListener('click', async () => {
            const playlistId = btn.getAttribute('data-playlist-id');
            const songId = document.getElementById('targetSongIdInput').value;

            const formData = new FormData();
            formData.append('action', 'add_to_playlist');
            formData.append('id_playlist', playlistId);
            formData.append('id_song', songId);

            try {
                const res = await fetch('api_koleksi.php', { method: 'POST', body: formData });
                const data = await res.json();
                showToast(data.message);

                const modalEl = document.getElementById('modalAddToPlaylist');
                bootstrap.Modal.getInstance(modalEl)?.hide();
            } catch (err) {
                showToast('Gagal menambahkan lagu ke koleksi.');
            }
        });
    });

    // ==================== LIHAT ISI KOLEKSI DI SIDEBAR ====================
    document.querySelectorAll('.view-playlist-btn').forEach(link => {
        link.addEventListener('click', async (e) => {
            e.preventDefault();
            document.querySelectorAll('.view-playlist-btn').forEach(l => l.classList.remove('active-playlist'));
            link.classList.add('active-playlist');

            const plId = link.getAttribute('data-id');
            const plName = link.getAttribute('data-name');
            const plDesc = link.getAttribute('data-desc');

            const section = document.getElementById('detail-koleksi');
            const grid = document.getElementById('activePlaylistGrid');
            document.getElementById('activePlaylistPretitle').textContent = 'KOLEKSI PILIHANMU';
            document.getElementById('activePlaylistTitle').textContent = `Koleksi: ${plName}`;
            document.getElementById('activePlaylistDesc').textContent = plDesc || 'Daftar lagu tersimpan dalam koleksi ini';

            const delActiveBtn = document.getElementById('btnDeleteActivePlaylist');
            const shareActiveBtn = document.getElementById('btnShareActivePlaylist');
            if (delActiveBtn) {
                delActiveBtn.classList.remove('d-none');
                delActiveBtn.setAttribute('data-id', plId);
                delActiveBtn.setAttribute('data-name', plName);
            }
            if (shareActiveBtn) {
                shareActiveBtn.setAttribute('data-id', plId);
                shareActiveBtn.setAttribute('data-name', plName);
            }

            section.classList.remove('d-none');
            grid.innerHTML = '<p class="text-info">Memuat lagu...</p>';
            section.scrollIntoView({ behavior: 'smooth' });

            try {
                const res = await fetch(`api_koleksi.php?action=get_playlist_songs&id_playlist=${plId}`);
                const data = await res.json();

                if (data.status === 'success' && data.songs.length > 0) {
                    const defaultCover = "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=400&auto=format&fit=crop";
                    grid.innerHTML = data.songs.map(song => `
                        <div class="track-card play-trigger" 
                             data-id="${song.id_song}"
                             data-track="${song.title}" 
                             data-artist="${song.artist}" 
                             data-img="${defaultCover}"
                             data-audio="${song.file_path}">
                            <div class="card-action-group">
                                <button type="button" class="btn-share-card share-song-btn" 
                                        data-song-id="${song.id_song}" 
                                        data-song-title="${song.title}"
                                        data-song-artist="${song.artist}"
                                        title="Bagikan Lagu">
                                    <i class="bi bi-share"></i>
                                </button>
                                <button type="button" class="btn-add-playlist-card text-danger remove-from-playlist-btn" 
                                        data-playlist-id="${plId}" 
                                        data-song-id="${song.id_song}" 
                                        data-song-title="${song.title}"
                                        title="Hapus Lagu dari Koleksi">
                                    <i class="bi bi-x-lg"></i>
                                </button>
                            </div>
                            <div class="track-img-wrapper">
                                <img src="${defaultCover}" alt="${song.title}" class="track-img">
                                <div class="track-play-btn"><i class="bi bi-play-fill"></i></div>
                            </div>
                            <div class="track-card-title">${song.title}</div>
                            <div class="track-card-artist">${song.artist}</div>
                            <div class="track-card-meta"><span>${song.genre || 'Music'}</span></div>
                        </div>
                    `).join('');
                } else {
                    grid.innerHTML = '<p class="text-secondary">Koleksi ini masih kosong. Klik tombol <strong>+</strong> pada kartu lagu di bawah untuk menambahkannya.</p>';
                }
            } catch (err) {
                grid.innerHTML = '<p class="text-danger">Gagal memuat isi koleksi.</p>';
            }
        });
    });

    document.getElementById('btnClosePlaylistView')?.addEventListener('click', () => {
        document.getElementById('detail-koleksi').classList.add('d-none');
        document.querySelectorAll('.view-playlist-btn').forEach(l => l.classList.remove('active-playlist'));
    });

    // ==================== FITUR HAPUS KOLEKSI / PLAYLIST ====================
    async function handleDeletePlaylist(plId, plName) {
        if (!plId || plId === '0') return;
        if (!confirm(`Yakin ingin menghapus koleksi "${plName}"?`)) return;

        const formData = new FormData();
        formData.append('action', 'delete_playlist');
        formData.append('id_playlist', plId);

        try {
            const res = await fetch('api_koleksi.php', { method: 'POST', body: formData });
            const data = await res.json();

            if (data.status === 'success') {
                showToast(data.message);

                document.querySelector(`[data-playlist-item="${plId}"]`)?.remove();
                document.querySelector(`.confirm-add-to-playlist[data-playlist-id="${plId}"]`)?.remove();

                const activeDelBtn = document.getElementById('btnDeleteActivePlaylist');
                if (activeDelBtn && activeDelBtn.getAttribute('data-id') === String(plId)) {
                    document.getElementById('detail-koleksi')?.classList.add('d-none');
                }

                const sidebarList = document.getElementById('sidebarPlaylistList');
                if (sidebarList && sidebarList.children.length === 0) {
                    sidebarList.innerHTML = '<li class="text-muted small px-2" id="emptyPlaylistHint">Belum ada koleksi</li>';
                }
            } else {
                showToast(data.message || 'Gagal menghapus koleksi.');
            }
        } catch (err) {
            showToast('Gagal terhubung ke server.');
        }
    }

    document.querySelectorAll('.delete-playlist-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            handleDeletePlaylist(btn.getAttribute('data-id'), btn.getAttribute('data-name'));
        });
    });

    document.getElementById('btnDeleteActivePlaylist')?.addEventListener('click', function () {
        handleDeletePlaylist(this.getAttribute('data-id'), this.getAttribute('data-name'));
    });

    // ==================== AUTO-LOAD ITEM DARI LINK SHARE ====================
    async function handleIncomingShare() {
        const params = window.SHARE_PARAMS || {};

        // 1. Jika dibuka via tautan ?share_song=ID
        if (params.songId > 0) {
            const targetCard = document.querySelector(`#semua-katalog .track-card[data-id="${params.songId}"]`);
            if (targetCard) {
                targetCard.classList.add('shared-highlight');
                targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });

                const title = targetCard.getAttribute('data-track');
                const artist = targetCard.getAttribute('data-artist');
                const img = targetCard.getAttribute('data-img');
                const audio = targetCard.getAttribute('data-audio');

                currentSongId = params.songId;
                if (currentTitle) currentTitle.textContent = title;
                if (currentArtist) currentArtist.textContent = artist;
                if (currentCover && img) currentCover.src = img;
                if (audioPlayer && audio) audioPlayer.src = audio;
                if (btnLike) btnLike.setAttribute('data-song-id', currentSongId);
                syncLikeButtonUI(currentSongId);

                showToast(`Lagu dibagikan: "${title}" — Klik Play untuk memutar 🎵`);
            }
        }

        // 2. Jika dibuka via tautan ?share_playlist=ID
        if (params.playlistId > 0) {
            try {
                const res = await fetch(`api_koleksi.php?action=get_shared_playlist&id_playlist=${params.playlistId}`);
                const data = await res.json();

                if (data.status === 'success') {
                    const pl = data.playlist;
                    const section = document.getElementById('detail-koleksi');
                    const grid = document.getElementById('activePlaylistGrid');

                    document.getElementById('activePlaylistPretitle').textContent = `PLAYLIST DIBAGIKAN OLEH ${pl.creator_name.toUpperCase()}`;
                    document.getElementById('activePlaylistTitle').textContent = `Playlist: ${pl.playlist_name}`;
                    document.getElementById('activePlaylistDesc').textContent = pl.description || `Dibuat oleh ${pl.creator_name}`;

                    const delActiveBtn = document.getElementById('btnDeleteActivePlaylist');
                    const shareActiveBtn = document.getElementById('btnShareActivePlaylist');
                    if (delActiveBtn) {
                        if (data.is_owner) {
                            delActiveBtn.classList.remove('d-none');
                            delActiveBtn.setAttribute('data-id', pl.id_playlist);
                            delActiveBtn.setAttribute('data-name', pl.playlist_name);
                        } else {
                            delActiveBtn.classList.add('d-none');
                        }
                    }
                    if (shareActiveBtn) {
                        shareActiveBtn.setAttribute('data-id', pl.id_playlist);
                        shareActiveBtn.setAttribute('data-name', pl.playlist_name);
                    }

                    section.classList.remove('d-none');

                    if (data.songs.length > 0) {
                        const defaultCover = "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=400&auto=format&fit=crop";
                        grid.innerHTML = data.songs.map(song => `
                            <div class="track-card play-trigger" 
                                 data-id="${song.id_song}"
                                 data-track="${song.title}" 
                                 data-artist="${song.artist}" 
                                 data-img="${defaultCover}"
                                 data-audio="${song.file_path}">
                                <div class="card-action-group">
                                    <button type="button" class="btn-share-card share-song-btn" 
                                            data-song-id="${song.id_song}" 
                                            data-song-title="${song.title}"
                                            data-song-artist="${song.artist}"
                                            title="Bagikan Lagu">
                                        <i class="bi bi-share"></i>
                                    </button>
                                    <button type="button" class="btn-add-playlist-card open-add-playlist" 
                                            data-song-id="${song.id_song}" 
                                            data-song-title="${song.title}"
                                            title="Simpan ke Koleksi Saya">
                                        <i class="bi bi-plus-lg"></i>
                                    </button>
                                </div>
                                <div class="track-img-wrapper">
                                    <img src="${defaultCover}" alt="${song.title}" class="track-img">
                                    <div class="track-play-btn"><i class="bi bi-play-fill"></i></div>
                                </div>
                                <div class="track-card-title">${song.title}</div>
                                <div class="track-card-artist">${song.artist}</div>
                                <div class="track-card-meta"><span>${song.genre || 'Music'}</span></div>
                            </div>
                        `).join('');
                    } else {
                        grid.innerHTML = '<p class="text-secondary">Playlist yang dibagikan ini belum memiliki lagu.</p>';
                    }

                    section.scrollIntoView({ behavior: 'smooth' });
                    showToast(`Membuka playlist dibagikan: "${pl.playlist_name}" 🎧`);
                } else {
                    showToast(data.message);
                }
            } catch (err) {
                showToast('Gagal memuat playlist yang dibagikan.');
            }
        }
    }

    handleIncomingShare();

    // ==================== KONTROL AUDIO PLAYER ====================
    if (audioPlayer) {
        audioPlayer.addEventListener('loadedmetadata', () => {
            if (durationTimeText) durationTimeText.textContent = formatTime(audioPlayer.duration);
        });

        audioPlayer.addEventListener('timeupdate', () => {
            if (currentTimeText) currentTimeText.textContent = formatTime(audioPlayer.currentTime);
            if (audioPlayer.duration > 0 && seekProgress) {
                seekProgress.style.width = `${(audioPlayer.currentTime / audioPlayer.duration) * 100}%`;
            }
        });

        audioPlayer.addEventListener('ended', () => {
            if (isRepeat) {
                audioPlayer.currentTime = 0;
                audioPlayer.play();
            } else {
                document.getElementById('btnNext')?.click();
            }
        });
    }

    btnMainPlay?.addEventListener('click', () => {
        if (!audioPlayer.src) {
            const first = document.querySelector('.play-trigger[data-audio]');
            if (first) first.click();
            return;
        }
        if (audioPlayer.paused) {
            audioPlayer.play();
            setPlayButtonState(true);
        } else {
            audioPlayer.pause();
            setPlayButtonState(false);
        }
    });

    seekBar?.addEventListener('click', (e) => {
        if (!audioPlayer.duration) return;
        const rect = seekBar.getBoundingClientRect();
        audioPlayer.currentTime = ((e.clientX - rect.left) / rect.width) * audioPlayer.duration;
    });

    volumeBar?.addEventListener('click', (e) => {
        const rect = volumeBar.getBoundingClientRect();
        currentVolume = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        audioPlayer.volume = currentVolume;
        audioPlayer.muted = false;
        isMuted = false;
        if (volumeProgress) volumeProgress.style.width = `${currentVolume * 100}%`;
        if (volumeIcon) volumeIcon.className = currentVolume === 0 ? 'bi bi-volume-mute text-danger' : 'bi bi-volume-up';
    });

    btnVolume?.addEventListener('click', () => {
        isMuted = !isMuted;
        audioPlayer.muted = isMuted;
        if (volumeProgress) volumeProgress.style.width = isMuted ? '0%' : `${currentVolume * 100}%`;
        if (volumeIcon) volumeIcon.className = isMuted ? 'bi bi-volume-mute text-danger' : 'bi bi-volume-up';
    });

    btnShuffle?.addEventListener('click', () => {
        isShuffle = !isShuffle;
        btnShuffle.classList.toggle('active', isShuffle);
        showToast(isShuffle ? 'Mode Acak: Aktif' : 'Mode Acak: Nonaktif');
    });

    btnRepeat?.addEventListener('click', () => {
        isRepeat = !isRepeat;
        btnRepeat.classList.toggle('active', isRepeat);
        showToast(isRepeat ? 'Ulangi Lagu: Aktif' : 'Ulangi Lagu: Nonaktif');
    });

    document.getElementById('btnNext')?.addEventListener('click', () => {
        const triggers = Array.from(document.querySelectorAll('.play-trigger[data-audio]'));
        if (triggers.length === 0) return;
        currentTrackIndex = isShuffle
            ? Math.floor(Math.random() * triggers.length)
            : (currentTrackIndex + 1) % triggers.length;
        triggers[currentTrackIndex].click();
    });

    document.getElementById('btnPrev')?.addEventListener('click', () => {
        const triggers = Array.from(document.querySelectorAll('.play-trigger[data-audio]'));
        if (triggers.length === 0) return;
        currentTrackIndex = (currentTrackIndex - 1 + triggers.length) % triggers.length;
        triggers[currentTrackIndex].click();
    });

    // Pencarian Real-time
    // ==================== PENCARIAN INSTAN ALA SPOTIFY (DROPDOWN) ====================
    const searchDropdownPanel = document.getElementById('searchDropdownPanel');
    const topbarSearchWrapper = document.getElementById('topbarSearchWrapper');

    if (searchInput && searchDropdownPanel) {
        // Kumpulkan data unik seluruh lagu dari katalog utama
        function getCatalogTracks() {
            const cards = document.querySelectorAll('#semua-katalog .track-card');
            return Array.from(cards).map(card => ({
                id: card.getAttribute('data-id'),
                title: card.getAttribute('data-track') || '',
                artist: card.getAttribute('data-artist') || '',
                duration: card.getAttribute('data-duration') || '00:30',
                img: card.getAttribute('data-img') || '',
                audio: card.getAttribute('data-audio') || '',
                genre: card.querySelector('.track-card-meta span:last-child')?.textContent || 'Music'
            }));
        }

        function renderSearchDropdown(rawValue) {
            const query = rawValue.toLowerCase().trim();

            if (query === '') {
                searchDropdownPanel.classList.add('d-none');
                searchDropdownPanel.innerHTML = '';
                return;
            }

            const tracks = getCatalogTracks();
            const matches = tracks.filter(t =>
                t.title.toLowerCase().includes(query) ||
                t.artist.toLowerCase().includes(query) ||
                t.genre.toLowerCase().includes(query)
            );

            searchDropdownPanel.classList.remove('d-none');

            if (matches.length === 0) {
                const safeKeyword = rawValue.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                searchDropdownPanel.innerHTML = `
                    <div class="text-center py-4 px-3">
                        <i class="bi bi-search text-info fs-4 d-block mb-2"></i>
                        <div class="text-white fw-bold small">Lagu tidak ditemukan</div>
                        <div class="text-secondary" style="font-size: 0.78rem;">Tidak ada hasil untuk "${safeKeyword}"</div>
                    </div>
                `;
                return;
            }

            searchDropdownPanel.innerHTML = `
                <div class="px-2 py-1 text-secondary fw-bold" style="font-size: 0.72rem; letter-spacing: 0.5px;">
                    HASIL PENCARIAN (${matches.length})
                </div>
                ${matches.map(song => `
                    <div class="search-dropdown-item"
                         data-id="${song.id}"
                         data-track="${song.title}"
                         data-artist="${song.artist}"
                         data-img="${song.img}"
                         data-audio="${song.audio}">
                        <img src="${song.img}" alt="${song.title}" class="search-dropdown-cover">
                        <div class="flex-grow-1 overflow-hidden">
                            <div class="text-white fw-semibold text-truncate" style="font-size: 0.9rem;">${song.title}</div>
                            <div class="text-secondary text-truncate" style="font-size: 0.78rem;">${song.artist} &bull; ${song.genre}</div>
                        </div>
                        <span class="text-secondary small me-1">${song.duration}</span>
                        <i class="bi bi-play-circle-fill text-info fs-5"></i>
                    </div>
                `).join('')}
            `;
        }

        // Ketik untuk menampilkan dropdown
        searchInput.addEventListener('input', (e) => {
            renderSearchDropdown(e.target.value);
        });

        // Klik salah satu lagu di dropdown -> langsung putar lagu
        searchDropdownPanel.addEventListener('click', (e) => {
            const item = e.target.closest('.search-dropdown-item');
            if (!item) return;

            playTrack(
                item.getAttribute('data-id'),
                item.getAttribute('data-track'),
                item.getAttribute('data-artist'),
                item.getAttribute('data-img'),
                item.getAttribute('data-audio')
            );
            searchDropdownPanel.classList.add('d-none');
        });

        // Munculkan kembali dropdown saat kotak search diklik jika sudah ada teks
        searchInput.addEventListener('focus', () => {
            if (searchInput.value.trim() !== '') {
                renderSearchDropdown(searchInput.value);
            }
        });

        // Tutup dropdown otomatis jika klik di luar area pencarian
        document.addEventListener('click', (e) => {
            if (topbarSearchWrapper && !topbarSearchWrapper.contains(e.target)) {
                searchDropdownPanel.classList.add('d-none');
            }
        });

        // Shortcut Ctrl+K / Cmd+K
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                searchInput.focus();
            }
        });
    }
});

function showToast(message) {
    const toast = document.getElementById('toastNotification');
    const toastMsg = document.getElementById('toastMessage');
    if (!toast || !toastMsg) return;
    toastMsg.textContent = message;
    toast.classList.add('show');
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}