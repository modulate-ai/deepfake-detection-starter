import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/detect/route";
import { MAX_UPLOAD_BYTES, VELMA_BATCH_URL } from "@/lib/velma";

let nextIp = 0;

function request(file?: File | string, ip = `203.0.113.${++nextIp}`) {
  const form = new FormData();
  if (file !== undefined) form.append("file", file);
  return new NextRequest("http://localhost/api/detect", {
    method: "POST",
    body: form,
    headers: { "x-forwarded-for": ip },
  });
}

const audio = (name = "clip.wav", size = 100) => new File([new Uint8Array(size)], name, { type: "audio/wav" });

const velmaJson = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

async function errorOf(res: Response) {
  return (await res.json()).error as { code: string; message: string };
}

beforeEach(() => {
  vi.stubEnv("VELMA_API_KEY", "test-key");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/detect: request checks (Velma is never called)", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("must not reach Velma"))));
  });

  it("rejects a request with no file field", async () => {
    const res = await POST(request());
    expect(res.status).toBe(400);
    expect((await errorOf(res)).code).toBe("no_file");
  });

  it("rejects a plain text field named file", async () => {
    const res = await POST(request("not a file"));
    expect((await errorOf(res)).code).toBe("no_file");
  });

  it("rejects an empty file", async () => {
    const res = await POST(request(audio("clip.wav", 0)));
    expect(res.status).toBe(400);
    expect((await errorOf(res)).code).toBe("empty");
  });

  it("rejects a file over the upload cap with 413", async () => {
    const res = await POST(request(audio("big.wav", MAX_UPLOAD_BYTES + 1)));
    expect(res.status).toBe(413);
    expect((await errorOf(res)).code).toBe("too_large");
  });

  it("accepts a file of exactly the cap", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(velmaJson(200, { filename: "a", duration_ms: 1, frames: [] }))));
    const res = await POST(request(audio("max.wav", MAX_UPLOAD_BYTES)));
    expect(res.status).toBe(200);
  });

  it("rejects an unsupported extension with 415", async () => {
    const res = await POST(request(audio("notes.txt")));
    expect(res.status).toBe(415);
    expect((await errorOf(res)).code).toBe("bad_type");
  });

  it("reports a missing server key without echoing anything secret", async () => {
    vi.stubEnv("VELMA_API_KEY", "");
    const res = await POST(request(audio()));
    expect(res.status).toBe(500);
    expect((await errorOf(res)).code).toBe("missing_key");
  });

  it("answers 429 with Retry-After after six requests from one address", async () => {
    const ip = "192.0.2.77";
    for (let i = 0; i < 6; i++) await POST(request(audio("notes.txt"), ip));
    const res = await POST(request(audio("notes.txt"), ip));
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((await errorOf(res)).code).toBe("rate_limited");
  });
});

describe("POST /api/detect: calling Velma", () => {
  it("sends the key in X-API-Key and the audio as upload_file, and returns frames plus a summary", async () => {
    const frames = [
      { start_time_ms: 0, end_time_ms: 4000, verdict: "non-synthetic", confidence: 0.95 },
      { start_time_ms: 4000, end_time_ms: 8000, verdict: "non-synthetic", confidence: 0.85 },
    ];
    const fetchMock = vi.fn(() => Promise.resolve(velmaJson(200, { filename: "clip.wav", duration_ms: 8000, frames })));
    vi.stubGlobal("fetch", fetchMock);

    const res = await POST(request(audio()));
    expect(res.status).toBe(200);

    const calls = fetchMock.mock.calls as unknown as [string, RequestInit][];
    const [url, init] = calls[0];
    expect(url).toBe(VELMA_BATCH_URL);
    expect((init.headers as Record<string, string>)["X-API-Key"]).toBe("test-key");
    expect((init.body as FormData).get("upload_file")).toBeInstanceOf(File);

    const body = await res.json();
    expect(body.frames).toEqual(frames);
    expect(body.summary).toMatchObject({ label: "real", naturalShare: 1 });
    expect(JSON.stringify(body)).not.toContain("test-key");
  });

  it("treats a 200 without a frames array as an upstream error", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(velmaJson(200, { filename: "x" }))));
    const res = await POST(request(audio()));
    expect(res.status).toBe(502);
    expect((await errorOf(res)).code).toBe("upstream");
  });

  it.each([
    [401, 502, "unauthorized", {}],
    [403, 502, "forbidden", {}],
    [413, 413, "too_large", {}],
    [422, 422, "too_short", { detail: "Audio shorter than 0.5 s" }],
    [400, 400, "bad_type", {}],
    [504, 504, "timeout", {}],
    [500, 502, "upstream", {}],
  ])("maps Velma %i to %i %s", async (velmaStatus, status, code, body) => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(velmaJson(velmaStatus, body))));
    const res = await POST(request(audio()));
    expect(res.status).toBe(status);
    expect((await errorOf(res)).code).toBe(code);
  });

  it("passes Velma's detail through for 422", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(velmaJson(422, { detail: "Audio shorter than 0.5 s" }))));
    expect((await errorOf(await POST(request(audio())))).message).toBe("Audio shorter than 0.5 s");
  });

  it("separates a credits 429 from a concurrency 429", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(velmaJson(429, { detail: "Monthly credit limit reached" }))));
    const quota = await POST(request(audio()));
    expect(quota.status).toBe(502);
    expect((await errorOf(quota)).code).toBe("quota");

    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(velmaJson(429, { detail: "Too many concurrent requests" }))));
    const busy = await POST(request(audio()));
    expect(busy.status).toBe(429);
    expect((await errorOf(busy)).code).toBe("busy");
  });

  it("survives a non-JSON error body", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response("<html>bad gateway</html>", { status: 422 }))));
    const res = await POST(request(audio()));
    expect(res.status).toBe(422);
    expect((await errorOf(res)).code).toBe("too_short");
  });

  it("maps a timeout to 504 and a network failure to 502", async () => {
    const timeout = Object.assign(new Error("timed out"), { name: "TimeoutError" });
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(timeout)));
    expect((await POST(request(audio()))).status).toBe(504);

    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("fetch failed"))));
    const res = await POST(request(audio()));
    expect(res.status).toBe(502);
    expect((await errorOf(res)).code).toBe("upstream");
  });
});
