import { ACCESS_TOKEN_KEY } from "@/constants/accessKey";
import { apiFetch } from "@/lib/api/client";

export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export function getToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
}

export function isAuthenticated(): boolean {
  return Boolean(getToken());
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const response = await apiFetch<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
  setToken(response.token);
  return response;
}

// The backend `users` table only stores {email, passwordHash} — there is no
// name/role column, so a register call only ever sends {email, password}
// even if the form UI collects more.
export async function register(email: string, password: string): Promise<AuthResponse> {
  const response = await apiFetch<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
  setToken(response.token);
  return response;
}

export function logout(): void {
  clearToken();
}
