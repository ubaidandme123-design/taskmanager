
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await api.get("/auth/me");
        setUser(response.data.user);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load profile.");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      navigate("/login");
    }
  };

  if (loading) {
    return <p style={{ padding: "30px" }}>Loading profile...</p>;
  }

  if (!user) {
    return (
      <div style={{ maxWidth: "500px", margin: "50px auto", padding: "20px" }}>
        <p style={{ color: "red" }}>{error || "Profile not available."}</p>
        <button onClick={() => navigate("/login")}>Go to Login</button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "600px", margin: "50px auto", padding: "25px" }}>
      <h1>My Profile</h1>
      <p>Your account information.</p>

      <div style={{
        border: "1px solid #ddd",
        borderRadius: "12px",
        padding: "22px",
        marginTop: "25px"
      }}>
        <h2>{user.firstName} {user.lastName}</h2>

        <p>
          <strong>First Name:</strong> {user.firstName}
        </p>

        <p>
          <strong>Last Name:</strong> {user.lastName}
        </p>

        <p>
          <strong>Email:</strong> {user.email}
        </p>

        <p>
          <strong>Email Verified:</strong>{" "}
          {user.emailVerified ? "Yes" : "No"}
        </p>
      </div>

      <button
        onClick={() => navigate("/dashboard")}
        style={{ padding: "12px 18px", marginTop: "20px", marginRight: "10px" }}
      >
        Back to Dashboard
      </button>

      <button
        onClick={handleLogout}
        style={{ padding: "12px 18px", marginTop: "20px" }}
      >
        Logout
      </button>
    </div>
  );
}
