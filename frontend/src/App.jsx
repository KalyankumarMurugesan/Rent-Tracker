import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { useEffect, useState } from "react";
import Login from "./components/auth/Login";
import Register from "./components/auth/Register";
import ApartmentList from "./components/apartments/ApartmentList";
import RentPage from "./components/rent/RentPage";
import MonthlyData from "./components/rent/MonthlyData";

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsAuthenticated(!!token);
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route
          path="/login"
          element={
            isAuthenticated ? (
              <Navigate to="/" />
            ) : (
              <Login setIsAuthenticated={setIsAuthenticated} />
            )
          }
        />
        <Route
          path="/register"
          element={isAuthenticated ? <Navigate to="/" /> : <Register />}
        />
        <Route
          path="/"
          element={
            isAuthenticated ? <ApartmentList /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/apartments/:id/rent"
          element={isAuthenticated ? <RentPage /> : <Navigate to="/login" />}
        />
        <Route
          path="/monthly-data"
          element={isAuthenticated ? <MonthlyData /> : <Navigate to="/login" />}
        />
      </Routes>
    </Router>
  );
}

export default App;
