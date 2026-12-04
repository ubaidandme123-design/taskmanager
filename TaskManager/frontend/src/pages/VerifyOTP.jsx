
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api";

export default function VerifyOTP() {
  const navigate = useNavigate();
  const location = useLocation();

  const email =
    location.state?.email || sessionStorage.getItem("signupEmail") || "";

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");

    if (!email) {
      setError("Signup email not found. Please sign up again.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/auth/verify-otp", {
        email,
        otp
      });

      alert(response.data.message || "Email verified successfully!");

      navigate("/create-password", {
        state: { email }
      });
    } catch (err) {
      setError(err.response?.data?.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");

    try {
      const response = await api.post("/auth/resend-otp", { email });
      alert(response.data.message || "New OTP sent successfully!");
    } catch (err) {
      setError(err.response?.data?.message || "Could not resend OTP.");
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "14px",
    marginTop: "12px",
    marginBottom: "15px",
    border: "1px solid #ddd",
    borderRadius: "9px",
    boxSizing: "border-box",
    fontSize: "20px",
    textAlign: "center",
    letterSpacing: "8px"
  };

  return (
    <div style={{ maxWidth: "420px", margin: "60px auto", padding: "25px" }}>
      <h1>Verify Your Email</h1>
      <p>Enter the 6-digit OTP sent to your email.</p>
      <p><strong>{email || "Email not found"}</strong></p>

      <form onSubmit={handleVerify}>
        <input
          style={inputStyle}
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          placeholder="000000"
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
          {loading ? "Verifying..." : "Verify OTP"}
        </button>
      </form>

      <button
        type="button"
        onClick={handleResend}
        disabled={!email}
        style={{
          marginTop: "18px",
          padding: "10px",
          background: "transparent",
          border: "none",
          color: "#6366f1",
          cursor: "pointer"
        }}
      >
        Resend OTP
      </button>
    </div>
  );
}
