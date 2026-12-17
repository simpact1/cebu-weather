/**
 * 저장된 태풍 상태가 오래됐으면 요청 시점에 직접 다시 확인한다.
 * (GitHub Actions 스케줄은 지연되거나 60일 무활동 시 꺼지므로 그것에 의존하지 않는다)
 */

const REFRESH_AFTER_MS = 60 * 60 * 1000;
// GDACS 호출은 15초 제한 + 재시도 2회(최대 약 51초)라 그보다 길어야 한다.
const REFRESH_TIMEOUT_MS = 55_000;
const RETRY_AFTER_FAILURE_MS = 5 * 60 * 1000;

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`typhoon check timed out (${ms}ms)`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function isFresh(data, now) {
  const at = Date.parse(data?.lastChecked ?? "");
  return !Number.isNaN(at) && now - at < REFRESH_AFTER_MS;
}

function fallback(stored) {
  // 경고는 오래됐어도 유지하고, 오래된 "영향 없음"은 내보내지 않는다.
  if (stored?.status === "direct" || stored?.status === "indirect") return stored;
  return { status: "error", lastChecked: stored?.lastChecked ?? null };
}

export function createTyphoonStatusGetter({
  load,
  save,
  check,
  now = Date.now,
  timeoutMs = REFRESH_TIMEOUT_MS,
}) {
  let inFlight = null;
  let lastFailureAt = -Infinity;

  async function refresh() {
    const payload = await withTimeout(check(), timeoutMs);
    try {
      await save(payload);
    } catch (err) {
      console.error("typhoon status save failed:", err);
    }
    return payload;
  }

  return async function getTyphoonStatus() {
    const stored = await load();
    if (stored && isFresh(stored, now())) return stored;
    if (now() - lastFailureAt < RETRY_AFTER_FAILURE_MS) return fallback(stored);

    inFlight ??= refresh().finally(() => {
      inFlight = null;
    });

    try {
      return await inFlight;
    } catch (err) {
      console.error("typhoon on-demand refresh failed:", err);
      lastFailureAt = now();
      return fallback(stored);
    }
  };
}
