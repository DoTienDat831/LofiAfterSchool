const articleAudio = document.querySelector('#article-audio');
const nowPlayingTitle = document.querySelector('#now-playing-title');
const nowPlayingCover = document.querySelector('#now-playing-cover');
const nowPlayingTime = document.querySelector('#now-playing-time');
const nowPlayingToggle = document.querySelector('#now-playing-toggle');
const previousTrackButton = document.querySelector('#now-playing-previous');
const nextTrackButton = document.querySelector('#now-playing-next');

const articlePlaylist = window.getMusicPlaylist().map((track) => ({
  ...track,
  homeSrc: track.src,
  src: `../${track.src}`,
  cover: `../${track.cover}`,
}));

let savedPlayback = null;
try {
  savedPlayback = JSON.parse(localStorage.getItem('now-playing') || 'null');
} catch {
  localStorage.removeItem('now-playing');
}

let currentTrack = articlePlaylist.findIndex((track) => track.homeSrc === savedPlayback?.src);
if (currentTrack < 0) currentTrack = 0;

function showArticleTrack(index) {
  currentTrack = (index + articlePlaylist.length) % articlePlaylist.length;
  const track = articlePlaylist[currentTrack];
  articleAudio.src = track.src;
  articleAudio.load();
  nowPlayingTitle.textContent = track.title;
  nowPlayingCover.src = track.cover;
  nowPlayingCover.alt = `Ảnh bìa: ${track.title}`;
  nowPlayingTime.textContent = '0:00';
}

function updatePlayButton() {
  const isPlaying = !articleAudio.paused;
  nowPlayingToggle.textContent = isPlaying ? '❚❚' : '▶';
  nowPlayingToggle.setAttribute('aria-label', isPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc');
}

function saveArticlePlayback() {
  const track = articlePlaylist[currentTrack];
  localStorage.setItem('now-playing', JSON.stringify({
    src: track.homeSrc,
    time: articleAudio.currentTime || 0,
    playing: !articleAudio.paused,
  }));
}

articleAudio.addEventListener('loadedmetadata', async () => {
  const track = articlePlaylist[currentTrack];
  if (savedPlayback?.src === track.homeSrc && Number.isFinite(savedPlayback.time)) {
    articleAudio.currentTime = savedPlayback.time;
  }

  try {
    await articleAudio.play();
  } catch {
    updatePlayButton();
  }
}, { once: true });

showArticleTrack(currentTrack);

articleAudio.addEventListener('timeupdate', () => {
  const minutes = Math.floor(articleAudio.currentTime / 60);
  const seconds = Math.floor(articleAudio.currentTime % 60).toString().padStart(2, '0');
  nowPlayingTime.textContent = `${minutes}:${seconds}`;
  saveArticlePlayback();
});
articleAudio.addEventListener('play', () => {
  updatePlayButton();
  saveArticlePlayback();
});
articleAudio.addEventListener('pause', updatePlayButton);
async function changeArticleTrack(direction, shouldPlay = !articleAudio.paused) {
  showArticleTrack(currentTrack + direction);
  localStorage.setItem('now-playing', JSON.stringify({
    src: articlePlaylist[currentTrack].homeSrc,
    time: 0,
    playing: shouldPlay,
  }));

  if (shouldPlay) {
    try {
      await articleAudio.play();
    } catch {
      updatePlayButton();
    }
  } else {
    updatePlayButton();
  }
}

articleAudio.addEventListener('ended', () => changeArticleTrack(1, true));
window.addEventListener('pagehide', saveArticlePlayback);

previousTrackButton.addEventListener('click', () => changeArticleTrack(-1));
nextTrackButton.addEventListener('click', () => changeArticleTrack(1));

nowPlayingToggle.addEventListener('click', async () => {
  if (articleAudio.paused) {
    try {
      await articleAudio.play();
    } catch {
      updatePlayButton();
    }
  } else {
    articleAudio.pause();
  }
});

updatePlayButton();

const nowPlayingTab = document.querySelector('.now-playing');
const positionKey = 'now-playing-position';
let dragStart = null;

function clampTabPosition(left, top) {
  const maxLeft = Math.max(0, window.innerWidth - nowPlayingTab.offsetWidth);
  const maxTop = Math.max(0, window.innerHeight - nowPlayingTab.offsetHeight);
  return {
    left: Math.min(Math.max(0, left), maxLeft),
    top: Math.min(Math.max(0, top), maxTop),
  };
}

function setTabPosition(left, top) {
  const position = clampTabPosition(left, top);
  nowPlayingTab.style.left = `${position.left}px`;
  nowPlayingTab.style.top = `${position.top}px`;
  nowPlayingTab.style.right = 'auto';
  nowPlayingTab.style.bottom = 'auto';
}

try {
  const savedPosition = JSON.parse(localStorage.getItem(positionKey) || 'null');
  if (savedPosition && Number.isFinite(savedPosition.left) && Number.isFinite(savedPosition.top)) {
    requestAnimationFrame(() => setTabPosition(savedPosition.left, savedPosition.top));
  }
} catch {
  localStorage.removeItem(positionKey);
}

nowPlayingTab.addEventListener('pointerdown', (event) => {
  if (event.target.closest('button')) return;

  const bounds = nowPlayingTab.getBoundingClientRect();
  dragStart = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    left: bounds.left,
    top: bounds.top,
    moved: false,
  };
  nowPlayingTab.setPointerCapture(event.pointerId);
  event.preventDefault();
});

nowPlayingTab.addEventListener('pointermove', (event) => {
  if (!dragStart || event.pointerId !== dragStart.pointerId) return;

  const deltaX = event.clientX - dragStart.startX;
  const deltaY = event.clientY - dragStart.startY;
  if (!dragStart.moved && Math.hypot(deltaX, deltaY) < 4) return;

  dragStart.moved = true;
  nowPlayingTab.classList.add('is-dragging');
  setTabPosition(dragStart.left + deltaX, dragStart.top + deltaY);
});

function finishDragging(event) {
  if (!dragStart || event.pointerId !== dragStart.pointerId) return;

  if (dragStart.moved) {
    const bounds = nowPlayingTab.getBoundingClientRect();
    localStorage.setItem(positionKey, JSON.stringify({ left: bounds.left, top: bounds.top }));
  }
  dragStart = null;
  nowPlayingTab.classList.remove('is-dragging');
}

nowPlayingTab.addEventListener('pointerup', finishDragging);
nowPlayingTab.addEventListener('pointercancel', finishDragging);
window.addEventListener('resize', () => {
  const bounds = nowPlayingTab.getBoundingClientRect();
  setTabPosition(bounds.left, bounds.top);
});
