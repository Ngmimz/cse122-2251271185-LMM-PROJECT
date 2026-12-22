/* =====================================================================
   StemQuest — js/api.js (SV3)
   Fetch API Wrapper + LocalStorage Fallback + Soft Delete + 9 trạng thái dữ liệu
   - Thử gọi JSON Server trong timeoutMs; nếu server tắt => đọc/ghi localStorage.
   - Server bật: mọi bản ghi đọc/ghi được chép sang localStorage để hai nơi khớp nhau.
   - Hỗ trợ mô phỏng trạng thái cho video demo: delayMs, forceError, forceEmpty.

   getAll · getById   GET       create    POST
   update             PATCH     replace   PUT
   softDelete         PATCH status (dữ liệu nghiệp vụ)
   remove             DELETE (chỉ tasks, notifications)
   loadWithState      báo loading → success | empty | error cho giao diện
   ===================================================================== */
import { DEFAULT_DB } from './seed-data.js';

export const API_CONFIG = {
  baseUrl: 'http://localhost:3000',
  timeoutMs: 800, // thời gian chờ khi dò xem server có bật không
  requestTimeoutMs: 8000, // đã biết server bật thì chờ lâu hơn, tránh nhảy sang localStorage vì phản hồi chậm
  delayMs: 0,
  forceError: false,
  forceEmpty: false
};

const DB_KEY = 'stemquest_db';
const DB_VERSION_KEY = 'stemquest_db_version';
/** Tăng số này mỗi khi đổi db.json: trình duyệt còn giữ dữ liệu mồi cũ sẽ tự nạp lại. */
const DB_VERSION = '2';
const FLAGS_KEY = 'stemquest_api_flags';
const MODE_KEY = 'stemquest_api_mode';
const RETRY_AFTER_MS = 60 * 1000;

/** Các tài nguyên dạng object đơn (json-server: GET/PATCH /programConfig, không có /:id). */
const SINGULAR_RESOURCES = new Set(['programConfig']);

/** Chỉ các bảng này được xóa hẳn. Dữ liệu nghiệp vụ còn lại phải dùng softDelete(). */
const HARD_DELETE_ALLOWED = new Set(['tasks', 'notifications']);

/** Tiền tố ID chuỗi cho từng thực thể. */
export const ID_PREFIX = {
  users: 'usr',
  subjects: 'sub',
  projects: 'prj',
  tasks: 'tsk',
  challenges: 'chl',
  submissions: 'subm',
  scores: 'scr',
  feedbacks: 'fb',
  notifications: 'noti',
  badges: 'bdg',
  programConfig: 'cfg'
};

/** Lỗi nghiệp vụ / HTTP (server có trả lời nhưng báo lỗi). */
export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** Lỗi mạng: server không phản hồi (tắt, sai cổng, quá thời gian chờ). */
class OfflineError extends Error {
  constructor(message) {
    super(message);
    this.name = 'OfflineError';
  }
}

/* ---------- 9 trạng thái dữ liệu chuẩn ----------
   4 trạng thái của một lần gọi API:  loading · empty · success · error
   5 trạng thái của một bản ghi:      pending · completed · rejected · disabled · archived
   Bản ghi đang dùng bình thường (status "active") được tính là success. */
export const DATA_STATES = Object.freeze({
  loading: 'Đang tải',
  empty: 'Rỗng',
  success: 'Thành công',
  error: 'Lỗi',
  pending: 'Đang chờ',
  completed: 'Hoàn thành',
  rejected: 'Bị từ chối',
  disabled: 'Vô hiệu hóa',
  archived: 'Đã hủy / Lưu trữ'
});

/** Các giá trị status khác trong db.json được quy về 9 trạng thái trên. */
const STATUS_ALIAS = { active: 'success', reviewed: 'completed', in_progress: 'pending', cancelled: 'archived' };

/** Trạng thái chuẩn của một bản ghi. VD: { status: 'in_progress' } → 'pending'. Status lạ được coi là đang chờ. */
export function toDataState(record) {
  const status = record?.status || 'active';
  return STATUS_ALIAS[status] || (Object.keys(DATA_STATES).includes(status) ? status : 'pending');
}

