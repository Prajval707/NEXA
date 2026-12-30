import { apiClient } from "./client";

export function getCurrentUser() {
  return apiClient.get("/api/user/current", {
    skipAuthRedirect: true,
  });
}

export function updateAssistant(formData) {
  return apiClient.post("/api/user/update", formData, {
    timeout: 45000,
  });
}

export function askAssistant(command) {
  return apiClient.post(
    "/api/user/ask",
    { command },
    {
      timeout: 30000,
    }
  );
}

export function deleteHistoryItem(id) {
  return apiClient.delete(`/api/user/history/${id}`);
}

export function clearAllHistory() {
  return apiClient.delete("/api/user/history");
}
