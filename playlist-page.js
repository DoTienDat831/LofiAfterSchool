const playlist = window.getMusicPlaylist();
const audio = document.querySelector('#playlist-audio');
const cover = document.querySelector('#current-cover');
const title = document.querySelector('#current-title');
const artist = document.querySelector('#current-artist');
const currentTimeLabel = document.querySelector('#current-time');
const durationLabel = document.querySelector('#current-duration');
const playButton = document.querySelector('#toggle-playback');
const canvas = document.querySelector('#playlist-waveform');
const canvasContext = canvas.getContext('2d');
const trackList = document.querySelector('#track-list');
const trackCount = document.querySelector('#track-count');

let savedPlayback = null;
try {
  savedPlayback = JSON.parse(localStorage.getItem('now-playing') || 'null');
} catch {
  localStorage.removeItem('now-playing');
}

let currentTrackIndex = playlist.findIndex((track) => track.src === savedPlayback?.src);
if (currentTrackIndex < 0) currentTrackIndex = 0;

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '--:--';
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function trackParts(trackTitle) {
  const separator = trackTitle.indexOf(' - ');
  if (separator < 0) return { artist: '', title: trackTitle };
  return {
    artist: trackTitle.slice(0, separator),
    title: trackTitle.slice(separator + 3),
  };
}

function savePlayback() {
  localStorage.setItem('now-playing', JSON.stringify({
    src: playlist[currentTrackIndex].src,
    time: audio.currentTime || 0,
    playing: !audio.paused,
  }));
}

function renderTrackList() {
  trackCount.textContent = `${playlist.length} TRACKS`;

  playlist.forEach((track, index) => {
    const row = document.createElement('button');
    row.className = 'track-row';
    row.type = 'button';
    row.dataset.trackIndex = String(index);

    const number = document.createElement('span');
    number.className = 'track-number';
    number.textContent = String(index + 1).padStart(2, '0');

    const titleCell = document.createElement('span');
    titleCell.className = 'track-title-cell';

    const image = document.createElement('img');
    image.src = track.cover;
    image.alt = '';
    image.loading = 'lazy';

    const text = document.createElement('span');
    text.className = 'track-title-text';
    const parts = trackParts(track.title);
    const trackName = document.createElement('strong');
    trackName.textContent = parts.title;
    const trackArtist = document.createElement('small');
    trackArtist.textContent = parts.artist;
    text.append(trackName, trackArtist);
    titleCell.append(image, text);

    const duration = document.createElement('span');
    duration.className = 'track-duration';
    duration.textContent = '--:--';

    row.append(number, titleCell, duration);
    row.addEventListener('click', () => selectTrack(index, true));
    trackList.append(row);

    const metadata = new Audio();
    metadata.preload = 'metadata';
    metadata.src = track.src;
    metadata.addEventListener('loadedmetadata', () => {
      duration.textContent = formatTime(metadata.duration);
    }, { once: true });
    metadata.addEventListener('error', () => {
      duration.textContent = '--:--';
    }, { once: true });
  });
}

function updateCurrentTrack() {
  const track = playlist[currentTrackIndex];
  const parts = trackParts(track.title);
  cover.src = track.cover;
  cover.alt = `Ảnh bìa: ${track.title}`;
  title.textContent = parts.title;
  artist.textContent = parts.artist;
  document.querySelectorAll('.track-row').forEach((row, index) => {
    row.classList.toggle('is-current', index === currentTrackIndex);
    row.setAttribute('aria-current', index === currentTrackIndex ? 'true' : 'false');
  });
}

function setPlayButton() {
  const playing = !audio.paused;
  playButton.textContent = playing ? '❚❚' : '▶';
  playButton.setAttribute('aria-label', playing ? 'Tạm dừng nhạc' : 'Phát nhạc');
}

let audioContext;
let analyser;
let source;
let animationFrame;

function setupAnalyser() {
  if (audioContext) return;
  audioContext = new AudioContext();
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 256;
  source = audioContext.createMediaElementSource(audio);
  source.connect(analyser);
  analyser.connect(audioContext.destination);
}

function drawCava() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const scale = window.devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  canvasContext.setTransform(scale, 0, 0, scale, 0, 0);
  canvasContext.clearRect(0, 0, width, height);

  const values = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(values);
  const barsPerSide = 24;
  const totalBars = barsPerSide * 2 + 1;
  const gap = 3;
  const barWidth = (width - gap * (totalBars - 1)) / totalBars;

  for (let distance = 0; distance <= barsPerSide; distance++) {
    // Mỗi khoảng cách từ tâm dùng cùng biên độ cho hai phía.
    const frequencyIndex = Math.min(
      values.length - 1,
      Math.floor((distance / barsPerSide) * (values.length - 1)),
    );
    const barHeight = Math.max(3, (values[frequencyIndex] / 255) * height * 0.88);
    const positions = distance === 0
      ? [barsPerSide]
      : [barsPerSide - distance, barsPerSide + distance];

    positions.forEach((position) => {
      const x = position * (barWidth + gap);
      const y = (height - barHeight) / 2;
      canvasContext.fillStyle = '#49674f';
      canvasContext.beginPath();
      canvasContext.roundRect(x, y, barWidth, barHeight, barWidth / 2);
      canvasContext.fill();
    });
  }

  animationFrame = requestAnimationFrame(drawCava);
}

async function playAudio() {
  setupAnalyser();
  await audioContext.resume();
  await audio.play();
  setPlayButton();
  cancelAnimationFrame(animationFrame);
  drawCava();
}

function pauseAudio() {
  audio.pause();
  setPlayButton();
  cancelAnimationFrame(animationFrame);
}

async function selectTrack(index, shouldPlay = !audio.paused) {
  currentTrackIndex = (index + playlist.length) % playlist.length;
  audio.src = playlist[currentTrackIndex].src;
  audio.load();
  currentTimeLabel.textContent = '0:00';
  updateCurrentTrack();
  savePlayback();

  if (shouldPlay) {
    try {
      await playAudio();
    } catch {
      pauseAudio();
    }
  } else {
    setPlayButton();
  }
}

renderTrackList();
updateCurrentTrack();

audio.addEventListener('loadedmetadata', () => {
  durationLabel.textContent = formatTime(audio.duration);
  if (playlist[currentTrackIndex].src === savedPlayback?.src && Number.isFinite(savedPlayback?.time)) {
    audio.currentTime = savedPlayback.time;
  }
  playAudio().catch(setPlayButton);
}, { once: true });

audio.addEventListener('timeupdate', () => {
  currentTimeLabel.textContent = formatTime(audio.currentTime);
  durationLabel.textContent = formatTime(audio.duration);
  savePlayback();
});
audio.addEventListener('play', () => {
  setPlayButton();
  savePlayback();
});
audio.addEventListener('pause', () => {
  setPlayButton();
  savePlayback();
});
audio.addEventListener('ended', () => selectTrack(currentTrackIndex + 1, true));
window.addEventListener('pagehide', savePlayback);

playButton.addEventListener('click', () => {
  if (audio.paused) playAudio().catch(setPlayButton);
  else pauseAudio();
});
document.querySelector('#previous-track').addEventListener('click', () => selectTrack(currentTrackIndex - 1));
document.querySelector('#next-track').addEventListener('click', () => selectTrack(currentTrackIndex + 1));

audio.src = playlist[currentTrackIndex].src;
audio.load();
