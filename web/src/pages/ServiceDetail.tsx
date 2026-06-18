import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, money, Service } from "../api";
import { useAuth } from "../auth";

export default function ServiceDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const [service, setService] = useState<Service | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/services/${id}`).then((r) => setService(r.data.service)).catch(() => setError("Not found"));
  }, [id]);

  async function book() {
    if (!user) return nav("/login");
    if (user.role !== "USER") {
      setError("Only customers can book services.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const r = await api.post("/orders", { serviceId: id });
      nav(`/checkout/${r.data.order.id}`);
    } catch (err: any) {
      setError(err?.response?.data?.error || "Could not create order");
    } finally {
      setBusy(false);
    }
  }

  if (error && !service) return <p className="text-red-600">{error}</p>;
  if (!service) return <p>Loading…</p>;

  return (
    <div className="max-w-2xl mx-auto bg-white border rounded-lg p-6">
      <div className="text-xs text-indigo-600 mb-1">{service.category.name}</div>
      <h1 className="text-2xl font-bold">{service.title}</h1>
      <p className="text-slate-500 mb-1">by {service.vendor.businessName}</p>
      <p className="my-4">{service.description}</p>
      <div className="flex gap-6 text-sm text-slate-600 mb-6">
        <span>⏱ {service.durationMin} min</span>
        <span className="font-bold text-lg text-slate-900">{money(service.priceCents)}</span>
      </div>
      {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
      <button onClick={book} disabled={busy}
        className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg disabled:opacity-50">
        {busy ? "…" : "Book & Checkout"}
      </button>
    </div>
  );
}
