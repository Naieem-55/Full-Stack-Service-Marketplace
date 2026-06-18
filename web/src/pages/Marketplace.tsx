import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, money, Service } from "../api";

interface Category {
  id: string;
  name: string;
  slug: string;
  _count: { services: number };
}

export default function Marketplace() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [q, setQ] = useState("");
  const [active, setActive] = useState<string>(""); // selected category slug
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/categories").then((r) => setCategories(r.data.categories));
  }, []);

  // Re-fetch whenever search text or category filter changes.
  useEffect(() => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (q.trim()) params.q = q.trim();
    if (active) params.category = active;
    api.get("/services", { params }).then((r) => {
      setServices(r.data.services);
      setLoading(false);
    });
  }, [q, active]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1">Find a service</h1>
        <p className="text-slate-500 text-sm">Book trusted vendors near you.</p>
      </div>

      <input
        className="w-full border rounded-lg px-4 py-2 mb-4"
        placeholder="Search services… (e.g. cleaning, AC, facial)"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      <div className="flex flex-wrap gap-2 mb-6">
        <button onClick={() => setActive("")}
          className={`px-3 py-1.5 rounded-full text-sm border ${active === "" ? "bg-indigo-600 text-white" : "bg-white"}`}>
          All
        </button>
        {categories.map((c) => (
          <button key={c.id} onClick={() => setActive(c.slug)}
            className={`px-3 py-1.5 rounded-full text-sm border ${active === c.slug ? "bg-indigo-600 text-white" : "bg-white"}`}>
            {c.name} <span className="opacity-60">({c._count.services})</span>
          </button>
        ))}
      </div>

      {loading ? (
        <p>Loading…</p>
      ) : services.length === 0 ? (
        <p className="text-slate-500">No services match your search.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <Link key={s.id} to={`/services/${s.id}`}
              className="bg-white border rounded-lg p-4 hover:shadow-md transition block">
              <div className="text-xs text-indigo-600 mb-1">{s.category.name}</div>
              <div className="font-semibold">{s.title}</div>
              <div className="text-sm text-slate-500 line-clamp-2 mb-3">{s.description}</div>
              <div className="flex items-center justify-between">
                <span className="font-bold">{money(s.priceCents)}</span>
                <span className="text-xs text-slate-400">{s.vendor.businessName}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
