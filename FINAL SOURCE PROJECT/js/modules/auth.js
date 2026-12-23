/* =====================================================================
   StemQuest — js/modules/auth.js (SV1)
   1. Trang chủ (index.html): Đồng bộ header theo phiên, thanh DEMO,
      nút đổi giao diện Sáng/Tối & vẽ Canvas núi ma trận điểm ảnh Halftone.
   2. Trang Đăng nhập (pages/login.html): Điền nhanh tài khoản demo,
      kiểm tra hợp lệ Username/Email + Mật khẩu, xác thực qua api.js.
   ===================================================================== */
import { getAll } from '../api.js';
import {
  initApp,
  getCurrentUser,
  setCurrentUser,
  logout,
  getTheme,
  setTheme,
  pageUrl,
  ROLE_HOME,
  ROLE_LABELS,
  ICONS,
  escapeHTML,
  isValidEmail,
  setFieldError,
  showToast,
  confirmDialog
} from '../main.js';

/* ---------- Tiện ích đọc biến màu CSS hiện hành ---------- */
function readToken(name, fallback) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

/* ---------- Kiểm tra đường dẫn redirect nội bộ an toàn ---------- */
function safeRedirectTarget(rawRedirect, fallbackRole) {
  const defaultHref = pageUrl(ROLE_HOME[fallbackRole] || 'student-dashboard');
  if (!rawRedirect) return defaultHref;
  const trimmed = String(rawRedirect).trim();
  if (!trimmed || trimmed.startsWith('//') || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return defaultHref;
  }
  try {
    const resolved = new URL(trimmed, window.location.origin);
    if (resolved.origin !== window.location.origin) return defaultHref;
    if (resolved.pathname.endsWith('/login.html') || resolved.pathname.endsWith('/403.html')) {
      return defaultHref;
    }
    // Trang của vai trò khác thì về Dashboard của mình, tránh rơi vào 403
    const page = resolved.pathname.split('/').pop();
    const owner = (/^(student|teacher|admin)-/.exec(page) || [])[1];
    const allowed = !owner || owner === fallbackRole || (owner === 'teacher' && fallbackRole === 'admin');
    if (!allowed || (page === 'notifications.html' && fallbackRole === 'guest')) return defaultHref;
    return resolved.pathname + resolved.search + resolved.hash;
  } catch {
    return defaultHref;
  }
}

/* =====================================================================
   PHẦN 1 — TRANG CHỦ (index.html): Header phiên & Canvas Núi Halftone
   ===================================================================== */
function syncLandingHeader() {
  const navList = document.querySelector('.st-nav-list');
  if (!navList) return;

  const user = getCurrentUser();
  const isDark = getTheme() === 'dark';

  // Nút chuyển giao diện Sáng/Tối ngay trên thanh điều hướng trang chủ
  const themeBtnHTML = `
    <li>
      <button type="button" class="icon-btn" id="landing-theme-toggle"
        aria-label="${isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}">
        ${isDark ? ICONS.sun : ICONS.moon}
      </button>
    </li>`;

  if (user) {
    const dashboardHref = pageUrl(ROLE_HOME[user.role] || 'student-dashboard');
    const roleLabel = ROLE_LABELS[user.role] || user.role;
    navList.innerHTML = `
      <li><a class="btn btn-ghost" href="${pageUrl('visitor-stem-overview')}">Giới thiệu STEM</a></li>
      ${themeBtnHTML}
      <li>
        <a class="btn btn-primary" href="${dashboardHref}">
          ${escapeHTML(user.fullName)} · ${escapeHTML(roleLabel)}
        </a>
      </li>
      <li><button type="button" class="btn btn-secondary" id="landing-logout-btn">Đăng xuất</button></li>`;

    const logoutBtn = document.getElementById('landing-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        const ok = await confirmDialog('Bạn có chắc muốn đăng xuất khỏi StemQuest?', { confirmText: 'Đăng xuất' });
        if (ok) logout();
      });
    }

    // Cập nhật nút CTA chính ở khu vực Hero theo vai trò đang đăng nhập
    const primaryCta = document.querySelector('.st-hero-actions .btn-primary');
    if (primaryCta) {
      primaryCta.href = dashboardHref;
      primaryCta.textContent = `Vào không gian ${roleLabel}`;
    }
  } else {
    navList.innerHTML = `
      <li><a class="btn btn-ghost" href="${pageUrl('visitor-stem-overview')}">Giới thiệu STEM</a></li>
      ${themeBtnHTML}
      <li><a class="btn btn-secondary" href="${pageUrl('login')}">Đăng nhập</a></li>
      <li><a class="btn btn-primary" href="${pageUrl('register')}">Đăng ký</a></li>`;
  }

  const themeToggle = document.getElementById('landing-theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = getTheme() === 'dark' ? 'light' : 'dark';
      setTheme(next);
      syncLandingHeader();
    });
  }
}

