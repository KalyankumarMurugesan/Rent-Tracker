import { useState } from "react";
import api from "../../api";

const AddRoom = ({ apartmentId, onSuccess }) => {
  const [roomNo, setRoomNo] = useState("");
  const [occupantName, setOccupantName] = useState("");
  const [monthlyRent, setMonthlyRent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await api.post(`/apartments/${apartmentId}/rooms`, {
        room_no: roomNo,
        occupant_name: occupantName,
        monthly_rent: parseFloat(monthlyRent),
      });

      setRoomNo("");
      setOccupantName("");
      setMonthlyRent("");
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to add room");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-6 rounded-lg shadow mb-6"
    >
      <h3 className="text-lg font-medium text-gray-900 mb-4">Add Room</h3>

      {error && (
        <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label
            htmlFor="roomNo"
            className="block text-sm font-medium text-gray-700"
          >
            Room Number
          </label>
          <input
            type="text"
            id="roomNo"
            required
            value={roomNo}
            onChange={(e) => setRoomNo(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
          />
        </div>

        <div>
          <label
            htmlFor="occupantName"
            className="block text-sm font-medium text-gray-700"
          >
            Occupant Name
          </label>
          <input
            type="text"
            id="occupantName"
            value={occupantName}
            onChange={(e) => setOccupantName(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
          />
        </div>

        <div>
          <label
            htmlFor="monthlyRent"
            className="block text-sm font-medium text-gray-700"
          >
            Monthly Rent Amount
          </label>
          <input
            type="number"
            id="monthlyRent"
            required
            step="0.01"
            min="0"
            value={monthlyRent}
            onChange={(e) => setMonthlyRent(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2 border"
          />
        </div>
      </div>

      <div className="mt-4">
        <button
          type="submit"
          disabled={loading}
          className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
        >
          {loading ? "Adding..." : "Add Room"}
        </button>
      </div>
    </form>
  );
};

export default AddRoom;

