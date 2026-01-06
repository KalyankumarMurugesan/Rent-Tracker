import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import AddApartment from "./AddApartment";

const ApartmentList = () => {
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      setUser(JSON.parse(userStr));
    }
    fetchApartments();
  }, []);

  const fetchApartments = async () => {
    try {
      const response = await api.get("/apartments");
      setApartments(response.data);
    } catch (error) {
      console.error("Error fetching apartments:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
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
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">Rent Tracker</h1>
            </div>
            <div className="flex items-center space-x-4">
              {user && (
                <span className="text-gray-700">
                  Welcome, {user.name || user.email}
                </span>
              )}
              <button
                onClick={() => navigate("/monthly-data")}
                className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
              >
                Monthly Data
              </button>
              <button
                onClick={handleLogout}
                className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">My Apartments</h2>

        {apartments.length === 0 ? (
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Add House Details
            </h3>
            <AddApartment onSuccess={fetchApartments} />
          </div>
        ) : (
          <>
            <div className="mb-6">
              <AddApartment onSuccess={fetchApartments} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {apartments.map((apartment) => (
                <div
                  key={apartment.id}
                  className="bg-white rounded-lg shadow overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => navigate(`/apartments/${apartment.id}/rent`)}
                >
                  {apartment.image_url && (
                    <img
                      src={`http://localhost:4000${apartment.image_url}`}
                      alt={apartment.name}
                      className="w-full h-48 object-cover"
                    />
                  )}
                  <div className="p-6">
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      {apartment.name}
                    </h3>
                    <p className="text-gray-600 mb-4">{apartment.address}</p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/apartments/${apartment.id}/rent`);
                      }}
                      className="w-full bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      Open
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ApartmentList;

