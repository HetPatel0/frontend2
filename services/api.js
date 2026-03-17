import axios from "axios";

const SESSION_STORAGE_KEY = "cms-session";

export const api = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "https://cmsback.sampaarsh.cloud",
  headers: {
    "Content-Type": "application/json",
  },
});

let authToken = null;

api.interceptors.request.use((config) => {
  if (!authToken && typeof window !== "undefined") {
    const rawSession = window.localStorage.getItem(SESSION_STORAGE_KEY);

    if (rawSession) {
      try {
        authToken = JSON.parse(rawSession)?.token || null;
      } catch {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    }
  }

  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }

  return config;
});

export function setAuthToken(token) {
  authToken = token || null;

  if (authToken) {
    api.defaults.headers.common.Authorization = `Bearer ${authToken}`;
    return;
  }

  delete api.defaults.headers.common.Authorization;
}

export function saveSession(session) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(session),
    );
  }

  setAuthToken(session?.token);

  return session;
}

export function readSession() {
  if (typeof window === "undefined") {
    return null;
  }

  const rawSession = window.localStorage.getItem(SESSION_STORAGE_KEY);

  if (!rawSession) {
    return null;
  }

  try {
    const session = JSON.parse(rawSession);

    if (session?.token) {
      setAuthToken(session.token);
    }

    return session;
  } catch {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
}

export function clearSession() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  }

  setAuthToken(null);
}

export function getErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    const payload = error.response?.data;

    if (typeof payload === "string") {
      return payload;
    }

    if (payload?.error) {
      return payload.error;
    }

    if (Array.isArray(payload?.message)) {
      return payload.message.join(", ");
    }

    if (payload?.message) {
      return payload.message;
    }

    if (error.response?.status === 401) {
      return "Unauthorized request. Please sign in again.";
    }

    if (error.response?.status === 403) {
      return "This account is not allowed to perform that action.";
    }
  }

  return error?.message || "Something went wrong while talking to the API.";
}
