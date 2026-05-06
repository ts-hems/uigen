import { describe, test, expect, vi, beforeEach } from "vitest";

const {
  mockSign,
  mockSetProtectedHeader,
  mockSetExpirationTime,
  mockSetIssuedAt,
  mockCookieGet,
  mockCookieSet,
  mockCookieDelete,
} = vi.hoisted(() => ({
  mockSign: vi.fn(),
  mockSetProtectedHeader: vi.fn(),
  mockSetExpirationTime: vi.fn(),
  mockSetIssuedAt: vi.fn(),
  mockCookieGet: vi.fn(),
  mockCookieSet: vi.fn(),
  mockCookieDelete: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("jose", () => ({
  SignJWT: vi.fn().mockImplementation(() => ({
    setProtectedHeader: mockSetProtectedHeader.mockReturnThis(),
    setExpirationTime: mockSetExpirationTime.mockReturnThis(),
    setIssuedAt: mockSetIssuedAt.mockReturnThis(),
    sign: mockSign,
  })),
  jwtVerify: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    get: mockCookieGet,
    set: mockCookieSet,
    delete: mockCookieDelete,
  }),
}));

import { createSession, getSession, deleteSession, verifySession } from "@/lib/auth";
import { SignJWT, jwtVerify } from "jose";
import { NextRequest } from "next/server";

beforeEach(() => {
  vi.clearAllMocks();
  // Re-apply mockReturnThis after clearAllMocks since the chain methods need it
  mockSetProtectedHeader.mockReturnThis();
  mockSetExpirationTime.mockReturnThis();
  mockSetIssuedAt.mockReturnThis();
});

describe("createSession", () => {
  test("signs a JWT with correct claims and sets httpOnly cookie", async () => {
    mockSign.mockResolvedValue("mock-token");

    await createSession("user-123", "test@example.com");

    expect(SignJWT).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user-123", email: "test@example.com" })
    );
    expect(mockSetProtectedHeader).toHaveBeenCalledWith({ alg: "HS256" });
    expect(mockSetExpirationTime).toHaveBeenCalledWith("7d");
    expect(mockSetIssuedAt).toHaveBeenCalled();
    expect(mockSign).toHaveBeenCalled();

    expect(mockCookieSet).toHaveBeenCalledWith(
      "auth-token",
      "mock-token",
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      })
    );
  });

  test("sets cookie expiry approximately 7 days in the future", async () => {
    mockSign.mockResolvedValue("mock-token");
    const before = Date.now();

    await createSession("user-123", "test@example.com");

    const after = Date.now();
    const cookieOptions = mockCookieSet.mock.calls[0][2];
    const expiresMs = cookieOptions.expires.getTime();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    expect(expiresMs).toBeGreaterThanOrEqual(before + sevenDaysMs);
    expect(expiresMs).toBeLessThanOrEqual(after + sevenDaysMs);
  });

  test("includes expiresAt in the JWT payload", async () => {
    mockSign.mockResolvedValue("mock-token");
    const before = Date.now();

    await createSession("user-123", "test@example.com");

    const jwtPayload = vi.mocked(SignJWT).mock.calls[0][0] as any;
    expect(jwtPayload.expiresAt).toBeInstanceOf(Date);
    expect(jwtPayload.expiresAt.getTime()).toBeGreaterThan(before);
  });
});

describe("getSession", () => {
  test("returns null when no auth cookie is present", async () => {
    mockCookieGet.mockReturnValue(undefined);

    const session = await getSession();

    expect(session).toBeNull();
  });

  test("returns session payload when token is valid", async () => {
    mockCookieGet.mockReturnValue({ value: "valid-token" });
    const payload = {
      userId: "user-123",
      email: "test@example.com",
      expiresAt: new Date(),
    };
    vi.mocked(jwtVerify).mockResolvedValue({ payload } as any);

    const session = await getSession();

    expect(jwtVerify).toHaveBeenCalledWith("valid-token", expect.anything());
    expect(session).toEqual(payload);
  });

  test("returns null when token verification fails", async () => {
    mockCookieGet.mockReturnValue({ value: "bad-token" });
    vi.mocked(jwtVerify).mockRejectedValue(new Error("invalid signature"));

    const session = await getSession();

    expect(session).toBeNull();
  });

  test("returns null when token is expired", async () => {
    mockCookieGet.mockReturnValue({ value: "expired-token" });
    vi.mocked(jwtVerify).mockRejectedValue(new Error("JWTExpired"));

    const session = await getSession();

    expect(session).toBeNull();
  });
});

describe("deleteSession", () => {
  test("deletes the auth-token cookie", async () => {
    await deleteSession();

    expect(mockCookieDelete).toHaveBeenCalledWith("auth-token");
  });
});

describe("verifySession", () => {
  function makeRequest(cookieValue?: string): NextRequest {
    const headers: Record<string, string> = {};
    if (cookieValue !== undefined) {
      headers["cookie"] = `auth-token=${cookieValue}`;
    }
    return new NextRequest("http://localhost/", { headers });
  }

  test("returns null when no auth cookie is present", async () => {
    const session = await verifySession(makeRequest());

    expect(session).toBeNull();
  });

  test("returns session payload when token is valid", async () => {
    const payload = {
      userId: "user-456",
      email: "user@example.com",
      expiresAt: new Date(),
    };
    vi.mocked(jwtVerify).mockResolvedValue({ payload } as any);

    const session = await verifySession(makeRequest("valid-token"));

    expect(jwtVerify).toHaveBeenCalledWith("valid-token", expect.anything());
    expect(session).toEqual(payload);
  });

  test("returns null when token verification fails", async () => {
    vi.mocked(jwtVerify).mockRejectedValue(new Error("invalid"));

    const session = await verifySession(makeRequest("bad-token"));

    expect(session).toBeNull();
  });
});
