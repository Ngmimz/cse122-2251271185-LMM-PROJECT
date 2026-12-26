/* =====================================================================
   StemQuest — js/modules/auth.js (SV1)
   1. Trang chủ (index.html): Đồng bộ header theo phiên, thanh DEMO,
      nút đổi giao diện Sáng/Tối. Cảnh hoàng hôn ở Hero nằm trong hero-sunset.js.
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
import { initHeroSunset } from './hero-sunset.js';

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
   PHẦN 1 — TRANG CHỦ (index.html): Header phiên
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
    initHeroSunset(heroCanvas);
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    initLoginPage(loginForm);
  }
}

bootstrapAuthModule();
