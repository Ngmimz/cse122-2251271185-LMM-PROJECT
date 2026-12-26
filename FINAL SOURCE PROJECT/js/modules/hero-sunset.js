/* =====================================================================
   StemQuest — js/modules/hero-sunset.js (trang chủ)
   Bảng đèn chữ STEM vẽ bằng Canvas 2D: mặt trời lặn, trời tối dần,
   bốn chữ S, T, E, M lần lượt bật sáng.
   - Giao diện sáng là ban ngày, giao diện tối là ban đêm: bấm nút đổi giao diện thì cảnh chạy theo.
   - Mỗi tab mới, cảnh tự chạy một lượt. Ai chưa từng chọn giao diện thì cả trang cũng chuyển
     từ sáng sang tối: script trong <head> của index.html đánh dấu bằng thuộc tính data-sunset.
     Ai đã chọn giao diện sáng thì cảnh đứng yên ở ban ngày.
   ===================================================================== */

const HOLD = 0.7; // giây đứng ở ban ngày trước khi mặt trời lặn
const SUNSET = 3.2; // giây để đi hết từ ngày sang đêm
const SUNRISE = 1.6;
const THEME_SWITCH = 0.46; // mặt trời chạm chân trời thì cả trang chuyển tối
const SEEN_KEY = 'stemquest_sunset'; // sessionStorage: tab này đã xem cảnh mở đầu

/* Mỗi màu có 3 mốc: ban ngày, hoàng hôn, ban đêm */
const SKY_TOP = [[132, 190, 242], [62, 66, 128], [6, 10, 20]];
const SKY_LOW = [[226, 241, 255], [246, 156, 96], [22, 34, 64]];
const HILL_FAR = [[158, 197, 190], [112, 84, 118], [18, 27, 48]];
const HILL_NEAR = [[112, 168, 142], [66, 56, 92], [11, 17, 32]];
const SUN = [[255, 208, 84], [255, 128, 66], [255, 128, 66]];
const LAMP_OFF = [84, 98, 122];
const WHITE = [255, 255, 255];

