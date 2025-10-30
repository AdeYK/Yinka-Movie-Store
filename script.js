document.addEventListener('DOMContentLoaded', () => {
    const videoPlayer = document.getElementById('video-player');
    const uploadInput = document.getElementById('video-upload');
    const addToPlaylistBtn = document.getElementById('add-to-playlist-btn');
    const deleteVideoBtn = document.getElementById('delete-video-btn');
    const playlistUl = document.getElementById('playlist');
    const historyUl = document.getElementById('history');
    const bgColorPicker = document.getElementById('bg-color-picker');

    let currentPlaylist = JSON.parse(sessionStorage.getItem('videoPlaylist')) || [];
    let watchHistory = JSON.parse(sessionStorage.getItem('watchHistory')) || [];
    let currentVideoFile = null;

    // --- Utility Functions ---

    // Save/Load state
    const savePlaylist = () => sessionStorage.setItem('videoPlaylist', JSON.stringify(currentPlaylist));
    const saveHistory = () => sessionStorage.setItem('watchHistory', JSON.stringify(watchHistory));

    // Render/Update UI
    const updatePlaylistUI = () => {
        playlistUl.innerHTML = '';
        currentPlaylist.forEach((item, index) => {
            const li = document.createElement('li');
            li.textContent = item.name;
            li.dataset.url = item.url;
            li.dataset.index = index;
            playlistUl.appendChild(li);
        });
        deleteVideoBtn.disabled = !currentVideoFile;
    };

    const updateHistoryUI = () => {
        historyUl.innerHTML = '';
        // Display most recent history items
        watchHistory.slice(-10).reverse().forEach(item => {
            const li = document.createElement('li');
            li.textContent = `${item.name} (${new Date(item.timestamp).toLocaleTimeString()})`;
            li.dataset.url = item.url; // Allows replaying from history
            historyUl.appendChild(li);
        });
    };

    // --- Core Video Logic ---

    // Function to play a video URL
    const playVideo = (videoName, videoURL) => {
        videoPlayer.src = videoURL;
        videoPlayer.play();
        currentVideoFile = { name: videoName, url: videoURL };
        deleteVideoBtn.disabled = false;
        
        // Add to Watch History (only if it's a new or different video)
        if (!watchHistory.some(h => h.url === videoURL)) {
             watchHistory.push({ name: videoName, url: videoURL, timestamp: Date.now() });
             saveHistory();
             updateHistoryUI();
        }
    };

    // --- Event Listeners ---

    // 1. Handle File Upload (local file selection)
    uploadInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            // Create a temporary URL for the file object
            const fileURL = URL.createObjectURL(file);
            playVideo(file.name, fileURL);
            addToPlaylistBtn.disabled = false;
            // Store the file object temporarily if needed for adding to playlist later
            uploadInput.currentFile = file; 
        }
    });

    // 2. Add current video to Playlist
    addToPlaylistBtn.addEventListener('click', () => {
        if (currentVideoFile && !currentPlaylist.some(item => item.url === currentVideoFile.url)) {
            // Note: URL.createObjectURL is used, which is only valid for the current browser session.
            currentPlaylist.push(currentVideoFile);
            savePlaylist();
            updatePlaylistUI();
        }
    });

    // 3. Play video from Playlist or History
    document.addEventListener('click', (e) => {
        if (e.target.parentElement === playlistUl || e.target.parentElement === historyUl) {
            const name = e.target.textContent.split(' (')[0]; // Extract name without timestamp for history
            playVideo(name, e.target.dataset.url);
        }
    });
    
    // 4. Delete Video from Playlist
    deleteVideoBtn.addEventListener('click', () => {
        if (currentVideoFile) {
            const urlToDelete = currentVideoFile.url;
            
            // Remove from current playlist
            currentPlaylist = currentPlaylist.filter(item => item.url !== urlToDelete);
            savePlaylist();
            
            // Optionally remove from history
            // watchHistory = watchHistory.filter(item => item.url !== urlToDelete); 
            // saveHistory();
            
            // Revoke the temporary object URL to free memory
            URL.revokeObjectURL(urlToDelete); 

            // Clear the player and reset state
            videoPlayer.src = '';
            currentVideoFile = null;
            addToPlaylistBtn.disabled = true;
            deleteVideoBtn.disabled = true;

            updatePlaylistUI();
            
            // Auto-play next video if available
            if (currentPlaylist.length > 0) {
                const nextVideo = currentPlaylist[0];
                playVideo(nextVideo.name, nextVideo.url);
            }
        }
    });

    // 5. Background Color Change
    bgColorPicker.addEventListener('input', (e) => {
        document.body.style.backgroundColor = e.target.value;
    });

    // 6. Initialize UI on load
    updatePlaylistUI();
    updateHistoryUI();
});