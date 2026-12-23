/* =====================================================================
   StemQuest — js/api-probe.js (SV3)
   Web Worker dò JSON Server cho js/api.js.
   fetch hỏng ở trang chính luôn để lại một dòng đỏ trong Console,
   còn fetch hỏng trong Worker thì không (trừ nhân WebKit như Safari), nên việc dò được làm ở đây.
   Nhận { urls, timeout }. Địa chỉ đầu trả lời chậm thì thử thêm các địa chỉ còn lại.
   Trả về { url, config } của địa chỉ trả lời trước, hoặc null nếu server tắt.
   ===================================================================== */
const SLOW_MS = 200;

self.onmessage = async ({ data: { urls: [first, ...others], timeout } }) => {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), timeout);
  const read = async (url) => {
    const response = await fetch(`${url}/programConfig`, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return { url, config: await response.json() };
  };
  const main = read(first);
  const slow = new Promise((resolve) => setTimeout(resolve, SLOW_MS));
  try {
    self.postMessage(await Promise.race([main, slow]) || await Promise.any([main, ...others.map(read)]));
  } catch {
    self.postMessage(null); // server tắt, quá giờ hoặc cổng này là ứng dụng khác
  }
};
