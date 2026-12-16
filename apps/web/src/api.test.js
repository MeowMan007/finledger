import { afterEach, describe, expect, it, vi } from "vitest";
import { api, toPaise } from "./api";
describe("currency input", () => {
  it("preserves every paise without binary fractional arithmetic", () => {
    expect(toPaise("123.45")).toBe(12345);
    expect(toPaise("0.01")).toBe(1);
    expect(toPaise("999999999.99")).toBe(99999999999);
    expect(toPaise("10.1")).toBe(1010);
  });
  it.each(["0", "-1", "1.001", "NaN", "1e3", " 10", "Infinity"])(
    "rejects invalid input %s",
    (value) => {
      expect(() => toPaise(value)).toThrow();
    },
  );
});
describe("api cold-start wakeup retry", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });
  it("retries transient 503 responses on GET requests during wakeup", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("Sleeping", { status: 503 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "ok" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);
    const result = await api("/health/live", undefined, undefined, [1, 1]);
    expect(result.status).toBe("ok");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it("does not automatically retry POST mutations on 503", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ detail: "Waking" }), { status: 503 }),
      );
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      api("/auth/login", { email: "a@b.com", password: "x" }),
    ).rejects.toThrow("Waking");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
