import axios from "axios";

// Change this (or set VITE_API_URL in a .env file) when the backend is not on localhost.
const API_URL = import.meta.env.VITE_API_URL || "https://invoice-app-iray-gvctcjhfe6gzf0cc.centralindia-01.azurewebsites.net";
// The short-lived access token lives only in memory, never in localStorage.
// After a page reload it is restored from the HttpOnly refresh cookie.
let accessToken = null;

function readAccessToken(data) {
  return (
    data?.token ||
    data?.accessToken ||
    data?.access_token ||
    data?.jwt ||
    null
  );
}

export const setAccessToken = (token) => {
  accessToken = token;
};

// Instances that talk to the login endpoints. They send the refresh cookie.
export const authApi = axios.create({
  baseURL: `${API_URL}/api/auth`,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

const accountApi = axios.create({
  baseURL: `${API_URL}/api/account`,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

let refreshPromise = null;

async function requestRefresh() {
  const res = await authApi.post("/refresh");
  accessToken = readAccessToken(res.data);
  if (!accessToken) {
    throw new Error("Refresh response did not include an access token");
  }
  return res.data;
}

/**
 * Gets a new access token using the refresh cookie.
 * Only one refresh runs at a time: inside this tab (shared promise) and across
 * browser tabs (Web Locks), because the refresh token changes on every use.
 */
export function refreshSession() {
  if (!refreshPromise) {
    const run = navigator.locks
      ? navigator.locks.request("invoice-auth-refresh", requestRefresh)
      : requestRefresh();
    refreshPromise = Promise.resolve(run).finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

/**
 * Adds "Authorization: Bearer <token>" to every request of an axios instance and,
 * when the server answers 401, refreshes the session once and repeats the request.
 */
export function attachAuth(instance) {
  instance.interceptors.request.use(async (config) => {
    if (!accessToken) {
      try {
        await refreshSession();
      } catch {
        // Leave the request without an Authorization header. The server will
        // reject it and the existing 401 handler will sign the user out.
      }
    }

    if (accessToken) {
      if (typeof config.headers?.set === "function") {
        if (!config.headers.get("Authorization")) {
          config.headers.set("Authorization", `Bearer ${accessToken}`);
        }
      } else {
        config.headers = config.headers || {};
        if (!config.headers.Authorization) {
          config.headers.Authorization = `Bearer ${accessToken}`;
        }
      }
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const original = error.config;
      if (error.response?.status === 401 && (!original || original._retried)) {
        accessToken = null;
        window.dispatchEvent(new Event("auth:logout"));
        return Promise.reject(error);
      }
      if (error.response?.status === 401 && original && !original._retried) {
        original._retried = true;
        try {
          await refreshSession();
          if (typeof original.headers?.set === "function") {
            original.headers.set("Authorization", `Bearer ${accessToken}`);
          } else {
            original.headers = original.headers || {};
            original.headers.Authorization = `Bearer ${accessToken}`;
          }
          return instance(original);
        } catch {
          accessToken = null;
          window.dispatchEvent(new Event("auth:logout"));
        }
      }
      return Promise.reject(error);
    }
  );
}

/** Same as fetch(), but with the login token (for the few places that do not use axios). */
export async function authFetch(url, options = {}) {
  const send = () =>
    fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });

  let res = await send();
  if (res.status === 401) {
    try {
      await refreshSession();
      res = await send();
    } catch {
      accessToken = null;
      window.dispatchEvent(new Event("auth:logout"));
    }
  }
  return res;
}

attachAuth(api);
attachAuth(accountApi);

// ------------------------------------------------------------------ API calls

export const AuthApi = {
  register: (payload) => authApi.post("/register", payload),
  verifyEmail: (email, code) => authApi.post("/verify-email", { email, code }),
  resendVerification: (email) => authApi.post("/resend-verification", { email }),
  forgotPassword: (email) => authApi.post("/forgot-password", { email }),
  resetPassword: (payload) => authApi.post("/reset-password", payload),

  async login(email, password) {
    const { data } = await authApi.post("/login", { email, password });
    accessToken = readAccessToken(data);
    if (!accessToken) {
      throw new Error("Login response did not include an access token");
    }
    return data;
  },

  async logout() {
    try {
      await authApi.post("/logout");
    } finally {
      accessToken = null;
    }
  },
};

export const AccountApi = {
  async changePassword(payload) {
    const { data } = await accountApi.post("/change-password", payload);
    accessToken = readAccessToken(data); // every other device was logged out; this one gets a fresh session
    if (!accessToken) {
      throw new Error("Change-password response did not include an access token");
    }
    return data;
  },

  async logoutAll() {
    try {
      await accountApi.post("/logout-all");
    } finally {
      accessToken = null;
    }
  },
};

// ------------------------------------------------------------------ errors

const KNOWN_CODES = new Set([
  "INVALID_CREDENTIALS",
  "EMAIL_NOT_VERIFIED",
  "WEAK_PASSWORD",
  "INVALID_CODE",
  "PASSWORD_MISMATCH",
  "WRONG_CURRENT_PASSWORD",
  "SAME_PASSWORD",
  "ACCOUNT_LOCKED",
  "RATE_LIMITED",
  "VALIDATION_ERROR",
]);

/** Turns any failed request into one of our error codes. */
export function errorCode(error) {
  if (!error?.response) return "NETWORK";
  const code = error.response.data?.code;
  if (KNOWN_CODES.has(code)) return code;
  if (error.response.status === 429) return "RATE_LIMITED";
  return "UNKNOWN";
}

/** The translation key of the message to show for a failed request. */
export const errorKey = (error) => `auth.errors.${errorCode(error)}`;