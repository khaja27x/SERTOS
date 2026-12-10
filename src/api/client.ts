/**
 * SERTOS Central HTTP Client
 * Production-ready fetch client with automatic JWT injection, token refresh,
 * dynamic base URL switching (Local vs Production), timeout handling, and unified error handling.
 */

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;
  code?: string;

  constructor(message: string, status: number, errors?: Record<string, string[]>, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
    this.code = code;
  }
}

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'sertos_access_token',
  REFRESH_TOKEN: 'sertos_refresh_token',
  USER_PROFILE: 'sertos_user_profile',
  API_BASE_URL: 'sertos_api_base_url',
  DEMO_MODE: 'sertos_demo_mode',
};

// Default backend URLs
export const BACKEND_URLS = {
  PRODUCTION: 'https://sertos.onrender.com',
  LOCAL: 'http://127.0.0.1:8000',
};

export function getApiBaseUrl(): string {
  const custom = window.localStorage.getItem(STORAGE_KEYS.API_BASE_URL);
  if (custom) return custom;
  return import.meta.env.VITE_API_BASE_URL || BACKEND_URLS.PRODUCTION;
}

export function setApiBaseUrl(url: string) {
  window.localStorage.setItem(STORAGE_KEYS.API_BASE_URL, url);
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {},
  canRefresh = true
): Promise<T> {
  const baseUrl = getApiBaseUrl().replace(/\/+$/, '');
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${path}`;

  const accessToken = window.localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 18000); // 18s timeout

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal,
    });
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Request timed out. Backend server is taking too long to respond.', 408);
    }
    throw new ApiError(
      `Cannot connect to backend at ${baseUrl}. Ensure Django is running or switch to Cloud Backend in topbar.`,
      0
    );
  } finally {
    clearTimeout(timeoutId);
  }

  // Parse JSON response or fallback to null
  const payload = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: T;
    message?: string;
    errors?: Record<string, string[]>;
    error?: { code?: string; message?: string };
    detail?: string;
  } | null;

  // Handle 401 Token Expiry & Automatic Refresh
  if (response.status === 401 && canRefresh && path !== '/api/auth/token/refresh/' && path !== '/api/auth/login/') {
    const refreshToken = window.localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    if (refreshToken) {
      try {
        const refreshResponse = await apiClient<{ access: string; refresh?: string }>(
          '/api/auth/token/refresh/',
          {
            method: 'POST',
            body: JSON.stringify({ refresh: refreshToken }),
          },
          false
        );

        if (refreshResponse?.access) {
          window.localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, refreshResponse.access);
          if (refreshResponse.refresh) {
            window.localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshResponse.refresh);
          }
          // Retry the original request with refreshed token
          return apiClient<T>(endpoint, options, false);
        }
      } catch {
        // Refresh token expired or revoked - clear authentication
        window.localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
        window.localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
      }
    }
  }

  if (!response.ok) {
    let errorMessage = 'Request failed with status ' + response.status;
    if (payload?.message) {
      errorMessage = payload.message;
    } else if (payload?.error?.message) {
      errorMessage = payload.error.message;
    } else if (payload?.detail) {
      errorMessage = payload.detail;
    } else if (payload?.errors) {
      errorMessage = Object.entries(payload.errors)
        .map(([field, errs]) => `${field}: ${Array.isArray(errs) ? errs.join(', ') : errs}`)
        .join(' | ');
    }
    throw new ApiError(errorMessage, response.status, payload?.errors, payload?.error?.code);
  }

  // If DRF wrapped in standard_response envelope { success, data, message }
  if (payload && typeof payload === 'object' && 'data' in payload && payload.data !== undefined) {
    return payload.data as T;
  }

  return (payload as unknown) as T;
}
