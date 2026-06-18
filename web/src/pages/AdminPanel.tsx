import { useEffect, useState } from "react";
import { api } from "../api";

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt: string;
  vendorProfile?: { id: string; businessName: string; approved: boolean } | null;
}

export default function AdminPanel() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  function load() {
    api.get("/admin/users").then((r) => { setUsers(r.data.users); setLoading(false); });
  }
  useEffect(load, []);

  async function approve(vendorId: string) {
    await api.patch(`/admin/vendors/${vendorId}/approve`);
    load();
  }

  if (loading) return <p>Loading…</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Admin · Users & Vendors</h1>
      <div className="bg-white border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Email</th>
              <th className="px-4 py-2">Role</th>
              <th className="px-4 py-2">Vendor / Status</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t">
                <td className="px-4 py-2">{u.name}</td>
                <td className="px-4 py-2">{u.email}</td>
                <td className="px-4 py-2">
                  <span className="text-xs bg-slate-100 px-2 py-0.5 rounded">{u.role}</span>
                </td>
                <td className="px-4 py-2">
                  {u.vendorProfile ? (
                    <span>
                      {u.vendorProfile.businessName}{" "}
                      <span className={`text-xs px-2 py-0.5 rounded ${u.vendorProfile.approved ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                        {u.vendorProfile.approved ? "approved" : "pending"}
                      </span>
                    </span>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
                <td className="px-4 py-2 text-right">
                  {u.vendorProfile && !u.vendorProfile.approved && (
                    <button onClick={() => approve(u.vendorProfile!.id)}
                      className="text-xs bg-green-600 text-white px-3 py-1 rounded">Approve</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
