let csrf = "";
export function setCsrf(value) {
  csrf = value;
}
const WAKEUP_DELAYS_MS = [1500, 3000, 5000];
const TRANSIENT_STATUSES = new Set([502, 503, 504]);
export async function api(path, body, key, retryDelays = WAKEUP_DELAYS_MS) {
  const method = body === undefined ? "GET" : "POST";
  const maxAttempts = method === "GET" ? retryDelays.length + 1 : 1;
  let response;
  let lastError;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      response = await fetch("/api/v1" + path, {
        method,
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrf,
          ...(key ? { "Idempotency-Key": key } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (
        !TRANSIENT_STATUSES.has(response.status) ||
        attempt === maxAttempts - 1
      ) {
        break;
      }
    } catch (error) {
      lastError = error;
      if (attempt === maxAttempts - 1) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
  }
  if (!response) {
    throw lastError instanceof Error
      ? lastError
      : new Error("Unable to reach server");
  }
  if (!response.ok) {
    const result = await response
      .json()
      .catch(() => ({ detail: "The request could not be completed" }));
    throw new Error(
      typeof result.detail === "string"
        ? result.detail
        : Array.isArray(result.detail)
          ? result.detail
              .map(
                (issue) =>
                  `${(issue.loc ?? []).filter((part) => part !== "body").join(" › ")} — ${issue.msg ?? "Invalid value"}`,
              )
              .join("\n")
          : "Please check your entries and try again",
    );
  }
  return response.json();
}
export function money(paise) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(paise / 100);
}
export function toPaise(value) {
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(value))
    throw new Error("Enter a positive amount with up to two decimal places");
  const [whole, fraction = ""] = value.split(".");
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (result <= 0) throw new Error("Amount must be greater than zero");
  return result;
}
