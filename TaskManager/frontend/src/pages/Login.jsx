
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await api.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password
      });

      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "13px",
    marginTop: "7px",
    marginBottom: "16px",
    border: "1px solid #ddd",
    borderRadius: "9px",
    boxSizing: "border-box"
  };

  return (
    <div style={{ maxWidth: "420px", margin: "60px auto", padding: "25px" }}>
      <h1>Welcome Back</h1>
      <p>Login to manage your tasks.</p>

      <form onSubmit={handleSubmit}>
        <label>Email Address</label>
        <input
          style={inputStyle}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          required
        />

        <label>Password</label>
        <input
          style={inputStyle}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          required
        />

        {error && <p style={{ color: "red" }}>{error}</p>}

        <button
          type="submit"
          disabled={loading}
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
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>

      <p style={{ marginTop: "20px" }}>
        Don't have an account? <a href="/signup">Sign up</a>
      </p>
    </div>
  );
}
