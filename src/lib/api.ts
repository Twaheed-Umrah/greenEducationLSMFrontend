const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
const ACCESS_TOKEN_KEY = "lms.access";
const REFRESH_TOKEN_KEY = "lms.refresh";

export function getBackendOrigin(): string {
  return API_BASE_URL.replace(/\/api\/v1\/?$/, "");
}

export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  const origin = getBackendOrigin();
  return url.startsWith("/") ? `${origin}${url}` : `${origin}/${url}`;
}

type ApiErrorPayload = {
  detail?: string;
  message?: string;
  error?: { message?: string; details?: unknown };
  [key: string]: unknown;
};

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export type RequestOptions = Omit<RequestInit, "body"> & {
  body?: BodyInit | object | null;
  authenticated?: boolean;
  retryUnauthorized?: boolean;
};

export type Page<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

let refreshInFlight: Promise<boolean> | null = null;

export function saveTokens(access: string, refresh?: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACCESS_TOKEN_KEY, access);
  if (refresh) window.localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
}

export function clearTokens() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function hasAccessToken() {
  return typeof window !== "undefined" &&
    Boolean(window.localStorage.getItem(ACCESS_TOKEN_KEY));
}

function getAccessToken() {
  return typeof window === "undefined"
    ? null
    : window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

function getRefreshToken() {
  return typeof window === "undefined"
    ? null
    : window.localStorage.getItem(REFRESH_TOKEN_KEY);
}

function messageFromPayload(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const body = payload as ApiErrorPayload;
  if (typeof body.error?.message === "string") return body.error.message;
  if (typeof body.detail === "string") return body.detail;
  if (typeof body.message === "string") return body.message;
  const errors = Object.entries(body)
    .filter(([key]) => !["code", "success", "error"].includes(key))
    .flatMap(([key, value]) => {
      if (typeof value === "string") return [`${key}: ${value}`];
      if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string");
      return [];
    });
  return errors.length ? errors.join(" ") : fallback;
}

async function decodeResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const contentType = response.headers.get("content-type") ?? "";
  const payload: unknown = contentType.includes("application/json")
    ? await response.json()
    : await response.text();
  if (!response.ok) {
    const body = payload && typeof payload === "object"
      ? payload as ApiErrorPayload
      : undefined;
    throw new ApiError(
      messageFromPayload(payload, `Request failed (${response.status}).`),
      response.status,
      typeof body?.code === "string" ? body.code : undefined,
      body?.error?.details,
    );
  }
  return payload as T;
}

async function rotateAccessToken(): Promise<boolean> {
  const refresh = getRefreshToken();
  if (!refresh) return false;
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
      });
      if (!response.ok) {
        clearTokens();
        return false;
      }
      const tokens = await response.json() as { access: string; refresh?: string };
      saveTokens(tokens.access, tokens.refresh);
      return true;
    } catch {
      clearTokens();
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

export async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    authenticated = true,
    retryUnauthorized = true,
    headers: suppliedHeaders,
    body,
    ...init
  } = options;
  const headers = new Headers(suppliedHeaders);
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && body !== null && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (authenticated) {
    const token = getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    body: body === undefined || body === null
      ? undefined
      : isFormData ||
          typeof body === "string" ||
          (typeof Blob !== "undefined" && body instanceof Blob)
        ? body as BodyInit
        : JSON.stringify(body),
  });
  if (
    response.status === 401 &&
    authenticated &&
    retryUnauthorized &&
    await rotateAccessToken()
  ) {
    return request<T>(path, { ...options, retryUnauthorized: false });
  }
  return decodeResponse<T>(response);
}

export async function downloadFile(path: string, filename: string) {
  const fetchFile = () => {
    const headers = new Headers();
    const token = getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return fetch(`${API_BASE_URL}${path}`, { headers });
  };
  let response = await fetchFile();
  if (response.status === 401 && await rotateAccessToken()) response = await fetchFile();
  if (!response.ok) {
    await decodeResponse<never>(response);
    return;
  }
  const objectUrl = URL.createObjectURL(await response.blob());
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export function listResults<T>(payload: T[] | Page<T> | { results?: T[] }): T[] {
  if (Array.isArray(payload)) return payload;
  if ("results" in payload && Array.isArray(payload.results)) return payload.results;
  return [];
}

export const api = {
  auth: {
    login: (identifier: string, password: string, remember_me: boolean, totp_code = "") =>
      request<{ access: string; refresh: string }>("/auth/login/", {
        method: "POST",
        authenticated: false,
        body: { identifier, password, remember_me, totp_code },
      }),
    requestLoginOtp: (identifier: string) =>
      request<{ detail: string }>("/auth/login/otp/request/", {
        method: "POST",
        authenticated: false,
        body: { identifier },
      }),
    loginWithOtp: (body: {
      identifier: string;
      code: string;
      totp_code?: string;
      remember_me: boolean;
    }) => request<{ access: string; refresh: string }>("/auth/login/otp/verify/", {
      method: "POST",
      authenticated: false,
      body,
    }),
    register: (body: {
      role: "student";
      name: string;
      email: string;
      mobile: string;
      password: string;
      accept_terms: boolean;
      accept_privacy: boolean;
    }) => request<{ detail: string }>("/auth/register/", {
      method: "POST",
      authenticated: false,
      body,
    }),
    verifyEmail: (email: string, code: string) =>
      request<{ detail: string }>("/auth/verify-email/", {
        method: "POST",
        authenticated: false,
        body: { email, code },
      }),
    resendVerification: (email: string) =>
      request<{ detail: string }>("/auth/resend-verification/", {
        method: "POST",
        authenticated: false,
        body: { email },
      }),
    stepUpMfa: (code: string) =>
      request<{ access: string }>("/auth/mfa/step-up/", {
        method: "POST",
        body: { code },
      }),
    forgotPassword: (email: string) =>
      request<{ detail: string }>("/auth/password/forgot/", {
        method: "POST",
        authenticated: false,
        body: { email },
      }),
    resetPassword: (email: string, code: string, new_password: string) =>
      request<{ detail: string }>("/auth/password/reset/", {
        method: "POST",
        authenticated: false,
        body: { email, code, new_password },
      }),
    me: () => request<CurrentUser>("/me/"),
    logout: () => request<{ detail: string }>("/auth/logout/", { method: "POST" }),
    endImpersonation: () =>
      request<void>("/auth/impersonation/end/", { method: "POST" }),
    impersonateUser: (id: number, reason: string) =>
      request<{ access: string }>(`/admin/users/${id}/impersonate/`, {
        method: "POST",
        body: { reason },
      }),
  },
};

export type CurrentUser = {
  id: number;
  name: string;
  email: string;
  mobile: string;
  role: string;
  status: string;
  country: string;
  avatar: string | null;
  permissions: string[];
  teacher_status: string | null;
  date_joined: string;
};
