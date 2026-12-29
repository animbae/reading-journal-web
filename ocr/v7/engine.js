/* Tesseract.js 7 browser worker bootstrap. Load only a core verified by the app. */
self.addEventListener("message", (event) => {
  const job = event.data;
  if (job?.action !== "load") return;
  const source = job.payload?.options?.verifiedCore;
  try {
    if (!(source instanceof Blob)) throw new Error("Verified OCR core required");
    const url = URL.createObjectURL(source);
    try {
      importScripts(url);
      if (typeof self.TesseractCore !== "function") throw new Error("Invalid OCR core");
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    event.stopImmediatePropagation();
    self.postMessage({ jobId: job.jobId, status: "reject" });
  }
});
// No network I/O in the worker that handles page pixels. Model/core bytes
// arrive verified from the caller; the only imports are the pinned worker and blob.
self.fetch = () => Promise.reject(new Error("OCR worker network access disabled"));
importScripts(new URL("worker.min.js", self.location.href).href);