/**
 * Chạy một lời gọi API và báo từng trạng thái cho giao diện: loading → success | empty | error.
 * @param {() => Promise<any>} loader VD: () => getAll('users')
 * @param {(result: { state: string, data?: any, error?: Error }) => void} onState
 */
export async function loadWithState(loader, onState) {
  onState({ state: 'loading' });
  let result;
  try {
    const data = await loader();
    const isEmpty = !data || (Array.isArray(data) && !data.length);
    result = { state: isEmpty ? 'empty' : 'success', data };
  } catch (error) {
    result = { state: 'error', error };
  }
  onState(result);
  return result;
}

/* ---------- Cờ mô phỏng (lưu localStorage để giữ qua các trang) ---------- */
(function loadPersistedFlags() {
  try {
    const saved = JSON.parse(localStorage.getItem(FLAGS_KEY) || '{}');
    ['delayMs', 'forceError', 'forceEmpty'].forEach((key) => {
      if (key in saved) API_CONFIG[key] = saved[key];
    });
  } catch {
    localStorage.removeItem(FLAGS_KEY);
  }
})();

/** Cập nhật và lưu cờ mô phỏng: { delayMs, forceError, forceEmpty }. */
export function setApiFlags(partial = {}) {
  const next = {
    delayMs: Math.max(0, Number(partial.delayMs ?? API_CONFIG.delayMs) || 0),
    forceError: Boolean(partial.forceError ?? API_CONFIG.forceError),
    forceEmpty: Boolean(partial.forceEmpty ?? API_CONFIG.forceEmpty)
  };
  Object.assign(API_CONFIG, next);
  localStorage.setItem(FLAGS_KEY, JSON.stringify(next));
  return { ...next };
}

/* ---------- Ghi nhớ chế độ server / local ----------
   Kết quả dò được giữ suốt phiên của tab, không phải dò lại ở từng trang.
   Riêng trường hợp server đang chạy thì bị tắt (lost): sau 60 giây tự dò lại. */
function readMode() {
  // Trang đã đưa lên mạng (https) không có JSON Server: dùng thẳng localStorage
  if (window.location.protocol === 'https:') return 'local';
  try {
    const cached = JSON.parse(sessionStorage.getItem(MODE_KEY) || 'null');
    const expired = cached?.lost && Date.now() - cached.at > RETRY_AFTER_MS;
    if (cached && !expired) return cached.mode;
  } catch {
    sessionStorage.removeItem(MODE_KEY);
  }
  return 'unknown';
}

/** extra: { lost } mất kết nối giữa chừng, { url } địa chỉ JSON Server đã trả lời. */
function writeMode(mode, extra = {}) {
  sessionStorage.setItem(MODE_KEY, JSON.stringify({ mode, at: Date.now(), ...extra }));
}

/** Địa chỉ JSON Server dùng cho tab này. */
function serverUrl() {
  return JSON.parse(sessionStorage.getItem(MODE_KEY) || '{}').url || API_CONFIG.baseUrl;
}

/** Trả về 'server' | 'local' | 'unknown' (chưa gọi API lần nào). */
export function getApiMode() {
  return readMode();
}

/* ---------- Tiện ích ---------- */
const clone = (value) => JSON.parse(JSON.stringify(value));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function generateId(resource) {
  const prefix = ID_PREFIX[resource] || resource.slice(0, 3);
  const random = Math.random().toString(36).slice(2, 6);
  return `${prefix}_${Date.now().toString(36)}${random}`;
}

function assertResource(resource) {
  if (!Object.prototype.hasOwnProperty.call(DEFAULT_DB, resource)) {
    throw new ApiError(`Tài nguyên "${resource}" không tồn tại.`, 404);
  }
}

