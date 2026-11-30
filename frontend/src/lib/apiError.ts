import axios from "axios";
import type { APIValidationError } from "../types";

type FastAPIError = {
  msg?: string;
  message?: string;
};

type APIErrorResponse = {
  detail?: string | APIValidationError["detail"] | FastAPIError[];
};

export function getApiErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (!axios.isAxiosError<APIErrorResponse>(error)) {
    return fallback;
  }

  const response = error.response;

  // Server responded with an error
  if (response) {
    const detail = response.data?.detail;

    // FastAPI/custom backend validation errors
    if (Array.isArray(detail) && detail.length > 0) {
      const firstError = detail[0];

      if ("message" in firstError && firstError.message) {
        return firstError.message;
      }

      if ("msg" in firstError && firstError.msg) {
        return firstError.msg;
      }
    }

    // HTTPException detail: "Something went wrong"
    if (typeof detail === "string" && detail.trim()) {
      return detail;
    }

    return fallback;
  }

  // Server couldn't be reached
  if (error.request) {
    return "Couldn't connect to the server. Please check your connection and try again.";
  }

  return error.message || fallback;
}