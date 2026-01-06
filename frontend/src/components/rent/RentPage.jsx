import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../api";
import AddRoom from "./AddRoom";
import PaymentModal from "./PaymentModal";
import EditRoom from "./EditRoom";
import PasswordModal from "./PasswordModal";
import EditRevenueModal from "./EditRevenueModal";

const RentPage = () => {
  const { id: apartmentId } = useParams();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [monthlyRevenue, setMonthlyRevenue] = useState(0);
  const [dailyRevenue, setDailyRevenue] = useState(0);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [revenueVerified, setRevenueVerified] = useState(false);
  const [showEditRevenueModal, setShowEditRevenueModal] = useState(false);
  const [editRevenueType, setEditRevenueType] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      setUser(JSON.parse(userStr));
    }
    fetchRooms();

    // Check if revenue access was previously verified (sessionStorage)
    const verified = sessionStorage.getItem("revenueVerified");
    if (verified === "true") {
      setRevenueVerified(true);
      fetchRevenue();
    } else {
      setShowPasswordModal(true);
    }
  }, [apartmentId]);

  const fetchRooms = async () => {
    try {
      const response = await api.get(`/apartments/${apartmentId}/rooms`);
      setRooms(response.data);
    } catch (error) {
      console.error("Error fetching rooms:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRevenue = useCallback(async () => {
    if (!revenueVerified) return;

    try {
      const [monthlyRes, dailyRes] = await Promise.all([
        api.get(`/revenue/monthly?month=${selectedMonth}&year=${selectedYear}`),
        api.get("/revenue/daily"),
      ]);
      setMonthlyRevenue(monthlyRes.data.monthly_revenue);
      setDailyRevenue(dailyRes.data.daily_revenue);
    } catch (error) {
      console.error("Error fetching revenue:", error);
    }
  }, [selectedMonth, selectedYear, revenueVerified]);

  useEffect(() => {
    fetchRevenue();
  }, [fetchRevenue]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handlePay = (room) => {
    if (!room.payment_id) {
      alert(
        "No payment record found for this room. It will be created automatically on the first day of the month."
      );
      return;
    }
    setSelectedPayment(room);
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = () => {
    setShowPaymentModal(false);
    setSelectedPayment(null);
    fetchRooms();
    fetchRevenue();
  };

  const handleEdit = (room) => {
    setSelectedRoom(room);
    setShowEditModal(true);
  };

  const handleEditSuccess = () => {
    setShowEditModal(false);
    setSelectedRoom(null);
    fetchRooms();
  };

  const handlePasswordVerified = () => {
    setRevenueVerified(true);
    setShowPasswordModal(false);
    sessionStorage.setItem("revenueVerified", "true");
    fetchRevenue();
  };

  const handleRevenueClick = () => {
    if (!revenueVerified) {
      setShowPasswordModal(true);
    }
  };

  const handleEditRevenue = (type) => {
    if (!revenueVerified) {
      setShowPasswordModal(true);
      return;
    }
    setEditRevenueType(type);
    setShowEditRevenueModal(true);
  };

  const handleRevenueUpdateSuccess = () => {
    fetchRevenue();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-8">
              <button
                onClick={() => navigate("/")}
                className="text-gray-700 hover:text-gray-900 font-medium"
              >
                ← Back to Apartments
              </button>
              <div className="flex items-center space-x-6">
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-sm text-gray-500">
                      Monthly Revenue
                    </span>
                    {revenueVerified && (
                      <>
                        <select
                          value={selectedMonth}
                          onChange={(e) =>
                            setSelectedMonth(parseInt(e.target.value))
                          }
                          className="text-xs border border-gray-300 rounded px-2 py-1"
                        >
                          <option value="1">January</option>
                          <option value="2">February</option>
                          <option value="3">March</option>
                          <option value="4">April</option>
                          <option value="5">May</option>
                          <option value="6">June</option>
                          <option value="7">July</option>
                          <option value="8">August</option>
                          <option value="9">September</option>
                          <option value="10">October</option>
                          <option value="11">November</option>
                          <option value="12">December</option>
                        </select>
                        <input
                          type="number"
                          value={selectedYear}
                          onChange={(e) =>
                            setSelectedYear(parseInt(e.target.value))
                          }
                          min="2000"
                          max="2100"
                          className="text-xs border border-gray-300 rounded px-2 py-1 w-20"
                        />
                      </>
                    )}
                  </div>
                  {revenueVerified ? (
                    <div className="flex items-center space-x-2">
                      <p className="text-lg font-semibold text-green-600">
                        ₹{monthlyRevenue.toFixed(2)}
                      </p>
                      <button
                        onClick={() => handleEditRevenue("monthly")}
                        className="text-xs text-indigo-600 hover:text-indigo-800 ml-2"
                        title="Edit monthly revenue"
                      >
                        ✏️
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={handleRevenueClick}
                      className="text-lg font-semibold text-gray-400 hover:text-indigo-600 cursor-pointer"
                    >
                      Click to view
                    </button>
                  )}
                </div>
                <div>
                  <span className="text-sm text-gray-500">Daily Revenue</span>
                  {revenueVerified ? (
                    <div className="flex items-center space-x-2">
                      <p className="text-lg font-semibold text-green-600">
                        ₹{dailyRevenue.toFixed(2)}
                      </p>
                      <button
                        onClick={() => handleEditRevenue("daily")}
                        className="text-xs text-indigo-600 hover:text-indigo-800 ml-2"
                        title="Edit daily revenue"
                      >
                        ✏️
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={handleRevenueClick}
                      className="text-lg font-semibold text-gray-400 hover:text-indigo-600 cursor-pointer"
                    >
                      Click to view
                    </button>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {user && (
                <div className="relative group">
                  <button className="flex items-center space-x-2 text-gray-700 hover:text-gray-900">
                    <span>{user.name || user.email}</span>
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                    <button
                      onClick={() => navigate("/")}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Apartment List
                    </button>
                    <button
                      onClick={() => navigate("/monthly-data")}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Monthly Data
                    </button>
                    <button
                      onClick={handleLogout}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          Rent Dashboard
        </h2>

        <div className="mb-6">
          <AddRoom apartmentId={apartmentId} onSuccess={fetchRooms} />
        </div>

        {/* Rooms Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Room No
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Occupant
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Monthly Rent
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Paid Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Rent Paid Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Payment Method
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Paid To
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Payment Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Balance
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Previous Due
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {rooms.length === 0 ? (
                  <tr>
                    <td
                      colSpan="11"
                      className="px-6 py-4 text-center text-gray-500"
                    >
                      No rooms added yet. Add a room to get started.
                    </td>
                  </tr>
                ) : (
                  rooms.map((room) => (
                    <tr key={room.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {room.room_no}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {room.occupant_name || "-"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        ₹{parseFloat(room.monthly_rent).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            room.paid_status
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {room.paid_status ? "Paid" : "Unpaid"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            parseFloat(room.monthly_rent || 0) <=
                            parseFloat(room.amount_paid || 0)
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {parseFloat(room.monthly_rent || 0) <=
                          parseFloat(room.amount_paid || 0)
                            ? "Paid"
                            : "Unpaid"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {room.payment_method || "-"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {room.paid_to || "-"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {room.paid_date
                          ? new Date(room.paid_date).toLocaleDateString()
                          : "-"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        ₹{parseFloat(room.balance || 0).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        ₹{parseFloat(room.previous_month_due || 0).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-3">
                          <button
                            onClick={() => handleEdit(room)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handlePay(room)}
                            className="text-indigo-600 hover:text-indigo-900"
                          >
                            Pay Now
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showPaymentModal && selectedPayment && (
        <PaymentModal
          payment={selectedPayment}
          onClose={() => {
            setShowPaymentModal(false);
            setSelectedPayment(null);
          }}
          onSuccess={handlePaymentSuccess}
        />
      )}

      {showEditModal && selectedRoom && (
        <EditRoom
          room={selectedRoom}
          onClose={() => {
            setShowEditModal(false);
            setSelectedRoom(null);
          }}
          onSuccess={handleEditSuccess}
        />
      )}

      {showPasswordModal && (
        <PasswordModal
          onSuccess={handlePasswordVerified}
          onClose={() => {
            setShowPasswordModal(false);
          }}
        />
      )}

      {showEditRevenueModal && editRevenueType && (
        <EditRevenueModal
          type={editRevenueType}
          currentAmount={
            editRevenueType === "daily" ? dailyRevenue : monthlyRevenue
          }
          month={selectedMonth}
          year={selectedYear}
          onClose={() => {
            setShowEditRevenueModal(false);
            setEditRevenueType(null);
          }}
          onSuccess={handleRevenueUpdateSuccess}
        />
      )}
    </div>
  );
};

export default RentPage;
