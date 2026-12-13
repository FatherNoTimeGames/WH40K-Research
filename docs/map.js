const width = 1000;
const height = 620;

function drawGalaxy() {
  const image = document.createElement('canvas');
  image.width = width;
  image.height = height;
  const ctx = image.getContext('2d');
  ctx.fillStyle = '#0b1017';
  ctx.fillRect(0, 0, width, height);

  let seed = 34021;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const glow = ctx.createRadialGradient(456, 326, 5, 456, 326, 345);
  glow.addColorStop(0, '#3e3e4c');
  glow.addColorStop(0.36, '#202a3b');
  glow.addColorStop(1, '#0b1017');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  for (let index = 0; index < 11000; index++) {
    const radius = 475 * Math.pow(random(), 1.3);
    const arm = Math.floor(random() * 4);
    const scatter = (random() - random()) * 1.4;
    const angle = arm * Math.PI / 2 + radius * 0.009 + scatter;
    const x = 465 + Math.cos(angle) * radius;
    const y = 330 + Math.sin(angle) * radius * 0.57 + (x - 465) * 0.16;
    const bright = random();
    ctx.fillStyle = index % 7 === 0 ? '#dee0c9' : '#a4b4cd';
    ctx.globalAlpha = (1 - radius / 600) * bright * 0.34;
    ctx.fillRect(x, y, bright > 0.97 ? 1.8 : 0.8, bright > 0.97 ? 1.8 : 0.8);
  }
  for (let index = 0; index < 380; index++) {
    ctx.globalAlpha = random() * 0.35;
    ctx.fillStyle = '#d6dee8';
    ctx.fillRect(random() * width, random() * height, 1, 1);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#9bafc522';
  ctx.setLineDash([3, 7]);
  for (let r = 85; r < 480; r += 88) {
    ctx.beginPath();
    ctx.ellipse(465, 330, r, r * 0.62, 0.18, 0, Math.PI * 2);
    ctx.stroke();
  }
  return image;
}

let backdrop;
export function mountMap(viewport, canvas, controls) {
  const ctx = canvas.getContext('2d');
  const pointers = new Map();
  const camera = { zoom: 1, x: width / 2, y: height / 2 };
  let markers = [];
  let gesture;
  let moved = false;

  function metrics() {
    const { clientWidth: w, clientHeight: h } = viewport;
    return { w, h, scale: Math.min(w / width, h / height) * camera.zoom };
  }

  function render() {
    const { w, h, scale } = metrics();
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(w * dpr);
    const pixelHeight = Math.round(h * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const left = w / 2 - camera.x * scale;
    const top = h / 2 - camera.y * scale;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0b1017';
    ctx.fillRect(0, 0, w, h);
    ctx.translate(left, top);
    ctx.scale(scale, scale);
    backdrop ??= drawGalaxy();
    ctx.drawImage(backdrop, 0, 0);
    for (const { button, point, system } of markers) {
      const x = left + point[0] * scale;
      const y = top + point[1] * scale;
      button.style.left = x + 'px';
      button.style.top = y + 'px';
      button.hidden = (system && camera.zoom < 1.65) || x < 0 || x > w || y < 0 || y > h;
    }
    controls.in.disabled = camera.zoom >= 4;
    controls.out.disabled = camera.zoom <= 1;
  }

  function zoom(value, x = viewport.clientWidth / 2, y = viewport.clientHeight / 2) {
    const { w, h, scale } = metrics();
    if (!scale) return;
    const prior = camera.zoom;
    camera.zoom = Math.max(1, Math.min(4, value));
    const nextScale = scale * camera.zoom / prior;
    camera.x += (x - w / 2) * (1 / scale - 1 / nextScale);
    camera.y += (y - h / 2) * (1 / scale - 1 / nextScale);
    clampCamera();
    render();
  }

  function clampCamera() {
    const { w, h, scale } = metrics();
    if (!scale) return;
    const xMargin = Math.min(width / 2, w / (2 * scale));
    const yMargin = Math.min(height / 2, h / (2 * scale));
    camera.x = Math.min(width - xMargin, Math.max(xMargin, camera.x));
    camera.y = Math.min(height - yMargin, Math.max(yMargin, camera.y));
  }

  function fit() {
    Object.assign(camera, { zoom: 1, x: width / 2, y: height / 2 });
    render();
  }

  function locate(point) {
    Object.assign(camera, { zoom: 2.4, x: point[0], y: point[1] });
    clampCamera();
    render();
  }

  function readGesture() {
    const [one, two] = pointers.values();
    if (!one) return undefined;
    if (!two) return { x: one.x, y: one.y };
    return {
      x: (one.x + two.x) / 2,
      y: (one.y + two.y) / 2,
      distance: Math.hypot(two.x - one.x, two.y - one.y)
    };
  }

  function release(event) {
    if (pointers.delete(event.pointerId)) gesture = readGesture();
  }

  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size === 2) return;
    if (!pointers.size) moved = false;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    gesture = readGesture();
  });
  viewport.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId) || !gesture) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const next = readGesture();
    const dx = next.x - gesture.x;
    const dy = next.y - gesture.y;
    if (!moved && !next.distance && Math.hypot(dx, dy) < 4) return;
    moved = true;
    if (!viewport.hasPointerCapture(event.pointerId)) viewport.setPointerCapture(event.pointerId);
    const { scale } = metrics();
    camera.x -= dx / scale;
    camera.y -= dy / scale;
    const rect = viewport.getBoundingClientRect();
    const ratio = gesture.distance ? next.distance / gesture.distance : 1;
    zoom(camera.zoom * ratio, next.x - rect.left, next.y - rect.top);
    gesture = next;
  });
  viewport.addEventListener('pointerup', release);
  viewport.addEventListener('pointercancel', release);
  viewport.addEventListener('lostpointercapture', release);
  viewport.addEventListener('pointerleave', event => {
    if (!viewport.hasPointerCapture(event.pointerId)) release(event);
  });
  viewport.addEventListener('click', event => {
    if (moved) event.stopPropagation();
    moved = false;
  }, true);
  viewport.addEventListener('keydown', event => {
    const steps = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -30], ArrowDown: [0, 30] };
    if (event.key in steps) {
      const [dx, dy] = steps[event.key];
      camera.x += dx / camera.zoom;
      camera.y += dy / camera.zoom;
      clampCamera();
      render();
    } else if (event.key === '+' || event.key === '=') zoom(camera.zoom * 1.35);
    else if (event.key === '-') zoom(camera.zoom / 1.35);
    else if (event.key === 'Home') fit();
    else return;
    event.preventDefault();
  });
  controls.in.addEventListener('click', () => zoom(camera.zoom * 1.35));
  controls.out.addEventListener('click', () => zoom(camera.zoom / 1.35));
  controls.reset.addEventListener('click', fit);
  const resize = new ResizeObserver(() => {
    clampCamera();
    render();
  });
  resize.observe(viewport);
  return {
    setMarkers(items) { markers = items; render(); },
    locate,
    dispose() { resize.disconnect(); }
  };
}