function buildQuery(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    params.append(key, String(value));
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

function matchFilters(item, filters = {}) {
  return Object.entries(filters).every(([key, value]) => {
    if (value === undefined || value === null || value === '') return true;
    if (key === 'q') {
      const needle = String(value).toLowerCase();
      return Object.values(item).some((field) =>
        ['string', 'number'].includes(typeof field) && String(field).toLowerCase().includes(needle)
      );
    }
    return String(item[key]) === String(value);
  });
}

/* ---------- Tầng LocalStorage ---------- */
function readLocalDB() {
  let db = null;
  try {
    db = JSON.parse(localStorage.getItem(DB_KEY) || 'null');
  } catch {
    db = null;
  }
  if (!db || typeof db !== 'object' || localStorage.getItem(DB_VERSION_KEY) !== DB_VERSION) {
    db = clone(DEFAULT_DB);
    writeLocalDB(db);
    return db;
  }
  // Bổ sung bảng mới nếu seed-data được mở rộng sau khi đã lưu localStorage
  let patched = false;
  Object.keys(DEFAULT_DB).forEach((key) => {
    if (!(key in db)) {
      db[key] = clone(DEFAULT_DB[key]);
      patched = true;
    }
  });
  if (patched) localStorage.setItem(DB_KEY, JSON.stringify(db));
  return db;
}

function writeLocalDB(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
  localStorage.setItem(DB_VERSION_KEY, DB_VERSION);
}

const local = {
  getAll(resource, filters) {
    const db = readLocalDB();
    const data = db[resource];
    if (SINGULAR_RESOURCES.has(resource) || !Array.isArray(data)) return clone(data);
    return clone(data.filter((item) => matchFilters(item, filters)));
  },
  getById(resource, id) {
    const db = readLocalDB();
    if (SINGULAR_RESOURCES.has(resource)) return clone(db[resource]);
    const found = db[resource].find((item) => String(item.id) === String(id));
    if (!found) throw new ApiError('Không tìm thấy bản ghi.', 404);
    return clone(found);
  },
  create(resource, payload) {
    const db = readLocalDB();
    if (SINGULAR_RESOURCES.has(resource)) throw new ApiError('Không thể tạo mới tài nguyên đơn.', 400);
    if (db[resource].some((item) => String(item.id) === String(payload.id))) {
      throw new ApiError('ID đã tồn tại.', 409);
    }
    db[resource].push(payload);
    writeLocalDB(db);
    return clone(payload);
  },
  update(resource, id, payload) {
    const db = readLocalDB();
    if (SINGULAR_RESOURCES.has(resource)) {
      db[resource] = { ...db[resource], ...payload, id: db[resource].id };
      writeLocalDB(db);
      return clone(db[resource]);
    }
    const index = db[resource].findIndex((item) => String(item.id) === String(id));
    if (index === -1) throw new ApiError('Không tìm thấy bản ghi để cập nhật.', 404);
    db[resource][index] = { ...db[resource][index], ...payload, id: db[resource][index].id };
    writeLocalDB(db);
    return clone(db[resource][index]);
  },
  replace(resource, id, payload) {
    const db = readLocalDB();
    if (SINGULAR_RESOURCES.has(resource)) {
      db[resource] = { id: db[resource].id, ...payload };
      writeLocalDB(db);
      return clone(db[resource]);
    }
    const index = db[resource].findIndex((item) => String(item.id) === String(id));
    if (index === -1) throw new ApiError('Không tìm thấy bản ghi để thay thế.', 404);
    db[resource][index] = { id: db[resource][index].id, ...payload };
    writeLocalDB(db);
    return clone(db[resource][index]);
  },
  remove(resource, id) {
    const db = readLocalDB();
    const index = db[resource].findIndex((item) => String(item.id) === String(id));
    if (index === -1) throw new ApiError('Không tìm thấy bản ghi để xóa.', 404);
    db[resource].splice(index, 1);
    writeLocalDB(db);
    return true;
  }
};

/**
 * Chép bản ghi JSON Server vừa trả về sang localStorage (thêm mới hoặc ghi đè theo id).
 * Nhờ vậy hai nơi khớp nhau, và nếu server tắt thì web chạy tiếp với dữ liệu mới nhất.
 */
function mirrorToLocal(resource, data) {
  if (!data) return;
  try {
    const db = readLocalDB();
    if (SINGULAR_RESOURCES.has(resource)) {
      db[resource] = data;
    } else {
      [].concat(data).forEach((row) => {
        const index = db[resource].findIndex((item) => String(item.id) === String(row.id));
        if (index === -1) db[resource].push(row);
        else db[resource][index] = row;
      });
    }
    writeLocalDB(db);
  } catch {
    /* Bản chép chỉ để dự phòng: lỗi ở đây không được làm hỏng thao tác chính */
  }
}

/* ---------- Tầng JSON Server ----------
   Chạy với --watch, JSON Server tự khởi động lại khi hai lần ghi đến quá sát nhau: yêu cầu rơi vào lúc đó
   bị từ chối, có khi bản ghi đã báo lưu xong vẫn mất. Vì vậy các lần ghi xếp hàng, cách nhau một nhịp. */
const WRITE_GAP_MS = 60;
let writeQueue = Promise.resolve();

function serverRequest(path, options = {}) {
  const send = () => sendRequest(path, options);
  if (!options.method) return send(); // đọc (GET) thì không phải chờ
  const result = writeQueue.then(send);
  writeQueue = result.catch(() => {}).then(() => sleep(WRITE_GAP_MS));
  return result;
}

async function sendRequest(path, { timeout = API_CONFIG.requestTimeoutMs, ...options }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let response;
  try {
    response = await fetch(`${serverUrl()}/${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      signal: controller.signal
    });
  } catch (error) {
    throw new OfflineError(error.name === 'AbortError' ? 'Hết thời gian chờ server.' : 'Không kết nối được server.');
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    const message = response.status === 404 ? 'Không tìm thấy bản ghi.' : `Server báo lỗi (${response.status}).`;
    throw new ApiError(message, response.status);
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function resourcePath(resource, id) {
  if (SINGULAR_RESOURCES.has(resource) || id === undefined || id === null) return resource;
  return `${resource}/${encodeURIComponent(id)}`;
}

/* ---------- Bộ điều phối: server trước, localStorage sau ---------- */
let probe = null;

/** JSON Server chỉ mở một trong hai địa chỉ của localhost. Firefox trên Windows thử nhầm địa chỉ kia thì chậm 2 giây. */
const SERVER_URLS = ['localhost', '[::1]', '127.0.0.1'].map((host) => API_CONFIG.baseUrl.replace('localhost', host));

/**
 * Đọc thử programConfig trong Web Worker (js/api-probe.js) để server tắt thì Console vẫn sạch.
 * Trình duyệt không chạy được Worker thì đọc thử ngay tại trang.
 * Trả về địa chỉ server, hoặc null nếu server tắt hay cổng 3000 là ứng dụng khác (không có cấu hình của StemQuest).
 */
function probeServer() {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./api-probe.js', import.meta.url));
    const done = (settle, value) => { clearTimeout(limit); worker.terminate(); settle(value); };
    const limit = setTimeout(() => done(reject), API_CONFIG.timeoutMs * 3); // Worker im lặng thì không để trang chờ mãi
    worker.onmessage = ({ data }) => done(resolve, data);
    worker.onerror = (event) => { event.preventDefault(); done(reject); };
    worker.postMessage({ urls: SERVER_URLS, timeout: API_CONFIG.timeoutMs });
  })
    .catch(async () => ({ url: API_CONFIG.baseUrl, config: await sendRequest('programConfig', { timeout: API_CONFIG.timeoutMs }) }))
    .then((found) => (found?.config?.academicYear ? found.url : null), () => null);
}

/** Chưa biết server bật hay tắt: chỉ dò MỘT lần, các lời gọi song song cùng chờ. */
function detectMode() {
  probe = probe || probeServer()
    .then((url) => writeMode(url ? 'server' : 'local', { url }))
    .finally(() => { probe = null; });
  return probe;
}

/** Dò lại JSON Server ngay (nút "Kiểm tra lại" ở trang Cài đặt). Trả về 'server' | 'local'. */
export async function refreshApiMode() {
  sessionStorage.removeItem(MODE_KEY);
  if (readMode() === 'unknown') await detectMode();
  return readMode();
}

/** Mất kết nối giữa chừng: server có thể chỉ đang khởi động lại, nên dò thêm vài lần trước khi chuyển sang localStorage. */
let reconnecting = null;
function serverIsBack() {
  reconnecting = reconnecting || (async () => {
    for (const ms of [100, 300, 600]) {
      await sleep(ms);
      if (await probeServer()) return true;
    }
    return false;
  })().finally(() => { reconnecting = null; });
  return reconnecting;
}

/** serverFn nhận again = true khi phải gửi lại sau một lần mất kết nối. */
async function run(resource, serverFn, localFn) {
  if (API_CONFIG.delayMs > 0) await sleep(API_CONFIG.delayMs);
  if (API_CONFIG.forceError) {
    throw new ApiError('Lỗi mô phỏng: không thể tải dữ liệu (forceError đang bật).', 500);
  }
  if (readMode() === 'unknown') await detectMode();
  for (let again = false; readMode() !== 'local'; again = true) {
    try {
      const result = await serverFn(again);
      mirrorToLocal(resource, result);
      return result;
    } catch (error) {
      if (!(error instanceof OfflineError)) throw error;
      if (again || !(await serverIsBack())) writeMode('local', { lost: true });
    }
  }
  return localFn();
}

/* ---------- API công khai ---------- */

/** Lấy danh sách (hoặc object đơn với programConfig). filters: { field: value, q: 'từ khóa' }. */
export async function getAll(resource, filters = {}) {
  assertResource(resource);
  const result = await run(
    resource,
    () => serverRequest(`${resource}${SINGULAR_RESOURCES.has(resource) ? '' : buildQuery(filters)}`),
    () => local.getAll(resource, filters)
  );
  if (API_CONFIG.forceEmpty && Array.isArray(result)) return [];
  return result;
}

export async function getById(resource, id) {
  assertResource(resource);
  return run(
    resource,
    () => serverRequest(resourcePath(resource, id)),
    () => local.getById(resource, id)
  );
}

export async function create(resource, payload = {}) {
  assertResource(resource);
  const { id, ...data } = payload;
  const record = { id: id || generateId(resource), ...data };
  return run(
    resource,
    async (again) => {
      // Gửi lại: có thể lần trước server đã lưu rồi, chỉ là câu trả lời không về tới nơi
      const [saved] = again ? await serverRequest(`${resource}?id=${encodeURIComponent(record.id)}`) : [];
      return saved || serverRequest(resource, { method: 'POST', body: JSON.stringify(record) });
    },
    () => local.create(resource, record)
  );
}

/** Cập nhật một phần (PATCH). Với programConfig có thể bỏ qua id. */
export async function update(resource, id, payload = {}) {
  assertResource(resource);
  const { id: _ignored, ...changes } = payload;
  return run(
    resource,
    () => serverRequest(resourcePath(resource, id), { method: 'PATCH', body: JSON.stringify(changes) }),
    () => local.update(resource, id, changes)
  );
}

/** Ghi đè toàn bộ bản ghi (PUT): trường nào không gửi lên sẽ mất. Chỉ sửa vài trường thì dùng update(). */
export async function replace(resource, id, payload = {}) {
  assertResource(resource);
  const { id: payloadId, ...data } = payload;
  return run(
    resource,
    () => serverRequest(resourcePath(resource, id), { method: 'PUT', body: JSON.stringify({ id: id || payloadId, ...data }) }),
    () => local.replace(resource, id, data)
  );
}

/** Xóa mềm: chỉ đổi status (archived / disabled ...), không bao giờ DELETE. */
export async function softDelete(resource, id, nextStatus = 'archived') {
  return update(resource, id, { status: nextStatus });
}

/** Xóa hẳn (DELETE). Chỉ cho phép với nhiệm vụ con và thông báo; bảng khác phải dùng softDelete(). */
export async function remove(resource, id) {
  assertResource(resource);
  if (!HARD_DELETE_ALLOWED.has(resource)) {
    throw new ApiError(`Không xóa hẳn dữ liệu "${resource}". Hãy dùng softDelete() để lưu trữ hoặc vô hiệu hóa.`, 400);
  }
  return run(
    resource,
    async (again) => {
      try {
        await serverRequest(resourcePath(resource, id), { method: 'DELETE' });
      } catch (error) {
        if (!(again && error.status === 404)) throw error; // gửi lại mà báo 404: lần trước đã xóa xong
      }
      try { local.remove(resource, id); } catch { /* bản chép chưa có bản ghi này */ }
    },
    () => { local.remove(resource, id); }
  );
}

/** Nạp lại dữ liệu mẫu cho localStorage (không ảnh hưởng db.json trên server). */
export function resetLocalDatabase() {
  const fresh = clone(DEFAULT_DB);
  writeLocalDB(fresh);
  sessionStorage.removeItem(MODE_KEY);
  return fresh;
}
