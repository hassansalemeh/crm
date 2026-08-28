import { apiRequest, authToken } from "./apiClient";
import type { User } from "@/types/api";

type AuthPayload = { user: User; token: string };

export const authService = {
  login: async (email: string, password: string) => {
    const data = await apiRequest<AuthPayload>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    authToken.set(data.token);
    return data.user;
  },
  register: async (name: string, email: string, password: string) => {
    const data = await apiRequest<AuthPayload>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    authToken.set(data.token);
    return data.user;
  },
  me: () => apiRequest<{ user: User }>("/auth/me"),
  logout: authToken.clear,
};
