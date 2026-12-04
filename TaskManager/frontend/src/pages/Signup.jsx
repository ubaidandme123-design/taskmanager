
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/signup", {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase()
      });

      sessionStorage.setItem("signupEmail", form.email.trim().toLowerCase());

      alert(response.data.message || "OTP sent successfully!");
      navigate("/verify-otp", {
        state: { email: form.email.trim().toLowerCase() }
      });
    } catch (err) {
      setError(err.response?.data?.message || "Signup failed. Please try again.");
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
    boxSizing: "border-box",
    fontSize: "15px"
  };

  return (
    <div style={{ maxWidth: "420px", margin: "60px auto", padding: "25px" }}>
      <h1>Create Account</h1>
      <p>Sign up to manage your tasks.</p>

      <form onSubmit={handleSubmit}>
        <label>First Name</label>
        <input
          style={inputStyle}
          name="firstName"
          value={form.firstName}
          onChange={handleChange}
          placeholder="Enter first name"
          required
          maxLength={50}
        />

        <label>Last Name</label>
        <input
          style={inputStyle}
          name="lastName"
          value={form.lastName}
          onChange={handleChange}
          placeholder="Enter last name"
          required
          maxLength={50}
        />

        <label>Email Address</label>
        <input
          style={inputStyle}
          type="email"
          name="email"
          value={form.email}
          onChange={handleChange}
          placeholder="Enter your email"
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
          {loading ? "Sending OTP..." : "Create Account"}
        </button>
      </form>

      <p style={{ marginTop: "20px" }}>
        Already have an account?{" "}
        <a href="/login">Login</a>
      </p>
    </div>
  );
}
