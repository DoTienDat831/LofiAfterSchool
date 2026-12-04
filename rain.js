const rainButtons = [...document.querySelectorAll('.rain-toggle')];
const rainTargets = [...document.querySelectorAll('.hero.wrap, .playlist-page, .art-page')];
const rainModeKey = 'rain-mode';
const rainCanvases = rainTargets.map((target) => {
  const canvas = document.createElement('canvas');
  canvas.className = 'rain-layer';
  canvas.setAttribute('aria-hidden', 'true');
  target.append(canvas);
  return { target, canvas, context: canvas.getContext('2d'), drops: [] };
});

let rainEnabled = localStorage.getItem(rainModeKey) === 'on';
let rainFrame = 0;

function createDrop(width, height, startAbove = false) {
  const length = 16 + Math.random() * 18;
  return {
    x: Math.random() * width,
    y: startAbove ? -length - Math.random() * height : Math.random() * height,
    length,
    speed: 4 + Math.random() * 5,
    drift: -0.9 + Math.random() * 1.8,
    opacity: 0.24 + Math.random() * 0.38,
  };
}

function resizeRain(layer) {
  const { target, canvas, context } = layer;
  const width = window.innerWidth;
  const height = target.clientHeight;
  const scale = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);

  const count = Math.max(35, Math.min(180, Math.round((width * height) / 8500)));
  layer.dropLimit = count;
  layer.drops = Array.from({ length: count }, () => createDrop(width, height));
}

function drawRain() {
  rainCanvases.forEach((layer) => {
    const width = window.innerWidth;
    const height = layer.target.clientHeight;
    const context = layer.context;
    context.save();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, layer.canvas.width, layer.canvas.height);
    context.restore();
    context.lineWidth = 1.6;
    const rainColor = document.body.classList.contains('dark')
      ? '190, 222, 239'
      : '37, 58, 72';

    layer.drops.forEach((drop) => {
      context.beginPath();
      context.strokeStyle = `rgba(${rainColor}, ${drop.opacity})`;
      context.moveTo(drop.x, drop.y);
      context.lineTo(drop.x + drop.drift * 1.5, drop.y + drop.length);
      context.stroke();

      drop.x += drop.drift;
      drop.y += drop.speed;
    });

    layer.drops = layer.drops.filter((drop) => drop.y <= height + drop.length);
    while (layer.drops.length < layer.dropLimit) {
      layer.drops.push(createDrop(width, height, true));
    }
  });

  rainFrame = requestAnimationFrame(drawRain);
}

function setRainMode(enabled) {
  rainEnabled = enabled;
  localStorage.setItem(rainModeKey, enabled ? 'on' : 'off');
  rainButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-label', enabled ? 'Tắt chế độ mưa' : 'Bật chế độ mưa');
    button.title = enabled ? 'Tắt Rain mode' : 'Rain mode';
  });

  cancelAnimationFrame(rainFrame);
  if (enabled) {
    rainCanvases.forEach(resizeRain);
    rainFrame = requestAnimationFrame(drawRain);
  } else {
    rainCanvases.forEach(({ canvas, context }) => {
      context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    });
  }
}

rainButtons.forEach((button) => {
  button.addEventListener('click', () => setRainMode(!rainEnabled));
});

window.addEventListener('resize', () => {
  if (rainEnabled) rainCanvases.forEach(resizeRain);
});

setRainMode(rainEnabled);
