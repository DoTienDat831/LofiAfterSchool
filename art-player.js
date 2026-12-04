const artAudio = document.querySelector('#art-audio');
const artPlayButton = document.querySelector('#art-play');
const artTime = document.querySelector('#art-time');

function updateArtPlayer() {
  const playing = !artAudio.paused;
  artPlayButton.textContent = playing ? '❚❚' : '▶';
  artPlayButton.setAttribute('aria-label', playing ? 'Tạm dừng nhạc' : 'Phát nhạc');
}

function formatArtTime(seconds) {
  if (!Number.isFinite(seconds)) return '0:00';
  return `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;
}

artPlayButton.addEventListener('click', async () => {
  if (artAudio.paused) {
    try {
      await artAudio.play();
    } catch {
      updateArtPlayer();
    }
  } else {
    artAudio.pause();
  }
});

artAudio.addEventListener('play', updateArtPlayer);
artAudio.addEventListener('pause', updateArtPlayer);
artAudio.addEventListener('timeupdate', () => {
  artTime.textContent = formatArtTime(artAudio.currentTime);
});
artAudio.addEventListener('ended', () => {
  artAudio.currentTime = 0;
  updateArtPlayer();
});

artAudio.play().catch(updateArtPlayer);