const GLYPHS = [
  { token: '--stem-s', rows: ['.#######.', '#########', '##.....##', '##.......', '##.......', '.#######.', '.#######.', '.......##', '.......##', '.......##', '##.....##', '#########', '.#######.'] },
  { token: '--stem-t', rows: ['#########', '#########', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...'] },
  { token: '--stem-e', rows: ['#########', '#########', '##.......', '##.......', '##.......', '#######..', '#######..', '##.......', '##.......', '##.......', '##.......', '#########', '#########'] },
  { token: '--stem-m', rows: ['##.......##', '###.....###', '####...####', '##.##.##.##', '##..###..##', '##...#...##', '##.......##', '##.......##', '##.......##', '##.......##', '##.......##', '##.......##', '##.......##'] }
];
const ROWS = 13;
const GAP = 2; // số cột trống giữa hai chữ
const COLS = GLYPHS.reduce((sum, glyph) => sum + glyph.rows[0].length + GAP, -GAP);

const clamp = (value) => Math.max(0, Math.min(1, value));
const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((channel, i) => channel + (b[i] - channel) * t);
const rgba = (color, alpha = 1) => `rgba(${color.map(Math.round).join(',')},${alpha})`;
/** Màu tại một thời điểm: 0 là ngày, 0.5 là hoàng hôn, 1 là đêm. */
const at = (stops, night) => (night < 0.5 ? mix(stops[0], stops[1], night * 2) : mix(stops[1], stops[2], night * 2 - 1));

function readColor(token) {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

export function initHeroSunset(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const root = document.documentElement;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isDark = () => root.getAttribute('data-theme') === 'dark';
  const colors = GLYPHS.map((glyph) => readColor(glyph.token));
  const stars = Array.from({ length: 80 }, () => ({
    x: Math.random(), y: Math.random() ** 1.4 * 0.44, size: 0.6 + Math.random() * 1.1, phase: Math.random() * 6.28
  }));

  const seen = sessionStorage.getItem(SEEN_KEY);
  sessionStorage.setItem(SEEN_KEY, 'yes');

  let intro = root.hasAttribute('data-sunset'); // cả trang đang chờ chuyển sang tối
  let night = seen && isDark() ? 1 : 0; // 0 là ban ngày, 1 là ban đêm
  let hold = seen ? 0 : HOLD;
  let clock = 0;
  let last = 0;
  let raf = 0;
  let onScreen = true;
  let pointer = null;

  /* ---------- Vẽ một khung hình theo giá trị night ---------- */
  function fitCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width, height };
  }

  function drawSky(width, height, horizon) {
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, rgba(at(SKY_TOP, night)));
    sky.addColorStop(1, rgba(at(SKY_LOW, night)));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const starlight = smooth((night - 0.6) / 0.4);
    if (starlight > 0) {
      ctx.fillStyle = '#FFFFFF';
      stars.forEach((star) => {
        ctx.globalAlpha = starlight * (0.5 + 0.35 * Math.sin(clock * 1.4 + star.phase));
        ctx.beginPath();
        ctx.arc(star.x * width, star.y * height, star.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
  }

  function drawSun(width, height, horizon) {
    const radius = height * 0.085;
    const top = height * 0.2;
    const y = top + (horizon + radius * 1.6 - top) * smooth(night / 0.62);
    const x = width * 0.79;
    const color = at(SUN, night);
    const halo = ctx.createRadialGradient(x, y, radius * 0.6, x, y, radius * 5);
    halo.addColorStop(0, rgba(color, 0.55));
    halo.addColorStop(1, rgba(color, 0));
    ctx.globalAlpha = 1 - smooth((night - 0.5) / 0.2);
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, horizon);
    ctx.globalAlpha = 1;
    ctx.fillStyle = rgba(color);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHills(width, height, horizon) {
    const layer = (stops, base, wave) => {
      ctx.fillStyle = rgba(at(stops, night));
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width + 8; x += 8) ctx.lineTo(x, base - wave(x / width));
      ctx.lineTo(width, height);
      ctx.fill();
    };
    layer(HILL_FAR, horizon, (t) => height * (0.05 + 0.035 * Math.sin(t * 5.2 + 0.6) + 0.015 * Math.sin(t * 13)));
    layer(HILL_NEAR, horizon, () => 0);
  }

  function drawLetters(width, horizon) {
    const cell = Math.floor(Math.min((width * 0.88) / COLS, (horizon * 0.58) / ROWS));
    const top = horizon - ROWS * cell;
    let left = Math.round((width - COLS * cell) / 2);

    GLYPHS.forEach((glyph, index) => {
      const cols = glyph.rows[0].length;
      const lit = smooth((night - 0.6 - index * 0.085) / 0.1); // S sáng trước, rồi tới T, E, M
      const color = mix(mix(LAMP_OFF, colors[index], 0.5), mix(colors[index], WHITE, 0.2), lit);

      if (lit > 0) {
        const cx = left + (cols * cell) / 2;
        const glow = (y, radius, squash, alpha) => {
          ctx.save();
          ctx.translate(cx, y);
          ctx.scale(1, squash);
          const light = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
          light.addColorStop(0, rgba(colors[index], alpha * lit));
          light.addColorStop(1, rgba(colors[index], 0));
          ctx.fillStyle = light;
          ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
          ctx.restore();
        };
        glow(top + (ROWS * cell) / 2, ROWS * cell * 0.85, 1, 0.4); // quầng sáng quanh chữ
        glow(horizon + cell * 1.6, cols * cell * 0.8, 0.22, 0.6); // ánh đèn hắt xuống đất
      }

      ctx.fillStyle = rgba(color);
      glyph.rows.forEach((line, row) => {
        for (let col = 0; col < cols; col += 1) {
          if (line[col] !== '#') continue;
          const x = left + (col + 0.5) * cell;
          const y = top + (row + 0.5) * cell;
          let size = Math.max(2, cell - 2);
          if (pointer) size += Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / 70) * 2;
          ctx.fillRect(x - size / 2, y - size / 2, size, size);
        }
      });
      left += (cols + GAP) * cell;
    });
  }

  function draw() {
    const { width, height } = fitCanvas();
    if (!width || !height) return;
    const horizon = Math.round(height * 0.82);
    drawSky(width, height, horizon);
    drawSun(width, height, horizon);
    drawHills(width, height, horizon);
    drawLetters(width, horizon);
  }

  /* ---------- Thời gian ---------- */
  function endIntro(goDark) {
    if (!intro) return;
    intro = false;
    root.removeAttribute('data-sunset');
    if (!goDark) return;
    // Trình duyệt mới làm mờ chồng hai giao diện (thời lượng ở student.css), trình duyệt cũ đổi ngay
    const turnDark = () => root.setAttribute('data-theme', 'dark');
    if (document.startViewTransition) document.startViewTransition(turnDark);
    else turnDark();
  }

  function frame(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    clock += dt;
    if (hold > 0) {
      hold -= dt;
    } else if (intro || isDark()) {
      night = Math.min(1, night + dt / SUNSET);
    } else {
      night = Math.max(0, night - dt / SUNRISE);
    }
    if (night >= THEME_SWITCH) endIntro(true);
    draw();
    // Ban ngày không có gì chuyển động thì nghỉ vẽ. Lượt mở đầu chạy cả khi khung nằm dưới màn hình điện thoại.
    raf = 0;
    if (intro || (onScreen && (night > 0 || isDark()))) start();
  }

  function start() {
    if (raf || document.hidden) return;
    if (calm.matches) {
      night = isDark() ? 1 : 0;
      draw();
      return;
    }
    raf = window.requestAnimationFrame(frame);
  }

  const redraw = () => { if (!raf) draw(); };
  canvas.addEventListener('pointermove', (event) => {
    const box = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
    redraw();
  });
  canvas.addEventListener('pointerleave', () => { pointer = null; redraw(); });
  window.addEventListener('resize', redraw);
  document.addEventListener('themechange', () => {
    hold = 0;
    endIntro(false); // người xem tự chọn giao diện giữa chừng thì theo lựa chọn đó
    last = 0;
    start();
  });
  document.addEventListener('visibilitychange', () => { last = 0; start(); });
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen && !raf) { last = 0; start(); }
  }).observe(canvas);

  start();
}
