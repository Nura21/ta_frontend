import {
  ApiError,
  apiDelete,
  apiGet,
  apiPost,
  clearStoredToken,
  extractFieldErrors,
  getBackendMode,
  getStoredToken,
  registerUnauthorizedHandler,
  resetBackendMode,
  setStoredToken,
} from "@/lib/apiClient";

function mockJsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    headers: new Headers({ "content-type": "application/json" }),
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe("apiClient", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    clearStoredToken();
    resetBackendMode();
    registerUnauthorizedHandler(null);
    global.fetch = jest.fn();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it("injects Accept, Content-Type, and Bearer Authorization header when token is stored", async () => {
    setStoredToken("secret-jwt-token");
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      mockJsonResponse({ success: true, code: "OK", message: "Fetched", data: [] })
    );

    await apiGet("/books", { page: 2, search: "Grimoire" });

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe("http://127.0.0.1:8000/api/books?page=2&search=Grimoire");

    const headers = init.headers as Headers;
    expect(headers.get("Accept")).toBe("application/json");
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.get("Authorization")).toBe("Bearer secret-jwt-token");
  });

  it("extracts Laravel 422 validation field errors directly from JSON response", async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      mockJsonResponse(
        {
          success: false,
          code: "VALIDATION_ERROR",
          message: "The given data was invalid.",
          errors: {
            isbn: ["The isbn has already been taken."],
            title: ["The title field is required."],
          },
        },
        422
      )
    );

    await expect(apiPost("/books", { title: "" })).rejects.toThrow(ApiError);

    (global.fetch as jest.Mock).mockResolvedValueOnce(
      mockJsonResponse(
        {
          success: false,
          code: "VALIDATION_ERROR",
          message: "The given data was invalid.",
          errors: {
            isbn: ["The isbn has already been taken."],
          },
        },
        422
      )
    );

    try {
      await apiPost("/books", { isbn: "123" });
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      const apiErr = error as ApiError;
      expect(apiErr.status).toBe(422);
      expect(apiErr.code).toBe("VALIDATION_ERROR");
      expect(apiErr.getFieldError("isbn")).toBe(
        "The isbn has already been taken."
      );
      expect(extractFieldErrors(apiErr)).toEqual({
        isbn: "The isbn has already been taken.",
      });
    }
  });

  it("preserves HTTP 409 Conflict message from Laravel referential integrity guard", async () => {
    setStoredToken("jwt-token");
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      mockJsonResponse(
        {
          success: false,
          code: "CONFLICT",
          message: "Cannot delete author with linked books.",
        },
        409
      )
    );

    await expect(apiDelete("/authors/5")).rejects.toMatchObject({
      status: 409,
      code: "CONFLICT",
      message: "Cannot delete author with linked books.",
    });
  });

  it("clears stored JWT and triggers unauthorized handler on HTTP 401", async () => {
    setStoredToken("revoked-jwt");
    const onUnauthorized = jest.fn();
    registerUnauthorizedHandler(onUnauthorized);

    (global.fetch as jest.Mock).mockResolvedValueOnce(
      mockJsonResponse(
        {
          success: false,
          code: "TOKEN_REVOKED",
          message: "Token has been revoked.",
        },
        401
      )
    );

    await expect(apiGet("/books")).rejects.toMatchObject({
      status: 401,
      code: "TOKEN_REVOKED",
      message: "Token has been revoked.",
    });

    expect(getStoredToken()).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledWith("Token has been revoked.");
  });

  it("automatically falls back to built-in /api SQLite routes when primary API is unreachable", async () => {
    (global.fetch as jest.Mock)
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(
        mockJsonResponse({
          success: true,
          code: "LOGIN_SUCCESS",
          message: "Welcome back to the Great Library.",
          data: { access_token: "sqlite-jwt", user: { id: 1, name: "Admin", email: "admin@catalog.test" } },
        })
      );

    const res = await apiPost<{ data: { access_token: string } }>(
      "/auth/login",
      { email: "admin@catalog.test", password: "Password123!" },
      { skipAuth: true }
    );

    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toBe(
      "http://127.0.0.1:8000/api/auth/login"
    );
    expect((global.fetch as jest.Mock).mock.calls[1][0]).toBe(
      "/api/auth/login"
    );
    expect(getBackendMode()).toBe("sqlite");
    expect(res.data.access_token).toBe("sqlite-jwt");
  });
});
