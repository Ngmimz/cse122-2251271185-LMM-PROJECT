/* =====================================================================
   StemQuest — js/api-probe.js (SV3)
   Web Worker dò JSON Server cho js/api.js.
   fetch hỏng ở trang chính luôn để lại một dòng đỏ trong Console,
   còn fetch hỏng trong Worker thì không, nên việc dò được làm ở đây.
   Nhận { url, timeout }, trả về dữ liệu đọc được hoặc null nếu server tắt.
   ===================================================================== */
self.onmessage = async ({ data: { url, timeout } }) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let result = null;
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (response.ok) result = await response.json();
  } catch {
    /* Server tắt, quá giờ hoặc cổng này là ứng dụng khác: trả về null */
  }
  clearTimeout(timer);
  self.postMessage(result);
};
