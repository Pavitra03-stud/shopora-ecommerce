const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "")

export type ApiError = { message: string; status: number }

/** Centralized REST client for the separately deployed Express API. */
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!API_URL) throw new Error("NEXT_PUBLIC_API_URL is not configured. Connect the Shopora API to load live data.")
  const headers = new Headers(options.headers)
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json")
  if (typeof window !== "undefined") {
    const token = sessionStorage.getItem("shopora_access_token")
    if (token) headers.set("Authorization", `Bearer ${token}`)
  }
  const response = await fetch(`${API_URL}${path.startsWith("/") ? path : `/${path}`}`, {
    ...options,
    headers,
    credentials: "include",
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw { message: payload?.message ?? "The request could not be completed.", status: response.status } satisfies ApiError
  return payload as T
}

export const api = {
  products: (query = "") => apiRequest<{ data: unknown[] }>(`/products${query ? `?${query}` : ""}`),
  login: (email: string, password: string) => apiRequest<{ token: string; user: { id: string; name: string; role: string } }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (input: { name: string; email: string; password: string }) => apiRequest("/auth/register", { method: "POST", body: JSON.stringify(input) }),
  createCheckout: (items: Array<{ productId: string; quantity: number }>) => apiRequest<{ orderId: string; amount: number; currency: string; keyId: string }>("/payments/razorpay/order", { method: "POST", body: JSON.stringify({ items }) }),
  verifyPayment: (input: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => apiRequest("/payments/razorpay/verify", { method: "POST", body: JSON.stringify(input) }),
}
