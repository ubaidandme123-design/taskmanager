
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api";

export default function CreatePassword() {
  const navigate = useNavigate();
  const location = useLocation();

  const email =
    location.state?.email || sessionStorage.getItem("signupEmail") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email) {
      setError("Signup email not found. Please start signup again.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/auth/create-password", {
        email,
        password
      });

      alert(response.data.message || "Password created successfully!");

      sessionStorage.removeItem("signupEmail");
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.message || "Password creation failed.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "13px",
    marginTop: "8px",
    marginBottom: "16px",
    border: "1px solid #ddd",
    borderRadius: "9px",
    boxSizing: "border-box",
    fontSize: "15px"
  };

  return (
    <div style={{ maxWidth: "420px", margin: "60px auto", padding: "25px" }}>
      <h1>Create Password</h1>
      <p>Set a password for your Task Manager account.</p>
      <p><strong>{email || "Email not found"}</strong></p>

      <form onSubmit={handleSubmit}>
        <label>Password</label>
        <input
          style={inputStyle}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter password"
          minLength={8}
          required
        />

        <label>Confirm Password</label>
        <input
          style={inputStyle}
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Confirm password"
          minLength={8}
          required
        />

        {error && <p style={{ color: "red" }}>{error}</p>}

        <button
          type="submit"
          disabled={loading || !email}
          style={{
            width: "100%",
            padding: "14px",
            background: "#6366f1",
            color: "white",
            border: "none",
            borderRadius: "9px",
            cursor: "pointer"
          }}
        >
          {loading ? "Creating Password..." : "Create Password"}
        </button>
      </form>
    </div>
  );
}
