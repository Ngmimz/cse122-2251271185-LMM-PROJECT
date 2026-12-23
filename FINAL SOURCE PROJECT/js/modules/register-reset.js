/* =====================================================================
   StemQuest — js/modules/register-reset.js (SV2)
   Đăng ký tài khoản (register.html) & Khôi phục mật khẩu OTP (forgot-password.html)
   ===================================================================== */
import { getAll, create, update } from '../api.js';
import {
  initApp, showToast, setFieldError, isValidEmail, setCurrentUser, pageUrl, ROLE_HOME
} from '../main.js';

const page = document.body.dataset.page || '';
const isRegister = page === 'register';

initApp({
  layout: 'public',
  pageTitle: isRegister ? 'Đăng ký tài khoản' : 'Khôi phục mật khẩu',
  activeNav: isRegister ? 'register' : 'forgot-password'
});

/* ==================== 1. ĐĂNG KÝ TÀI KHOẢN ==================== */
function initRegisterPage() {
  const form = document.getElementById('register-form');
  if (!form) return;

  const fullNameEl = document.getElementById('reg-fullname');
  const usernameEl = document.getElementById('reg-username');
  const emailEl = document.getElementById('reg-email');
  const classEl = document.getElementById('reg-class');
  const classLabelEl = document.querySelector('#class-group label');
  const passEl = document.getElementById('reg-password');
  const confirmEl = document.getElementById('reg-confirm');
  const statusEl = document.getElementById('register-submit-status');
  const submitBtn = document.getElementById('register-submit-btn');

  form.querySelectorAll('input[name="role"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      if (!classLabelEl) return;
      classLabelEl.textContent =
        radio.value === 'teacher' ? 'Lớp chủ nhiệm / phụ trách' : 'Lớp theo học';
    });
  });

  const clearErrors = () => {
    [fullNameEl, usernameEl, emailEl, passEl, confirmEl].forEach((el) => setFieldError(el, ''));
    ['err-fullname', 'err-username', 'err-email', 'err-password', 'err-confirm'].forEach((id) => {
      const box = document.getElementById(id);
      if (box) box.textContent = '';
    });
    if (statusEl) statusEl.textContent = '';
  };

  const setLocalError = (inputEl, errId, message) => {
    setFieldError(inputEl, message);
    const box = document.getElementById(errId);
    if (box) box.textContent = message;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();

    const role = form.querySelector('input[name="role"]:checked')?.value === 'teacher' ? 'teacher' : 'student';
    const fullName = fullNameEl.value.trim();
    const username = usernameEl.value.trim().toLowerCase();
    const email = emailEl.value.trim().toLowerCase();
    const classId = classEl.value || '10A1';
    const password = passEl.value;
    const confirmPassword = confirmEl.value;

    let valid = true;
    if (fullName.length < 2) {
      setLocalError(fullNameEl, 'err-fullname', 'Vui lòng nhập họ và tên từ 2 ký tự trở lên.');
      valid = false;
    }
    if (!/^[a-z0-9._-]{3,24}$/.test(username)) {
      setLocalError(usernameEl, 'err-username', 'Tên đăng nhập gồm 3–24 ký tự (a-z, 0-9, ., _, -).');
      valid = false;
    }
    if (!isValidEmail(email)) {
      setLocalError(emailEl, 'err-email', 'Email không đúng định dạng.');
      valid = false;
    }
    if (password.length < 6 || !password.trim()) {
      setLocalError(passEl, 'err-password', 'Mật khẩu phải có ít nhất 6 ký tự, không được toàn dấu cách.');
      valid = false;
    }
    if (confirmPassword !== password) {
      setLocalError(confirmEl, 'err-confirm', 'Mật khẩu xác nhận chưa trùng khớp.');
      valid = false;
    }
    if (!valid) return;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Đang tạo tài khoản...';

    try {
      const existingUsers = await getAll('users');
      const dupUsername = existingUsers.some((u) => String(u.username || '').toLowerCase() === username);
      if (dupUsername) {
        setLocalError(usernameEl, 'err-username', 'Tên đăng nhập này đã được sử dụng.');
        return;
      }
      const dupEmail = existingUsers.some((u) => String(u.email || '').toLowerCase() === email);
      if (dupEmail) {
        setLocalError(emailEl, 'err-email', 'Email này đã được đăng ký trước đó.');
        return;
      }

      const created = await create('users', {
        username,
        fullName,
        email,
        phone: '',
        password,
        role,
        classId,
        status: 'active',
        createdAt: new Date().toISOString()
      });

      setCurrentUser(created);
      showToast(`Chào mừng ${created.fullName}! Đã tạo tài khoản thành công.`, 'success');

      setTimeout(() => {
        window.location.href = pageUrl(ROLE_HOME[role] || 'student-dashboard');
      }, 450);
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = `Không thể tạo tài khoản: ${err.message || 'Lỗi kết nối'}`;
      }
      showToast('Đăng ký thất bại, vui lòng thử lại.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Tạo tài khoản & vào hệ thống';
    }
  });
}

