import { FormEvent, useEffect, useState } from "react";
import { api, money, Order, Service } from "../api";

interface Category { id: string; name: string; slug: string }

export default function VendorDashboard() {
  const [tab, setTab] = useState<"services" | "jobs">("services");
  const [services, setServices] = useState<(Service & { _count: { orders: number } })[]>([]);
  const [jobs, setJobs] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [approved, setApproved] = useState<boolean | null>(null);

  // new service form
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("60");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  function loadServices() {
    api.get("/vendor/services").then((r) => setServices(r.data.services));
  }
  function loadJobs() {
    api.get("/vendor/orders").then((r) => setJobs(r.data.orders));
  }

  useEffect(() => {
    loadServices();
    loadJobs();
    api.get("/categories").then((r) => {
      setCategories(r.data.categories);
      if (r.data.categories[0]) setCategoryId(r.data.categories[0].id);
    });
    api.get("/vendor/me").then((r) => setApproved(r.data.vendor.approved));
  }, []);

  async function addService(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/services", {
        title,
        description,
        priceCents: Math.round(parseFloat(price) * 100),
        durationMin: parseInt(duration, 10),
        categoryId,
      });
      setTitle(""); setPrice(""); setDescription("");
      loadServices();
    } catch (err: any) {
      setError(err?.response?.data?.error?.formErrors?.join(", ") || err?.response?.data?.error || "Failed");
    }
  }

  async function toggleActive(s: Service) {
    await api.patch(`/services/${s.id}`, { active: !s.active });
    loadServices();
  }
  async function remove(s: Service) {
    await api.delete(`/services/${s.id}`);
    loadServices();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Vendor Dashboard</h1>
      {approved === false && (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded p-2 mb-4">
          Your vendor account is pending admin approval. Services stay hidden from the marketplace until approved.
        </p>
      )}

      <div className="flex gap-2 mb-4 border-b">
        {(["services", "jobs"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm -mb-px border-b-2 ${tab === t ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500"}`}>
            {t === "services" ? "My Services" : `Jobs Received (${jobs.length})`}
          </button>
        ))}
      </div>

      {tab === "services" && (
        <div className="grid lg:grid-cols-3 gap-6">
          <form onSubmit={addService} className="bg-white border rounded-lg p-4 space-y-2 lg:col-span-1 h-fit">
            <h2 className="font-semibold">Add a service</h2>
            <input className="w-full border rounded px-3 py-2" placeholder="Title"
              value={title} onChange={(e) => setTitle(e.target.value)} required />
            <select className="w-full border rounded px-3 py-2" value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <div className="flex gap-2">
              <input className="w-full border rounded px-3 py-2" placeholder="Price (৳)" type="number" step="0.01"
                value={price} onChange={(e) => setPrice(e.target.value)} required />
              <input className="w-24 border rounded px-3 py-2" placeholder="min" type="number"
                value={duration} onChange={(e) => setDuration(e.target.value)} />
            </div>
            <textarea className="w-full border rounded px-3 py-2" placeholder="Description" rows={3}
              value={description} onChange={(e) => setDescription(e.target.value)} />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button className="w-full bg-indigo-600 text-white py-2 rounded">Add service</button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {services.length === 0 && <p className="text-slate-500">No services yet.</p>}
            {services.map((s) => (
              <div key={s.id} className="bg-white border rounded-lg p-4 flex items-center justify-between">
                <div>
                  <div className="font-semibold">{s.title} {!s.active && <span className="text-xs text-slate-400">(hidden)</span>}</div>
                  <div className="text-sm text-slate-500">{s.category.name} · {money(s.priceCents)} · {s._count.orders} orders</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => toggleActive(s)} className="text-xs border px-2 py-1 rounded">
                    {s.active ? "Hide" : "Show"}
                  </button>
                  <button onClick={() => remove(s)} className="text-xs border px-2 py-1 rounded text-red-600">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "jobs" && (
        <div className="space-y-3">
          {jobs.length === 0 && <p className="text-slate-500">No jobs received yet.</p>}
          {jobs.map((j) => (
            <div key={j.id} className="bg-white border rounded-lg p-4 flex items-center justify-between">
              <div>
                <div className="font-semibold">{j.service.title}</div>
                <div className="text-sm text-slate-500">
                  {j.buyer?.name} ({j.buyer?.email}) · {new Date(j.createdAt).toLocaleString()}
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold">{money(j.amountCents)}</div>
                <span className="text-xs px-2 py-0.5 rounded bg-slate-100">{j.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
