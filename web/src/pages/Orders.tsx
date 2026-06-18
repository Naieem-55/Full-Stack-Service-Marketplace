import { useEffect, useState } from "react";
import { api, money, Order } from "../api";

const statusColor: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  PAID: "bg-green-100 text-green-700",
  COMPLETED: "bg-blue-100 text-blue-700",
  CANCELLED: "bg-slate-200 text-slate-600",
};

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/orders").then((r) => { setOrders(r.data.orders); setLoading(false); });
  }, []);

  if (loading) return <p>Loading…</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">My Orders</h1>
      {orders.length === 0 ? (
        <p className="text-slate-500">No orders yet. Browse the marketplace to book a service.</p>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="bg-white border rounded-lg p-4 flex items-center justify-between">
              <div>
                <div className="font-semibold">{o.service.title}</div>
                <div className="text-sm text-slate-500">
                  {o.vendor?.businessName} · {new Date(o.createdAt).toLocaleString()}
                </div>
                {o.transaction && (
                  <div className="text-xs text-slate-400 mt-1">
                    Txn {o.transaction.providerRef} · card ••••{o.transaction.cardLast4} · {o.transaction.status}
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="font-bold">{money(o.amountCents)}</div>
                <span className={`text-xs px-2 py-0.5 rounded ${statusColor[o.status] || ""}`}>{o.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
