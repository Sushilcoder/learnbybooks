export type Role = "admin" | "school" | "student" | "teacher";

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  status: string;
  admin_level?: "standard" | "super_admin";
  profile?: Record<string, unknown> | null;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body && !isFormData ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  if (response.status === 204) return undefined as T;
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(result.error || "Something went wrong.", response.status);
  }
  return result as T;
}

export function dashboardPath(role: Role) {
  return `/${role}`;
}

export function loginPath(role: Role) {
  return `/login/${role}`;
}
