import { describe, expect, it } from "vitest";
import { MAX_REQUESTS_PER_WINDOW, rateLimit } from "@/lib/rate-limit";

// The limiter keeps module-level state, so every test uses its own IP addresses.
describe("rateLimit", () => {
  it("allows the configured number of requests, then refuses with a retry delay", () => {
    const ip = "198.51.100.1";
    for (let i = 0; i < MAX_REQUESTS_PER_WINDOW; i++) {
      expect(rateLimit(ip, 1_000 + i).ok).toBe(true);
    }
    const blocked = rateLimit(ip, 11_000);
    expect(blocked.ok).toBe(false);
    // The oldest hit was at t=1000 ms and the window is 60 s, so at t=11 000 ms there are 50 s left.
    if (!blocked.ok) expect(blocked.retryAfterSec).toBe(50);
  });

  it("lets requests through again once the oldest one leaves the window", () => {
    const ip = "198.51.100.2";
    for (let i = 0; i < MAX_REQUESTS_PER_WINDOW; i++) rateLimit(ip, 0);
    expect(rateLimit(ip, 59_999).ok).toBe(false);
    expect(rateLimit(ip, 60_000).ok).toBe(true);
  });

  it("counts each address separately", () => {
    for (let i = 0; i < MAX_REQUESTS_PER_WINDOW; i++) rateLimit("198.51.100.3", 0);
    expect(rateLimit("198.51.100.3", 1).ok).toBe(false);
    expect(rateLimit("198.51.100.4", 1).ok).toBe(true);
  });

  it("does not count a refused request against the window", () => {
    const ip = "198.51.100.5";
    for (let i = 0; i < MAX_REQUESTS_PER_WINDOW; i++) rateLimit(ip, 0);
    for (let i = 0; i < 20; i++) rateLimit(ip, 30_000);
    expect(rateLimit(ip, 60_000).ok).toBe(true);
  });
});
