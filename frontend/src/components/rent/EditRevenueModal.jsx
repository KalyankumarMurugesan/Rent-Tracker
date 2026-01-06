import { useState } from "react";
import api from "../../api";

const EditRevenueModal = ({ type, currentAmount, month, year, onClose, onSuccess }) => {
  const [amount, setAmount] = useState(currentAmount.toString());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const revenueAmount = parseFloat(amount);
    if (isNaN(revenueAmount) || revenueAmount < 0) {
      setError("Please enter a valid amount (0 or greater)");
      return;
    }

    setLoading(true);

    try {
      if (type === "daily") {
        await api.put("/revenue/daily", {
          revenue_amount: revenueAmount,
        });
      } else {
        await api.put("/revenue/monthly", {
          revenue_amount: revenueAmount,
          month: month,
          year: year,
        });
      }

      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update revenue");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">
              Edit {type === "daily" ? "Daily" : "Monthly"} Revenue
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="revenueAmount"
                className="block text-sm font-medium text-gray-700"
              >
                Revenue Amount (₹)
              </label>
              <input
                type="number"
                id="revenueAmount"
                required
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
                placeholder="Enter amount"
                autoFocus
              />
              <p className="mt-1 text-xs text-gray-500">
                Current: ₹{parseFloat(currentAmount).toFixed(2)}
              </p>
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
                {loading ? "Updating..." : "Update Revenue"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditRevenueModal;

