import type { ApiResponse } from "@/types/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
const TOKEN_KEY = "nextudio_token";

export const authToken = {
  get: () => (typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY)),
  set: (token: string) => window.localStorage.setItem(TOKEN_KEY, token),
  clear: () => window.localStorage.removeItem(TOKEN_KEY),
};

export const apiRequest = async <T>(path: string, options: RequestInit = {}): Promise<T> => {
  const token = authToken.get();
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | { message?: string } | null;

  if (!response.ok) {
    throw new Error(payload && "message" in payload && payload.message ? payload.message : "Request failed");
  }

  if (!payload || !("data" in payload)) {
    throw new Error("Unexpected API response");
  }

  return payload.data;
};

export const apiRequestBlob = async (path: string): Promise<Blob> => {
  const token = authToken.get();
  const response = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    throw new Error("Could not generate PDF");
  }

  return response.blob();
};
