const audio = document.querySelector("#audio");
const canvas = document.querySelector("#waveform");
const context = canvas.getContext("2d");
const playButton = document.querySelector("#play-button");
const previousButton = document.querySelector("#previous-button");
const nextButton = document.querySelector("#next-button");
const timeLabel = document.querySelector("#music-time");
const currentTrackLabel = document.querySelector("#current-track");
const songCover = document.querySelector("#song-cover");

const playlist = window.getMusicPlaylist();
let currentTrack = 0;

const savedPlayback = JSON.parse(localStorage.getItem("now-playing") || "null");

if (savedPlayback?.src) {
  const savedIndex = playlist.findIndex((track) => track.src === savedPlayback.src);
  if (savedIndex !== -1) currentTrack = savedIndex;
}

function savePlayback() {
  localStorage.setItem("now-playing", JSON.stringify({
    src: playlist[currentTrack].src,
    time: audio.currentTime || 0,
    playing: !audio.paused,
  }));
}

if (savedPlayback?.src) {
  audio.addEventListener("loadedmetadata", function restorePlaybackPosition() {
    if (playlist[currentTrack].src === savedPlayback.src && Number.isFinite(savedPlayback.time)) {
      audio.currentTime = savedPlayback.time;
    }
  }, { once: true });
}

function updateTrackDisplay() {
  const track = playlist[currentTrack];
  audio.src = track.src;
  currentTrackLabel.textContent = track.title;
  songCover.src = track.cover;
  songCover.alt = `Ảnh bìa: ${track.title}`;
}

updateTrackDisplay();

let audioContext;
let analyser;
let source;
let animationId;

function setupAudio() {
  if (audioContext) return;

  audioContext = new AudioContext();
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 256;

  source = audioContext.createMediaElementSource(audio);
  source.connect(analyser);
  analyser.connect(audioContext.destination);
}

function drawWave() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const scale = window.devicePixelRatio || 1;

  canvas.width = width * scale;
  canvas.height = height * scale;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, width, height);

  const values = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(values);

  const barsPerSide = 24;
  const totalBars = barsPerSide * 2 + 1;
  const gap = 4;
  const barWidth = (width - gap * (totalBars - 1)) / totalBars;

  for (let distance = 0; distance <= barsPerSide; distance++) {
    // Cột giữa lấy tần số thấp; càng ra hai bên càng lấy tần số cao.
    const index = Math.min(
      values.length - 1,
      Math.floor((distance / barsPerSide) * (values.length - 1)),
    );
    const amount = values[index] / 255;
    const barHeight = Math.max(4, amount * height * 0.85);

    const y = (height - barHeight) / 2;
    context.fillStyle = "#a5c0a1";

    const positions = distance === 0 ? [barsPerSide] : [barsPerSide - distance, barsPerSide + distance];
    positions.forEach((position) => {
      const x = position * (barWidth + gap);
      context.beginPath();
      context.roundRect(x, y, barWidth, barHeight, barWidth / 2);
      context.fill();
    });
  }

  animationId = requestAnimationFrame(drawWave);
}

async function playCurrentTrack() {
  setupAudio();
  await audioContext.resume();
  await audio.play();
  playButton.textContent = "❚❚";
  playButton.setAttribute("aria-label", "Tạm dừng nhạc");
  drawWave();
}

function pauseTrack() {
  audio.pause();
  playButton.textContent = "▶";
  playButton.setAttribute("aria-label", "Phát nhạc");
  cancelAnimationFrame(animationId);
}

async function changeTrack(direction, shouldPlay = !audio.paused) {
  currentTrack = (currentTrack + direction + playlist.length) % playlist.length;
  updateTrackDisplay();
  audio.load();
  timeLabel.textContent = "0:00";

  if (shouldPlay) {
    try {
      await playCurrentTrack();
    } catch (error) {
      pauseTrack();
    }
  }
}

playButton.addEventListener("click", async () => {
  if (audio.paused) {
    try {
      await playCurrentTrack();
    } catch (error) {
      playButton.textContent = "▶";
      playButton.setAttribute("aria-label", "Phát nhạc");
    }
  } else {
    pauseTrack();
  }
});

previousButton.addEventListener("click", () => changeTrack(-1));
nextButton.addEventListener("click", () => changeTrack(1));

audio.addEventListener("timeupdate", () => {
  const minutes = Math.floor(audio.currentTime / 60);
  const seconds = Math.floor(audio.currentTime % 60).toString().padStart(2, "0");
  timeLabel.textContent = `${minutes}:${seconds}`;
  savePlayback();
});

audio.addEventListener("play", savePlayback);
audio.addEventListener("pause", savePlayback);
window.addEventListener("pagehide", savePlayback);

audio.addEventListener("ended", () => {
  changeTrack(1, true);
});

async function startMusicOnLoad() {
  setupAudio();

  try {
    await audioContext.resume();
    await audio.play();

    playButton.textContent = "❚❚";
    playButton.setAttribute("aria-label", "Tạm dừng nhạc");
    drawWave();
  } catch (error) {
    // Trình duyệt chặn tự phát có tiếng.
    playButton.textContent = "▶";
    playButton.setAttribute("aria-label", "Phát nhạc");
  }
}

window.addEventListener("load", startMusicOnLoad);
