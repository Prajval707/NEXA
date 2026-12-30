import { apiClient } from "./client";

export function signUp(payload) {
  return apiClient.post("/api/auth/signup", payload, {
    skipAuthRedirect: true,
  });
}

export function signIn(payload) {
  return apiClient.post("/api/auth/signin", payload, {
    skipAuthRedirect: true,
  });
}

export function logout() {
  return apiClient.get("/api/auth/logout");
}
