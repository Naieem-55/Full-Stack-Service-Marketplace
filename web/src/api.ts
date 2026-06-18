import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000",
});

// Attach the JWT (if present) to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export type Role = "ADMIN" | "VENDOR" | "USER";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface Service {
  id: string;
  title: string;
  description: string;
  priceCents: number;
  durationMin: number;
  active: boolean;
  category: { id: string; name: string; slug: string };
  vendor: { id: string; businessName: string };
}

export interface Order {
  id: string;
  status: "PENDING" | "PAID" | "COMPLETED" | "CANCELLED";
  amountCents: number;
  createdAt: string;
  service: Service;
  vendor?: { businessName: string };
  buyer?: { name: string; email: string };
  transaction?: { status: string; providerRef: string; cardLast4: string } | null;
}

export function money(cents: number): string {
  return "৳" + (cents / 100).toFixed(2);
}