/* ==================== 2. QUÊN MẬT KHẨU (OTP 2 BƯỚC) ==================== */
function initForgotPasswordPage() {
  const step1Form = document.getElementById('forgot-step-1');
  const step2Form = document.getElementById('forgot-step-2');
  const doneBox = document.getElementById('forgot-done-box');
  if (!step1Form || !step2Form || !doneBox) return;

  const pill1 = document.getElementById('pill-step-1');
  const pill2 = document.getElementById('pill-step-2');
  const emailInput = document.getElementById('fp-email');
  const errEmail = document.getElementById('err-fp-email');
  const sampleBtn = document.getElementById('fp-sample-btn');
  const sendOtpBtn = document.getElementById('fp-send-otp-btn');

  const otpBanner = document.getElementById('fp-otp-demo-banner');
  const otpInput = document.getElementById('fp-otp');
  const newPassInput = document.getElementById('fp-new-password');
  const confirmPassInput = document.getElementById('fp-confirm-password');
  const errOtp = document.getElementById('err-fp-otp');
  const errPass = document.getElementById('err-fp-pass');
  const errConfirm = document.getElementById('err-fp-confirm');
  const backBtn = document.getElementById('fp-back-btn');
  const resetBtn = document.getElementById('fp-reset-btn');
  const doneDesc = document.getElementById('forgot-done-desc');

  let matchedUser = null;
  let generatedOtp = '';

  const setErr = (input, errEl, msg) => {
    setFieldError(input, msg);
    if (errEl) errEl.textContent = msg;
  };

  if (sampleBtn) {
    sampleBtn.addEventListener('click', () => {
      emailInput.value = 'teacher01@stemquest.edu.vn';
      setErr(emailInput, errEmail, '');
      emailInput.focus();
    });
  }

  step1Form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setErr(emailInput, errEmail, '');

    const query = emailInput.value.trim().toLowerCase();
    if (!query) {
      setErr(emailInput, errEmail, 'Vui lòng nhập email hoặc tên đăng nhập.');
      return;
    }

    sendOtpBtn.disabled = true;
    sendOtpBtn.textContent = 'Đang kiểm tra tài khoản...';

    try {
      const users = await getAll('users');
      const user = users.find(
        (u) =>
          String(u.email || '').toLowerCase() === query ||
          String(u.username || '').toLowerCase() === query
      );

      if (!user) {
        setErr(emailInput, errEmail, 'Không tìm thấy tài khoản khớp với thông tin đã nhập.');
        return;
      }
      if (user.status !== 'active') {
        setErr(emailInput, errEmail, 'Tài khoản này đang bị tạm khóa hoặc lưu trữ.');
        return;
      }

      matchedUser = user;
      generatedOtp = String(100000 + Math.floor(Math.random() * 900000));

      otpBanner.textContent = `Mã OTP xác nhận cho ${user.fullName} (${user.email}): ${generatedOtp}`;
      step1Form.classList.add('hidden');
      step2Form.classList.remove('hidden');
      pill1.classList.remove('is-current');
      pill2.classList.add('is-current');
      otpInput.value = '';
      newPassInput.value = '';
      confirmPassInput.value = '';
      otpInput.focus();
      showToast('Đã tạo mã OTP khôi phục mật khẩu.', 'info');
    } catch (err) {
      setErr(emailInput, errEmail, `Không thể tra cứu tài khoản: ${err.message || 'Lỗi kết nối'}`);
    } finally {
      sendOtpBtn.disabled = false;
      sendOtpBtn.textContent = 'Tạo mã xác nhận (OTP)';
    }
  });

  backBtn.addEventListener('click', () => {
    step2Form.classList.add('hidden');
    step1Form.classList.remove('hidden');
    pill2.classList.remove('is-current');
    pill1.classList.add('is-current');
    matchedUser = null;
    generatedOtp = '';
  });

  step2Form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setErr(otpInput, errOtp, '');
    setErr(newPassInput, errPass, '');
    setErr(confirmPassInput, errConfirm, '');

    if (!matchedUser || !generatedOtp) {
      showToast('Phiên xác nhận hết hạn, vui lòng thử lại bước 1.', 'error');
      backBtn.click();
      return;
    }

    const otpVal = otpInput.value.trim();
    const newPass = newPassInput.value;
    const confirmPass = confirmPassInput.value;

    let valid = true;
    if (otpVal !== generatedOtp) {
      setErr(otpInput, errOtp, 'Mã OTP chưa đúng. Vui lòng đối chiếu mã hiển thị phía trên.');
      valid = false;
    }
    if (newPass.length < 6 || !newPass.trim()) {
      setErr(newPassInput, errPass, 'Mật khẩu mới phải có từ 6 ký tự trở lên, không được toàn dấu cách.');
      valid = false;
    }
    if (confirmPass !== newPass) {
      setErr(confirmPassInput, errConfirm, 'Mật khẩu xác nhận không khớp.');
      valid = false;
    }
    if (!valid) return;

    resetBtn.disabled = true;
    resetBtn.textContent = 'Đang lưu mật khẩu...';

    try {
      await update('users', matchedUser.id, { password: newPass });
      step2Form.classList.add('hidden');
      doneBox.classList.remove('hidden');
      doneDesc.textContent = `Tài khoản ${matchedUser.username} (${matchedUser.email}) đã được cập nhật mật khẩu mới.`;
      showToast('Cập nhật mật khẩu thành công!', 'success');
    } catch (err) {
      showToast(`Không thể cập nhật mật khẩu: ${err.message || 'Lỗi'}`, 'error');
    } finally {
      resetBtn.disabled = false;
      resetBtn.textContent = 'Cập nhật mật khẩu';
    }
  });
}

if (isRegister) {
  initRegisterPage();
} else if (page === 'forgot-password') {
  initForgotPasswordPage();
}
