/* =====================================================================
   StemQuest — js/modules/notifications.js (SV2)
   Trung tâm Thông báo: lọc Đọc/Chưa đọc/Lưu trữ · Đọc tất cả ·
   Khôi phục · Xóa vĩnh viễn · Giáo viên/Admin gửi thông báo mới
   ===================================================================== */
import { getAll, create, update, remove } from '../api.js';
import {
  initApp, escapeHTML, formatDate, renderState, showToast, openModal,
  confirmDialog, debounce
} from '../main.js';

const session = initApp({
  allowedRoles: ['student', 'teacher', 'admin'],
  pageTitle: 'Trung tâm Thông báo',
  activeNav: 'notifications'
});

if (session) {
  const { user, role } = session;
  const canBroadcast = role === 'teacher' || role === 'admin';

  const els = {
    subtitle: document.getElementById('notify-subtitle'),
    list: document.getElementById('notify-list'),
    state: document.getElementById('notify-state'),
    unreadCount: document.getElementById('unread-tab-count'),
    markAllBtn: document.getElementById('mark-all-read-btn'),
    composeBtn: document.getElementById('compose-notify-btn'),
    scopeSelect: document.getElementById('notify-scope'),
    search: document.getElementById('notify-search'),
    tabs: [...document.querySelectorAll('.tc-filter-tab')]
  };

  if (canBroadcast) {
    els.composeBtn?.classList.remove('hidden');
    els.scopeSelect?.classList.remove('hidden');
  }

  const state = {
    notifications: [],
    users: [],
    usersById: new Map(),
    filter: 'all',
    scope: 'mine',
    keyword: ''
  };

  const CATEGORY_LABELS = {
    grade: 'Điểm số',
    project: 'Dự án STEM',
    challenge: 'Thử thách',
    reminder: 'Nhắc nhở',
    system: 'Hệ thống'
  };

  const getEffStatus = (n) => {
    if (n.status === 'archived') return 'archived';
    return n.isRead ? 'read' : 'unread';
  };

  const syncHeaderDot = () => {
    const myUnread = state.notifications.filter(
      (n) => n.userId === user.id && getEffStatus(n) === 'unread'
    ).length;
    const btn = document.getElementById('notify-btn');
    if (!btn) return;
    let dot = btn.querySelector('.dot');
    if (myUnread > 0) {
      if (!dot) {
        dot = document.createElement('span');
        dot.className = 'dot';
        btn.appendChild(dot);
      }
      dot.classList.remove('hidden');
    } else if (dot) {
      dot.classList.add('hidden');
    }
  };

  const getScopedItems = () => {
    if (canBroadcast && state.scope === 'all') {
      return state.notifications;
    }
    return state.notifications.filter((n) => n.userId === user.id);
  };

  const renderNotifications = () => {
    const scoped = getScopedItems();
    const unreadTotal = scoped.filter((n) => getEffStatus(n) === 'unread').length;
    if (els.unreadCount) els.unreadCount.textContent = String(unreadTotal);
    syncHeaderDot();

    const kw = state.keyword.trim().toLowerCase();
    const filtered = scoped
      .filter((n) => {
        const eff = getEffStatus(n);
        if (state.filter === 'all' && eff === 'archived') return false;
        if (state.filter === 'unread' && eff !== 'unread') return false;
        if (state.filter === 'read' && eff !== 'read') return false;
        if (state.filter === 'archived' && eff !== 'archived') return false;

        if (!kw) return true;
        const recipient = state.usersById.get(n.userId);
        const hay = `${n.title || ''} ${n.message || ''} ${recipient?.fullName || ''}`.toLowerCase();
        return hay.includes(kw);
      })
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

    if (!filtered.length) {
      els.list.innerHTML = '';
      els.list.classList.add('hidden');
      renderState(els.state, 'empty', {
        title: 'Không có thông báo nào phù hợp',
        message:
          state.filter === 'unread'
            ? 'Bạn đã đọc hết các thông báo hiện tại.'
            : 'Chưa có thông báo mới trong mục này.'
      });
      return;
    }

    els.state.innerHTML = '';
    els.list.classList.remove('hidden');

    els.list.innerHTML = filtered
      .map((n) => {
        const eff = getEffStatus(n);
        const isUnread = eff === 'unread';
        const isArchived = eff === 'archived';
        const catLabel = CATEGORY_LABELS[n.category] || 'Thông báo';
        const targetUser = state.usersById.get(n.userId);
        const recipientTag =
          canBroadcast && state.scope === 'all' && targetUser
            ? `<span class="role-tag">Gửi tới: ${escapeHTML(targetUser.fullName)}</span>`
            : '';

        const rawActionUrl = String(n.actionUrl || '').trim();
        const isSafeHref =
          /^(\.?\.\/|\/)?[a-zA-Z0-9_.\-/]+(\?[^#\s]*)?$/.test(rawActionUrl) ||
          /^https?:\/\//i.test(rawActionUrl);
        const actionHref = isSafeHref ? escapeHTML(rawActionUrl) : '';
        const actionBtn = actionHref
          ? `<a class="btn btn-secondary btn-sm" href="${actionHref}">${escapeHTML(n.actionLabel || 'Mở liên kết')}</a>`
          : '';

        return `
          <article class="tc-notify-item ${isUnread ? 'is-unread' : ''} ${isArchived ? 'is-archived' : ''}" data-id="${escapeHTML(n.id)}">
            <span class="tc-notify-dot" aria-hidden="true"></span>
            <div>
              <div class="tc-notify-head">
                <strong>${escapeHTML(n.title || 'Thông báo hệ thống')}</strong>
                <span class="badge ${isArchived ? 'badge-archived' : isUnread ? 'badge-pending' : 'badge-success'}">${escapeHTML(catLabel)}</span>
                ${recipientTag}
              </div>
              <p class="tc-muted-copy mb-0">${escapeHTML(n.message || '')}</p>
              <div class="tc-inline-actions">
                ${actionBtn}
                ${
                  n.userId !== user.id && role !== 'admin'
                    ? ''
                    : !isArchived
                    ? `<button type="button" class="btn btn-ghost btn-sm" data-act="toggle-read">${isUnread ? 'Đánh dấu đã đọc' : 'Đánh dấu chưa đọc'}</button>
                       <button type="button" class="btn btn-ghost btn-sm" data-act="archive">Lưu trữ</button>`
                    : `<button type="button" class="btn btn-secondary btn-sm" data-act="restore">Khôi phục</button>
                       <button type="button" class="btn btn-danger btn-sm" data-act="delete">Xóa vĩnh viễn</button>`
                }
              </div>
            </div>
            <time class="tc-notify-time" datetime="${escapeHTML(n.createdAt || '')}">${escapeHTML(formatDate(n.createdAt, true))}</time>
          </article>
        `;
      })
      .join('');
  };

  const loadData = async () => {
    renderState(els.state, 'loading', { title: 'Đang tải thông báo...' });
    els.list.classList.add('hidden');
    try {
      const [notifies, users] = await Promise.all([getAll('notifications'), getAll('users')]);
      state.notifications = notifies;
      state.users = users;
      state.usersById = new Map(users.map((u) => [u.id, u]));
      renderNotifications();
    } catch (err) {
      renderState(els.state, 'error', {
        title: 'Không thể tải danh sách thông báo',
        message: err.message || 'Lỗi kết nối API.',
        actionText: 'Thử lại',
        onAction: loadData
      });
    }
  };

  els.tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.filter = tab.dataset.filter || 'all';
      els.tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderNotifications();
    });
  });

  if (els.scopeSelect) {
    els.scopeSelect.addEventListener('change', () => {
      state.scope = els.scopeSelect.value || 'mine';
      renderNotifications();
    });
  }

  if (els.search) {
    els.search.addEventListener(
      'input',
      debounce(() => {
        state.keyword = els.search.value;
        renderNotifications();
      }, 200)
    );
  }

  els.markAllBtn.addEventListener('click', async () => {
    // "Đã đọc" là trạng thái của người nhận nên chỉ đổi thông báo của chính mình
    const unreadItems = state.notifications.filter((n) => n.userId === user.id && getEffStatus(n) === 'unread');
    if (!unreadItems.length) {
      showToast('Không còn thông báo chưa đọc.', 'info');
      return;
    }
    els.markAllBtn.disabled = true;
    try {
      await Promise.all(
        unreadItems.map((n) => update('notifications', n.id, { isRead: true, status: 'read' }))
      );
      unreadItems.forEach((n) => {
        n.isRead = true;
        n.status = 'read';
      });
      renderNotifications();
      showToast(`Đã đánh dấu ${unreadItems.length} thông báo là đã đọc.`, 'success');
    } catch (err) {
      showToast(`Thao tác thất bại: ${err.message}`, 'error');
    } finally {
      els.markAllBtn.disabled = false;
    }
  });

  els.list.addEventListener('click', async (event) => {
    const btn = event.target.closest('button[data-act]');
    if (!btn) return;
    const itemEl = btn.closest('[data-id]');
    if (!itemEl) return;

    const id = itemEl.dataset.id;
    const notif = state.notifications.find((n) => n.id === id);
    if (!notif) return;

    const act = btn.dataset.act;
    try {
      if (act === 'toggle-read') {
        const nextRead = !notif.isRead;
        const nextStatus = nextRead ? 'read' : 'unread';
        await update('notifications', id, { isRead: nextRead, status: nextStatus });
        notif.isRead = nextRead;
        notif.status = nextStatus;
        renderNotifications();
        showToast(nextRead ? 'Đã đánh dấu đã đọc.' : 'Đã chuyển sang chưa đọc.', 'info');
      } else if (act === 'archive') {
        await update('notifications', id, { status: 'archived', isRead: true });
        notif.status = 'archived';
        notif.isRead = true;
        renderNotifications();
        showToast('Đã lưu trữ thông báo.', 'success');
      } else if (act === 'restore') {
        await update('notifications', id, { status: 'read', isRead: true });
        notif.status = 'read';
        notif.isRead = true;
        renderNotifications();
        showToast('Đã khôi phục thông báo.', 'success');
      } else if (act === 'delete') {
        const ok = await confirmDialog('Xóa vĩnh viễn thông báo này khỏi hệ thống?', {
          confirmText: 'Xóa vĩnh viễn',
          danger: true
        });
        if (!ok) return;
        await remove('notifications', id);
        state.notifications = state.notifications.filter((n) => n.id !== id);
        renderNotifications();
        showToast('Đã xóa vĩnh viễn thông báo.', 'success');
      }
    } catch (err) {
      showToast(`Không thể cập nhật thông báo: ${err.message}`, 'error');
    }
  });

  if (canBroadcast && els.composeBtn) {
    els.composeBtn.addEventListener('click', () => {
      const activeStudents = state.users.filter((u) => u.role === 'student' && u.status === 'active');
      const classes = [...new Set(activeStudents.map((s) => s.classId).filter(Boolean))].sort();

      const bodyHTML = `
        <form id="compose-notify-form" autocomplete="off">
          <div class="form-row">
            <div class="form-group">
              <label for="cn-target">Đối tượng nhận</label>
              <select id="cn-target" class="form-control">
                <option value="all-students">Tất cả học sinh đang hoạt động (${activeStudents.length})</option>
                ${classes.map((cls) => `<option value="class:${escapeHTML(cls)}">Cả lớp ${escapeHTML(cls)}</option>`).join('')}
                ${activeStudents
                  .map(
                    (s) =>
                      `<option value="user:${escapeHTML(s.id)}">${escapeHTML(s.fullName)} (${escapeHTML(s.classId || '')})</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="form-group">
              <label for="cn-category">Phân loại</label>
              <select id="cn-category" class="form-control">
                <option value="reminder">Nhắc nhở tiến độ</option>
                <option value="project">Dự án STEM</option>
                <option value="challenge">Thử thách mới</option>
                <option value="system">Thông báo chung</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label for="cn-title">Tiêu đề thông báo <span aria-hidden="true">*</span></label>
            <input type="text" id="cn-title" class="form-control" placeholder="VD: Nhắc nộp bản vẽ bộ lọc nước trước Thứ Sáu" required>
          </div>
          <div class="form-group">
            <label for="cn-message">Nội dung chi tiết <span aria-hidden="true">*</span></label>
            <textarea id="cn-message" class="form-control" rows="3" placeholder="Nhập nội dung gửi tới học sinh..." required></textarea>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-secondary" data-modal-close>Hủy</button>
            <button type="submit" class="btn btn-primary" id="cn-submit-btn">Gửi thông báo</button>
          </div>
        </form>
      `;

      const modal = openModal({ title: 'Gửi thông báo mới tới học sinh', bodyHTML });
      const form = modal.box.querySelector('#compose-notify-form');
      modal.box.querySelector('[data-modal-close]')?.addEventListener('click', () => modal.close());
      form?.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const targetVal = form.querySelector('#cn-target').value;
        const category = form.querySelector('#cn-category').value;
        const title = form.querySelector('#cn-title').value.trim();
        const message = form.querySelector('#cn-message').value.trim();
        if (title.length < 3 || message.length < 5) {
          showToast('Vui lòng nhập đầy đủ tiêu đề và nội dung.', 'warning');
          return;
        }

        let recipients = [];
        if (targetVal === 'all-students') {
          recipients = activeStudents.map((s) => s.id);
        } else if (targetVal.startsWith('class:')) {
          const cls = targetVal.slice(6);
          recipients = activeStudents.filter((s) => s.classId === cls).map((s) => s.id);
        } else if (targetVal.startsWith('user:')) {
          recipients = [targetVal.slice(5)];
        }

        if (!recipients.length) {
          showToast('Không có học sinh nào thuộc đối tượng đã chọn.', 'warning');
          return;
        }

        const btn = form.querySelector('#cn-submit-btn');
        btn.disabled = true;
        btn.textContent = 'Đang gửi...';
        try {
          const now = new Date().toISOString();
          const createdItems = await Promise.all(
            recipients.map((uid) =>
              create('notifications', {
                userId: uid,
                title,
                message,
                category,
                status: 'unread',
                isRead: false,
                createdAt: now
              })
            )
          );
          state.notifications.unshift(...createdItems);
          modal.close();
          if (els.scopeSelect && state.scope === 'mine') {
            state.scope = 'all';
            els.scopeSelect.value = 'all';
          }
          renderNotifications();
          showToast(`Đã gửi thông báo tới ${createdItems.length} học sinh.`, 'success');
        } catch (err) {
          showToast(`Không thể gửi thông báo: ${err.message}`, 'error');
        } finally {
          btn.disabled = false;
          btn.textContent = 'Gửi thông báo';
        }
      });
    });
  }

  loadData();
}
