import { FormEvent, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api";

// Mock checkout. Sandbox rule: card ending 0000 is declined, anything else approved.
export default function Checkout() {
  const { orderId } = useParams();
  const nav = useNavigate();
  const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
  const [expiry, setExpiry] = useState("12/30");
  const [cvc, setCvc] = useState("123");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function pay(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post(`/orders/${orderId}/pay`, { cardNumber, expiry, cvc });
      nav("/orders");
    } catch (err: any) {
      setError(err?.response?.data?.error || "Payment failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md mx-auto bg-white border rounded-lg p-6">
      <h1 className="text-xl font-bold mb-1">Checkout</h1>
      <div className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded p-2 mb-4">
        Sandbox gateway — no real charge. Use a card ending in <b>0000</b> to simulate a decline.
      </div>
      <form onSubmit={pay} className="space-y-3">
        <label className="block text-sm">Card number
          <input className="w-full border rounded px-3 py-2 mt-1" value={cardNumber}
            onChange={(e) => setCardNumber(e.target.value)} />
        </label>
        <div className="flex gap-3">
          <label className="block text-sm flex-1">Expiry
            <input className="w-full border rounded px-3 py-2 mt-1" value={expiry}
              onChange={(e) => setExpiry(e.target.value)} />
          </label>
          <label className="block text-sm w-24">CVC
            <input className="w-full border rounded px-3 py-2 mt-1" value={cvc}
              onChange={(e) => setCvc(e.target.value)} />
          </label>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={busy} className="w-full bg-green-600 text-white py-2.5 rounded-lg disabled:opacity-50">
          {busy ? "Processing…" : "Pay now"}
        </button>
      </form>
    </div>
  );
}
