const button = document.querySelector("#update");
const status = document.querySelector("#status");
button.addEventListener("click", async () => {
  button.disabled = true;
  status.textContent = "최신 앱을 확인하고 있습니다…";
  try {
    const response = await fetch("./build.json?t=" + Date.now(), {
      cache: "no-store",
      credentials: "same-origin",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("json"))
      throw new Error(
        "사이트 로그인이 필요하거나 서버에 연결할 수 없습니다. Safari에서 사이트 로그인 상태를 확인한 뒤 다시 시도해 주세요.",
      );
    const data = await response.json();
    if (typeof data.build !== "string")
      throw new Error("버전 정보가 올바르지 않습니다.");
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.register("./sw.js", {
        scope: "./",
        updateViaCache: "none",
      });
      await reg.update();
      const worker = reg.installing || reg.waiting;
      if (worker)
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            worker.removeEventListener("statechange", changed);
            reject(
              new Error(
                "다운로드가 지연되고 있습니다. 연결을 확인하고 다시 눌러 주세요.",
              ),
            );
          }, 25000);
          function changed() {
            if (worker.state === "installed")
              worker.postMessage({ type: "SKIP_WAITING" });
            if (worker.state === "activated" || worker.state === "redundant") {
              clearTimeout(timer);
              worker.removeEventListener("statechange", changed);
              worker.state === "activated"
                ? resolve()
                : reject(
                    new Error(
                      "앱 다운로드에 실패했습니다. 다시 시도해 주세요.",
                    ),
                  );
            }
          }
          worker.addEventListener("statechange", changed);
          changed();
        });
    }
    status.textContent = "업데이트 완료. 서재를 열고 있습니다…";
    location.replace("./?updated=" + encodeURIComponent(data.build) + "#home");
  } catch (e) {
    status.textContent = e.message || "업데이트에 실패했습니다.";
    button.disabled = false;
  }
});
