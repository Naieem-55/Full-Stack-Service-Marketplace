import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("user@market.test");
  const [password, setPassword] = useState("user123");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      nav("/");
    } catch (err: any) {
      setError(err?.response?.data?.error || "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto bg-white p-6 rounded-lg shadow-sm border mt-8">
      <h1 className="text-xl font-bold mb-4">Log in</h1>
      <form onSubmit={submit} className="space-y-3">
        <input className="w-full border rounded px-3 py-2" placeholder="Email"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="w-full border rounded px-3 py-2" placeholder="Password" type="password"
          value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={busy} className="w-full bg-indigo-600 text-white py-2 rounded disabled:opacity-50">
          {busy ? "…" : "Log in"}
        </button>
      </form>
      <div className="mt-4 text-xs text-slate-500 space-y-1">
        <p className="font-semibold">Seeded test accounts:</p>
        <p>admin@market.test / admin123</p>
        <p>sparkle@market.test / vendor123</p>
        <p>user@market.test / user123</p>
      </div>
    </div>
  );
}
