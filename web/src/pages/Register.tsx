import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"USER" | "VENDOR">("USER");
  const [businessName, setBusinessName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register({ name, email, password, role, businessName: role === "VENDOR" ? businessName : undefined });
      nav(role === "VENDOR" ? "/vendor" : "/");
    } catch (err: any) {
      const e = err?.response?.data?.error;
      setError(typeof e === "string" ? e : "Registration failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto bg-white p-6 rounded-lg shadow-sm border mt-8">
      <h1 className="text-xl font-bold mb-4">Create account</h1>
      <form onSubmit={submit} className="space-y-3">
        <div className="flex gap-2">
          {(["USER", "VENDOR"] as const).map((r) => (
            <button key={r} type="button" onClick={() => setRole(r)}
              className={`flex-1 py-2 rounded text-sm border ${role === r ? "bg-indigo-600 text-white border-indigo-600" : "bg-white"}`}>
              {r === "USER" ? "Customer" : "Vendor"}
            </button>
          ))}
        </div>
        <input className="w-full border rounded px-3 py-2" placeholder="Full name"
          value={name} onChange={(e) => setName(e.target.value)} />
        {role === "VENDOR" && (
          <input className="w-full border rounded px-3 py-2" placeholder="Business name"
            value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
        )}
        <input className="w-full border rounded px-3 py-2" placeholder="Email"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="w-full border rounded px-3 py-2" placeholder="Password (min 6)" type="password"
          value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="text-sm text-red-600">{error}</p>}
        {role === "VENDOR" && (
          <p className="text-xs text-amber-600">New vendors await admin approval before services go live.</p>
        )}
        <button disabled={busy} className="w-full bg-indigo-600 text-white py-2 rounded disabled:opacity-50">
          {busy ? "…" : "Sign up"}
        </button>
      </form>
    </div>
  );
}
