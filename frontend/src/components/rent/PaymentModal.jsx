import { useState, useEffect } from "react";
import api from "../../api";

const PaymentModal = ({ payment, onClose, onSuccess }) => {
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [paidTo, setPaidTo] = useState("");
  const [paidDate, setPaidDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      const user = JSON.parse(userStr);
      setPaidTo(user.name || user.email);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!amount || parseFloat(amount) <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    if (!paymentMethod || !paidTo || !paidDate) {
      setError("Payment method, Paid To, and Payment Date are required");
      return;
    }

    setLoading(true);

    try {
      await api.post(`/payments/${payment.payment_id}/pay`, {
        amount_paid: parseFloat(amount),
        payment_method: paymentMethod,
        paid_to: paidTo,
        paid_date: paidDate,
      });

      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to record payment");
    } finally {
      setLoading(false);
    }
  };

  if (!payment) return null;

  const currentBalance = parseFloat(payment.balance || 0);
  const monthlyRent = parseFloat(payment.monthly_rent || 0);
  const previousDue = parseFloat(payment.previous_month_due || 0);
  const amountPaid = parseFloat(payment.amount_paid || 0);

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Record Payment
          </h3>

          {error && (
            <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
              {error}
            </div>
          )}

          <div className="mb-4 p-4 bg-gray-50 rounded-md">
            <div className="text-sm space-y-2">
              <p>
                <span className="font-medium">Room:</span> {payment.room_no}
              </p>
              <p>
                <span className="font-medium">Monthly Rent:</span> ₹
                {monthlyRent.toFixed(2)}
              </p>
              <p>
                <span className="font-medium">Previous Due:</span> ₹
                {previousDue.toFixed(2)}
              </p>
              <p>
                <span className="font-medium">Amount Paid:</span> ₹
                {amountPaid.toFixed(2)}
              </p>
              <p>
                <span className="font-medium">Current Balance:</span> ₹
                {currentBalance.toFixed(2)}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="amount"
                className="block text-sm font-medium text-gray-700"
              >
                Amount Paid
              </label>
              <input
                type="number"
                id="amount"
                required
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
                placeholder="Enter amount"
              />
            </div>

            <div>
              <label
                htmlFor="paymentMethod"
                className="block text-sm font-medium text-gray-700"
              >
                Payment Method
              </label>
              <select
                id="paymentMethod"
                required
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank">Bank</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Check">Check</option>
                <option value="Mobile Payment">Mobile Payment</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="paidTo"
                className="block text-sm font-medium text-gray-700"
              >
                Paid To
              </label>
              <input
                type="text"
                id="paidTo"
                required
                value={paidTo}
                onChange={(e) => setPaidTo(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
                placeholder="Collector name"
              />
            </div>

            <div>
              <label
                htmlFor="paidDate"
                className="block text-sm font-medium text-gray-700"
              >
                Payment Date
              </label>
              <input
                type="date"
                id="paidDate"
                required
                value={paidDate}
                onChange={(e) => setPaidDate(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                {loading ? "Recording..." : "Record Payment"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;