/* ---------- Canvas Hero: nền sao Warp Speed + chữ STEM halftone ---------- */

// Mỗi chữ là một ma trận 13 hàng, mỗi dấu # là một chấm tròn
const STEM_GLYPHS = [
  {
    token: '--stem-s',
    fallback: '#10B981',
    rows: [
      '.#######.',
      '#########',
      '##.....##',
      '##.......',
      '##.......',
      '.#######.',
      '.#######.',
      '.......##',
      '.......##',
      '.......##',
      '##.....##',
      '#########',
      '.#######.'
    ]
  },
  {
    token: '--stem-t',
    fallback: '#0EA5E9',
    rows: [
      '#########',
      '#########',
      '...###...',
      '...###...',
      '...###...',
      '...###...',
      '...###...',
      '...###...',
      '...###...',
      '...###...',
      '...###...',
      '...###...',
      '...###...'
    ]
  },
  {
    token: '--stem-e',
    fallback: '#F97316',
    rows: [
      '#########',
      '#########',
      '##.......',
      '##.......',
      '##.......',
      '#######..',
      '#######..',
      '##.......',
      '##.......',
      '##.......',
      '##.......',
      '#########',
      '#########'
    ]
  },
  {
    token: '--stem-m',
    fallback: '#8B5CF6',
    rows: [
      '##.......##',
      '###.....###',
      '####...####',
      '##.##.##.##',
      '##..###..##',
      '##...#...##',
      '##.......##',
      '##.......##',
      '##.......##',
      '##.......##',
      '##.......##',
      '##.......##',
      '##.......##'
    ]
  }
];
const GLYPH_ROWS = STEM_GLYPHS[0].rows.length;
const GLYPH_GAP = 2; // số cột trống giữa hai chữ
const GLYPH_COLS = STEM_GLYPHS.reduce((sum, glyph) => sum + glyph.rows[0].length + GLYPH_GAP, -GLYPH_GAP);

const STAR_COUNT = 140;
const STAR_DRIFT = 0.045; // quãng đường một ngôi sao đi trong 1 giây ở tốc độ x1.0
const WARP_MIN = 1;
const WARP_MAX = 12;
const WARP_IDLE_LABEL = 'Giữ để tăng tốc · x1.0';
const HOVER_RADIUS = 92;

const lerp = (from, to, ratio) => from + (to - from) * ratio;
const rgba = ([r, g, b], alpha) => `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`;

function initHeroHalftoneCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  const hero = canvas.closest('.st-hero');
  const slot = canvas.closest('.st-hero-visual');
  if (!ctx || !hero || !slot) return;

  const heroText = hero.querySelector('.st-hero-text');
  const warpBtn = document.getElementById('hero-warp-btn');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const view = { width: 0, height: 0, dpr: 1, centerX: 0, centerY: 0, cell: 0 };
  const pointer = { x: 0, y: 0, active: false, power: 0 };
  let dotGroups = []; // các chấm của chữ STEM, gom theo màu để vẽ nhanh
  let glowLayer = null; // quầng sáng của chữ, vẽ sẵn một lần vì shadowBlur rất tốn máy
  let textMask = null; // vùng chữ của Hero: sao bay qua đây bị làm mờ để tiêu đề luôn dễ đọc
  let speed = WARP_MIN;
  let targetSpeed = WARP_MIN;
  let frameId = 0;
  let lastTime = 0;
  let isOnScreen = true;

  /* ----- Màu lấy từ biến CSS của khung Hero, đổi theo Light/Dark ----- */
  function toRgb(color) {
    ctx.fillStyle = '#000000';
    ctx.fillStyle = color; // canvas tự quy mọi cách viết màu về dạng #rrggbb
    const value = parseInt(String(ctx.fillStyle).slice(1), 16) || 0;
    return [value >> 16, (value >> 8) & 255, value & 255];
  }
  function readColors() {
    const css = getComputedStyle(hero);
    const heroToken = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
    return {
      star: toRgb(heroToken('--hero-star', '#E3ECFF')),
      trail: toRgb(heroToken('--hero-trail', '#6FA8FF')),
      core: toRgb(heroToken('--hero-core', '#2D6CFF')),
      glow: Number(heroToken('--hero-glow', '0.7')) || 0
    };
  }
  let colors = readColors();
  let nextColors = colors;

  function fadeColors(ratio) {
    const mix = (from, to) => from.map((value, i) => lerp(value, to[i], ratio));
    colors = {
      star: mix(colors.star, nextColors.star),
      trail: mix(colors.trail, nextColors.trail),
      core: mix(colors.core, nextColors.core),
      glow: lerp(colors.glow, nextColors.glow, ratio)
    };
  }

  /* ----- Nền sao: mỗi ngôi sao có vị trí (x, y) và độ xa z, z càng nhỏ càng gần mắt ----- */
  function placeStar(star, anyDepth) {
    const angle = Math.random() * Math.PI * 2;
    const spread = 0.14 + Math.random() * 1.15; // chừa khoảng trống nhỏ ở đúng tâm
    star.x = Math.cos(angle) * spread;
    star.y = Math.sin(angle) * spread * 0.8;
    star.z = anyDepth ? 0.12 + Math.random() * 0.88 : 0.86 + Math.random() * 0.14;
    star.size = 0.7 + Math.random() * 0.9;
    return star;
  }
  const stars = Array.from({ length: STAR_COUNT }, () => placeStar({}, true));

  /* ----- Tính lại vị trí khi khung đổi cỡ ----- */
  function layout() {
    const box = canvas.getBoundingClientRect();
    const area = slot.getBoundingClientRect();
    view.dpr = Math.min(window.devicePixelRatio || 1, 2);
    view.width = box.width;
    view.height = box.height;
    canvas.width = Math.max(1, Math.round(box.width * view.dpr));
    canvas.height = Math.max(1, Math.round(box.height * view.dpr));
    view.centerX = area.left - box.left + area.width / 2;
    view.centerY = area.top - box.top + area.height / 2;
    view.cell = Math.max(4, Math.min(area.width / GLYPH_COLS, area.height / (GLYPH_ROWS + 2), 16));

    buildLetters();
    buildTextMask(box);
  }

  /* ----- Lớp vẽ sẵn: chỉ rộng bằng vùng cần dùng để mỗi khung hình đỡ tốn máy ----- */
  function createLayer(left, top, right, bottom) {
    const x = Math.max(0, left);
    const y = Math.max(0, top);
    const width = Math.max(1, Math.min(view.width, right) - x);
    const height = Math.max(1, Math.min(view.height, bottom) - y);
    const image = document.createElement('canvas');
    image.width = Math.ceil(width * view.dpr);
    image.height = Math.ceil(height * view.dpr);
    const layerCtx = image.getContext('2d');
    layerCtx.setTransform(view.dpr, 0, 0, view.dpr, -x * view.dpr, -y * view.dpr);
    return { image, layerCtx, x, y, width, height };
  }
  function drawLayer(layer) {
    ctx.drawImage(layer.image, layer.x, layer.y, layer.width, layer.height);
  }

  function buildTextMask(box) {
    textMask = null;
    if (!heroText) return;
    const text = heroText.getBoundingClientRect();
    const isStacked = text.top >= slot.getBoundingClientRect().bottom - 1; // điện thoại: chữ nằm dưới STEM
    const left = text.left - box.left - 60;
    const top = text.top - box.top;
    const width = text.width + (isStacked ? 120 : 100);
    const feather = 70;
    textMask = createLayer(left - feather, top - feather, left + width + feather, top + text.height + feather);
    const { layerCtx } = textMask;
    // Vẽ hình chữ nhật ở ngoài khung, chỉ để bóng nhòe của nó rơi vào vùng chữ: mép che mềm, không thành ô vuông
    const outside = view.width * 2;
    layerCtx.fillStyle = '#000000';
    layerCtx.shadowColor = `rgba(0, 0, 0, ${isStacked ? 0.6 : 0.88})`;
    layerCtx.shadowBlur = feather * view.dpr;
    layerCtx.shadowOffsetX = outside * view.dpr;
    layerCtx.fillRect(left - outside, top, width, text.height);
  }

  /* ----- Chữ S - T - E - M ----- */
  function buildLetters() {
    const { cell } = view;
    const startX = view.centerX - (GLYPH_COLS * cell) / 2;
    const startY = view.centerY - (GLYPH_ROWS * cell) / 2;
    let colOffset = 0;

    dotGroups = STEM_GLYPHS.map((glyph) => {
      const points = [];
      glyph.rows.forEach((line, row) => {
        const radius = cell * lerp(0.3, 0.44, row / (GLYPH_ROWS - 1)); // chấm to dần xuống dưới: hiệu ứng halftone
        [...line].forEach((mark, col) => {
          if (mark !== '#') return;
          points.push({
            x: startX + (colOffset + col + 0.5) * cell,
            y: startY + (row + 0.5) * cell,
            radius
          });
        });
      });
      colOffset += glyph.rows[0].length + GLYPH_GAP;

      // Màu phân môn, sáng dần lên phía trên như đang được chiếu đèn
      const base = toRgb(readToken(glyph.token, glyph.fallback));
      const fill = ctx.createLinearGradient(0, startY, 0, startY + GLYPH_ROWS * cell);
      fill.addColorStop(0, rgba(base.map((value) => lerp(value, 255, 0.36)), 1));
      fill.addColorStop(0.7, rgba(base, 1));
      return { color: rgba(base, 1), fill, points };
    });

    const margin = cell * 5;
    glowLayer = createLayer(startX - margin, startY - margin, startX + GLYPH_COLS * cell + margin, startY + GLYPH_ROWS * cell + margin);
    const { layerCtx } = glowLayer;
    [cell * 4.5, cell * 1.6].forEach((blur) => { // quầng rộng rồi tới quầng sát chữ
      layerCtx.shadowBlur = blur * view.dpr;
      dotGroups.forEach((group) => {
        layerCtx.fillStyle = group.color;
        layerCtx.shadowColor = group.color;
        layerCtx.beginPath();
        group.points.forEach((dot) => {
          layerCtx.moveTo(dot.x + dot.radius, dot.y);
          layerCtx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
        });
        layerCtx.fill();
      });
    });
  }

  /* ----- Vẽ từng lớp: sao → quầng sáng ở tâm (nằm sau sao) → chữ STEM ----- */
  function drawCore(warp) {
    if (warp <= 0) return; // lúc bay chậm quầng sáng nền do CSS của .st-hero đảm nhiệm
    const radius = Math.max(view.width * 0.45, view.height * 0.6);
    const halo = ctx.createRadialGradient(view.centerX, view.centerY, 0, view.centerX, view.centerY, radius);
    halo.addColorStop(0, rgba(colors.core, warp * 0.48));
    halo.addColorStop(0.45, rgba(colors.core, warp * 0.17));
    halo.addColorStop(1, rgba(colors.core, 0));
    ctx.globalCompositeOperation = 'destination-over'; // vẽ xuống phía sau các ngôi sao
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawStars(warp, seconds) {
    const focal = Math.max(view.width, view.height) * 0.27;
    const travel = STAR_DRIFT * speed * seconds;
    const trail = STAR_DRIFT * speed * warp * 0.24; // bay càng nhanh vệt sáng càng dài
    ctx.lineCap = 'round';

    stars.forEach((star) => {
      star.z -= travel;
      let x = view.centerX + (star.x / star.z) * focal;
      let y = view.centerY + (star.y / star.z) * focal;
      if (star.z < 0.05 || x < -40 || x > view.width + 40 || y < -40 || y > view.height + 40) {
        placeStar(star, false);
        x = view.centerX + (star.x / star.z) * focal;
        y = view.centerY + (star.y / star.z) * focal;
      }

      const near = 1 - star.z;
      const alpha = Math.min(1, 0.12 + near * 1.25);
      const width = star.size * (0.55 + near * 1.25);
      const tailZ = Math.min(1, star.z + trail);
      const tailX = view.centerX + (star.x / tailZ) * focal;
      const tailY = view.centerY + (star.y / tailZ) * focal;

      if (Math.hypot(x - tailX, y - tailY) > 1.5) {
        const streak = ctx.createLinearGradient(tailX, tailY, x, y);
        streak.addColorStop(0, rgba(colors.trail, 0));
        streak.addColorStop(1, rgba(colors.star, alpha));
        ctx.strokeStyle = streak;
        ctx.lineWidth = width * 1.35;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.fillStyle = rgba(colors.star, alpha);
        ctx.beginPath();
        ctx.arc(x, y, width, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    if (textMask) {
      ctx.globalCompositeOperation = 'destination-out'; // xóa bớt sao trong vùng chữ
      drawLayer(textMask);
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  function drawLetters(warp, time) {
    ctx.globalAlpha = Math.min(1, colors.glow + warp * 0.35);
    drawLayer(glowLayer);
    ctx.globalAlpha = 1;

    dotGroups.forEach((group) => {
      ctx.fillStyle = group.fill;
      ctx.beginPath();
      group.points.forEach((dot) => {
        let radius = dot.radius * (1 + 0.05 * Math.sin(time * 1.6 + dot.x * 0.03));
        const distance = Math.hypot(dot.x - pointer.x, dot.y - pointer.y);
        if (pointer.power > 0.01 && distance < HOVER_RADIUS) {
          radius += (1 - distance / HOVER_RADIUS) * view.cell * 0.22 * pointer.power;
        }
        radius = Math.min(radius, view.cell * 0.56);
        ctx.moveTo(dot.x + radius, dot.y);
        ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
      });
      ctx.fill();
    });
  }

  function render(time, seconds) {
    const warp = (speed - WARP_MIN) / (WARP_MAX - WARP_MIN); // 0 khi bay chậm, 1 khi nhanh nhất
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, view.width, view.height);
    drawStars(warp, seconds);
    drawCore(warp);
    drawLetters(warp, time);

    if (warpBtn) {
      const isWarping = speed > 1.05;
      const label = isWarping ? `Đang Warp · x${speed.toFixed(1)}` : WARP_IDLE_LABEL;
      if (warpBtn.textContent !== label) warpBtn.textContent = label;
      warpBtn.classList.toggle('is-warping', isWarping);
      warpBtn.style.setProperty('--warp', warp.toFixed(3));
    }
  }

  /* ----- Vòng lặp vẽ, tự nghỉ khi Hero ra khỏi màn hình ----- */
  function frame(now) {
    const elapsed = Math.min(0.25, (now - lastTime) / 1000);
    const seconds = Math.min(0.05, elapsed); // máy chậm thì sao đi bước ngắn, không nhảy cóc
    lastTime = now;
    speed = lerp(speed, targetSpeed, 1 - Math.exp(-2.4 * elapsed));
    if (Math.abs(targetSpeed - speed) < 0.04) speed = targetSpeed;
    pointer.power = lerp(pointer.power, pointer.active ? 1 : 0, 1 - Math.exp(-10 * seconds));
    fadeColors(1 - Math.exp(-9 * seconds));
    render(now / 1000, seconds);
    frameId = window.requestAnimationFrame(frame);
  }

  function refresh() {
    window.cancelAnimationFrame(frameId);
    frameId = 0;
    if (reduceMotion.matches) {
      // Người dùng chọn giảm chuyển động: chỉ vẽ một hình tĩnh, không chạy vòng lặp
      speed = targetSpeed;
      pointer.power = 0;
      fadeColors(1);
      render(0, 0);
    } else if (isOnScreen) {
      lastTime = performance.now();
      frameId = window.requestAnimationFrame(frame);
    }
  }

  /* ----- Nút giữ để tăng tốc: chuột, cảm ứng và bàn phím ----- */
  function setWarp(isHolding) {
    const next = isHolding ? WARP_MAX : WARP_MIN;
    if (next === targetSpeed) return;
    targetSpeed = next;
    if (reduceMotion.matches) refresh();
  }
  if (warpBtn) {
    const isHoldKey = (event) => event.key === ' ' || event.key === 'Enter';
    warpBtn.addEventListener('pointerdown', (event) => {
      if (event.button === 0) setWarp(true);
    });
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((type) => {
      warpBtn.addEventListener(type, () => setWarp(false));
    });
    warpBtn.addEventListener('keydown', (event) => {
      if (!isHoldKey(event)) return;
      event.preventDefault();
      setWarp(true);
    });
    warpBtn.addEventListener('keyup', (event) => {
      if (isHoldKey(event)) setWarp(false);
    });
    warpBtn.addEventListener('contextmenu', (event) => event.preventDefault()); // giữ lâu trên điện thoại không bật menu
    window.addEventListener('blur', () => setWarp(false));
  }

  /* ----- Di chuột qua chữ STEM thì các chấm gần đó phồng nhẹ ----- */
  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const box = canvas.getBoundingClientRect();
    pointer.x = event.clientX - box.left;
    pointer.y = event.clientY - box.top;
    pointer.active = true;
  });
  hero.addEventListener('pointerleave', () => {
    pointer.active = false;
  });

  document.addEventListener('themechange', () => {
    nextColors = readColors();
    buildLetters();
    if (reduceMotion.matches) refresh();
  });
  reduceMotion.addEventListener('change', refresh);
  new ResizeObserver(() => {
    layout();
    render(lastTime / 1000, 0); // vẽ lại ngay để khung không nháy trống
  }).observe(hero);
  new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting;
    refresh();
  }).observe(hero);

  layout();
  refresh();
}

/* =====================================================================
   PHẦN 2 — TRANG ĐĂNG NHẬP (pages/login.html)
   ===================================================================== */
function validateIdentifier(rawValue) {
  const value = String(rawValue || '').trim();
  if (!value) return 'Vui lòng nhập tên đăng nhập hoặc email.';
  if (value.includes('@')) {
    if (!isValidEmail(value)) return 'Định dạng email không hợp lệ (ví dụ: student01@stemquest.edu.vn).';
    return '';
  }
  if (/\s/.test(value)) return 'Tên đăng nhập không được chứa khoảng trắng.';
  if (value.length < 3) return 'Tên đăng nhập phải có ít nhất 3 ký tự.';
  return '';
}

function validatePassword(rawValue) {
  const value = String(rawValue || '');
  if (!value.trim()) return 'Vui lòng nhập mật khẩu.';
  if (value.length < 6) return 'Mật khẩu phải có tối thiểu 6 ký tự.';
  return '';
}

function initLoginPage(form) {
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const formErrorEl = document.getElementById('login-form-error');
  const submitBtn = document.getElementById('login-submit');

  const clearFormError = () => {
    if (formErrorEl) formErrorEl.textContent = '';
  };

  // Xóa lỗi ngay khi người dùng gõ lại
  if (usernameInput) {
    usernameInput.addEventListener('input', () => {
      setFieldError(usernameInput, '');
      clearFormError();
    });
  }
  if (passwordInput) {
    passwordInput.addEventListener('input', () => {
      setFieldError(passwordInput, '');
      clearFormError();
    });
  }

  // Gắn data-label cho bảng tài khoản demo để khớp bố cục xếp chồng trên Mobile
  const demoTable = document.getElementById('demo-accounts-table');
  if (demoTable) {
    const labels = ['Vai trò', 'Tài khoản', 'Mật khẩu', 'Thao tác'];
    demoTable.querySelectorAll('tbody tr').forEach((row) => {
      [...row.children].forEach((td, idx) => {
        if (labels[idx] && !td.hasAttribute('data-label')) {
          td.setAttribute('data-label', labels[idx]);
        }
      });
    });
  }

  // Nút "Điền nhanh" ở bảng tài khoản demo phục vụ test & quay OBS
  document.querySelectorAll('.auth-fill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const demoUser = btn.dataset.username || '';
      const demoPass = btn.dataset.password || '';
      if (usernameInput) {
        usernameInput.value = demoUser;
        setFieldError(usernameInput, '');
      }
      if (passwordInput) {
        passwordInput.value = demoPass;
        setFieldError(passwordInput, '');
      }
      clearFormError();
      showToast(`Đã điền nhanh tài khoản demo: ${demoUser}`, 'info');
      if (submitBtn) submitBtn.focus();
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormError();

    const identifier = usernameInput ? usernameInput.value.trim() : '';
    const password = passwordInput ? passwordInput.value : '';

    const idError = validateIdentifier(identifier);
    const pwError = validatePassword(password);

    setFieldError(usernameInput, idError);
    setFieldError(passwordInput, pwError);

    if (idError || pwError) {
      const firstInvalid = idError ? usernameInput : passwordInput;
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const originalBtnText = submitBtn ? submitBtn.textContent : 'Đăng nhập';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Đang kiểm tra…';
    }

    try {
      const users = await getAll('users');
      const needle = identifier.toLowerCase();
      const matched = users.find((u) => {
        const uname = String(u.username || '').toLowerCase();
        const mail = String(u.email || '').toLowerCase();
        return uname === needle || mail === needle;
      });

      if (!matched || String(matched.password) !== password) {
        const msg = 'Tên đăng nhập/email hoặc mật khẩu không chính xác.';
        if (formErrorEl) formErrorEl.textContent = msg;
        showToast(msg, 'error');
        return;
      }

      if (matched.status === 'disabled') {
        const msg = 'Tài khoản này đã bị vô hiệu hóa. Vui lòng liên hệ Quản trị viên.';
        if (formErrorEl) formErrorEl.textContent = msg;
        showToast(msg, 'error');
        return;
      }

      if (matched.status === 'archived') {
        const msg = 'Tài khoản này đã được lưu trữ và không còn hoạt động.';
        if (formErrorEl) formErrorEl.textContent = msg;
        showToast(msg, 'error');
        return;
      }

      if (matched.status !== 'active') {
        const msg = `Tài khoản đang ở trạng thái "${matched.status}", không thể đăng nhập.`;
        if (formErrorEl) formErrorEl.textContent = msg;
        showToast(msg, 'error');
        return;
      }

      const safeUser = setCurrentUser(matched);
      showToast(`Xin chào ${safeUser.fullName}! Đăng nhập thành công.`, 'success');

      const params = new URLSearchParams(window.location.search);
      const targetUrl = safeRedirectTarget(params.get('redirect'), safeUser.role);
      setTimeout(() => {
        window.location.href = targetUrl;
      }, 320);
    } catch (error) {
      const msg = error && error.message
        ? error.message
        : 'Không thể kết nối máy chủ xác thực. Vui lòng thử lại.';
      if (formErrorEl) formErrorEl.textContent = msg;
      showToast(msg, 'error');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }
  });
}

/* ---------- Khởi chạy theo trang ---------- */
function bootstrapAuthModule() {
  // initApp áp dụng theme/font-size và gắn thanh ● DEMO (không đụng header tĩnh vì không có .app-shell)
  initApp({ layout: 'public' });

  const heroCanvas = document.getElementById('hero-matrix-canvas');
  if (heroCanvas) {
    syncLandingHeader();
    initHeroHalftoneCanvas(heroCanvas);
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    initLoginPage(loginForm);
  }
}

bootstrapAuthModule();
