import { useState, useEffect } from "react";
import api from "../../api";

const EditRoom = ({ room, onClose, onSuccess }) => {
  const [roomNo, setRoomNo] = useState("");
  const [occupantName, setOccupantName] = useState("");
  const [monthlyRent, setMonthlyRent] = useState("");
  const [previousMonthDue, setPreviousMonthDue] = useState("");
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [error, setError] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (room) {
      setRoomNo(room.room_no || "");
      setOccupantName(room.occupant_name || "");
      setMonthlyRent(room.monthly_rent || "");
      setPreviousMonthDue(room.previous_month_due || "0");
    }
  }, [room]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Update room details
      await api.put(`/rooms/${room.id}`, {
        room_no: roomNo,
        occupant_name: occupantName,
        monthly_rent: parseFloat(monthlyRent),
      });

      // Update previous_month_due if payment exists and value changed
      if (room.payment_id) {
        const currentPreviousDue = parseFloat(room.previous_month_due || 0);
        const newPreviousDue = parseFloat(previousMonthDue || 0);
        
        if (currentPreviousDue !== newPreviousDue) {
          await api.put(`/payments/${room.payment_id}/previous-due`, {
            previous_month_due: newPreviousDue,
          });
        }
      }

      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update room");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!showDeleteConfirm) {
      setShowDeleteConfirm(true);
      return;
    }

    setError("");
    setDeleteLoading(true);

    try {
      await api.delete(`/rooms/${room.id}`);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to delete room");
      setShowDeleteConfirm(false);
    } finally {
      setDeleteLoading(false);
    }
  };

  if (!room) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">Edit Room</h3>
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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="editRoomNo"
                  className="block text-sm font-medium text-gray-700"
                >
                  Room Number
                </label>
                <input
                  type="text"
                  id="editRoomNo"
                  required
                  value={roomNo}
                  onChange={(e) => setRoomNo(e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
                />
              </div>

              <div>
                <label
                  htmlFor="editOccupantName"
                  className="block text-sm font-medium text-gray-700"
                >
                  Occupant Name
                </label>
                <input
                  type="text"
                  id="editOccupantName"
                  value={occupantName}
                  onChange={(e) => setOccupantName(e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
                />
              </div>

              <div>
                <label
                  htmlFor="editMonthlyRent"
                  className="block text-sm font-medium text-gray-700"
                >
                  Monthly Rent Amount
                </label>
                <input
                  type="number"
                  id="editMonthlyRent"
                  required
                  step="0.01"
                  min="0"
                  value={monthlyRent}
                  onChange={(e) => setMonthlyRent(e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
                />
              </div>
            </div>

            {room.payment_id && (
              <div>
                <label
                  htmlFor="editPreviousMonthDue"
                  className="block text-sm font-medium text-gray-700"
                >
                  Previous Month Due (₹)
                </label>
                <input
                  type="number"
                  id="editPreviousMonthDue"
                  step="0.01"
                  min="0"
                  value={previousMonthDue}
                  onChange={(e) => setPreviousMonthDue(e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
                  placeholder="0.00"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Changing this will automatically recalculate the balance
                </p>
              </div>
            )}

            <div className="flex justify-between items-center pt-4">
              <div>
                {!showDeleteConfirm ? (
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    Delete Room
                  </button>
                ) : (
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-red-600 font-medium">
                      Are you sure? This will delete all payment records.
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(false)}
                      className="px-3 py-1 text-sm bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={deleteLoading}
                      className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
                    >
                      {deleteLoading ? "Deleting..." : "Confirm Delete"}
                    </button>
                  </div>
                )}
              </div>
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || showDeleteConfirm}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  {loading ? "Updating..." : "Update Room"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditRoom;

