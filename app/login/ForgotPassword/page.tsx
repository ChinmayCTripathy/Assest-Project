"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const NAVY = "#071b3a";
const ORANGE = "#f7931e";

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [input, setInput] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showOtpScreen, setShowOtpScreen] = useState(false);
  const [showPasswordPopup, setShowPasswordPopup] = useState(false);

  const [timer, setTimer] = useState(60);
  const [isResendEnabled, setIsResendEnabled] = useState(false);

  const [loading, setLoading] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [showAlert, setShowAlert] = useState(false);

  const [validationMessage, setValidationMessage] = useState("");
  const [isInputValid, setIsInputValid] = useState(false);

  const [mounted, setMounted] = useState(false); // ✅ client-only check
  const DEMO_OTP = "123456";

  // ================= CLIENT MOUNT =================
  useEffect(() => {
    setMounted(true);
  }, []);

  // ================= OTP TIMER =================
  useEffect(() => {
    if (!mounted) return; // only run on client

    let interval: any;

    if (showOtpScreen) {
      setTimer(60);
      setIsResendEnabled(false);

      interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            setIsResendEnabled(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [showOtpScreen, mounted]);

  // ================= VALIDATION =================
  useEffect(() => {
    const trimmed = input.trim();
    if (!trimmed) {
      setValidationMessage("");
      setIsInputValid(false);
      return;
    }

    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setValidationMessage("Valid email ✓");
      setIsInputValid(true);
    } else {
      setValidationMessage("Invalid email format");
      setIsInputValid(false);
    }
  }, [input]);

  // ================= ALERT POPUP =================
  const popup = (msg: string) => {
    setAlertMessage(msg);
    setShowAlert(true);
  };

  // ================= SEND OTP =================
  const handleSubmit = () => {
    if (!isInputValid) {
      popup(validationMessage);
      return;
    }

    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      setShowOtpScreen(true);
      popup("OTP sent to your email (Demo OTP: 123456)");
    }, 800);
  };

  // ================= VERIFY OTP =================
  const handleVerifyOtp = () => {
    if (otp !== DEMO_OTP) {
      popup("Invalid OTP (use 123456)");
      return;
    }

    setShowPasswordPopup(true);
  };

  // ================= RESET PASSWORD =================
  const handleResetPassword = () => {
    if (!newPassword || !confirmPassword) {
      popup("Please fill both fields");
      return;
    }

    if (newPassword !== confirmPassword) {
      popup("Passwords do not match");
      return;
    }

    popup("Password reset successfully");

    setTimeout(() => {
      router.push("/login");
    }, 1400);
  };

  // ================= UI =================
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-6">

      {/* MAIN CARD */}
      <div className="bg-[#0A1A44] p-10 rounded-xl w-full max-w-md shadow-lg">

        <h2 className="text-2xl font-bold text-center text-white mb-3">
          Forgot Password
        </h2>

        <p className="text-center text-white mb-6">
          Enter your registered email address
        </p>

        <input
          className="w-full border p-3 rounded mb-2"
          placeholder="Enter registered email"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />

        {input && (
          <p
            className={`text-sm text-center mb-4 ${isInputValid ? "text-green-600" : "text-red-600"
              }`}
          >
            {validationMessage}
          </p>
        )}

        <button
          disabled={!isInputValid || loading}
          onClick={handleSubmit}
          className="w-full bg-orange-500 text-white py-3 rounded font-bold"
        >
          {loading ? "Please wait..." : "Send OTP"}
        </button>

        <p className="text-center text-white mt-5">
          Remember password?{" "}
          <span
            className="text-orange-500 font-bold cursor-pointer"
            onClick={() => router.push("/login")}
          >
            Login
          </span>
        </p>
      </div>

      {/* ================= OTP MODAL ================= */}
      {mounted && showOtpScreen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white p-6 rounded w-80 text-center">
            <h3 className="font-bold mb-4">Enter OTP</h3>

            <input
              className="border p-2 w-full mb-4"
              placeholder="6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />

            <p className="text-orange-500 mb-3">
              {isResendEnabled
                ? "You can resend OTP"
                : `Time left: 00:${timer < 10 ? `0${timer}` : timer}`}
            </p>

            <button
              onClick={handleVerifyOtp}
              className="w-full bg-orange-500 text-white py-2 rounded"
            >
              Verify OTP
            </button>
          </div>
        </div>
      )}

      {/* ================= PASSWORD RESET MODAL ================= */}
      {mounted && showPasswordPopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white p-6 rounded w-80 text-center">

            <h3 className="font-bold mb-4">Reset Password</h3>

            <input
              type="password"
              placeholder="New password"
              className="border p-2 w-full mb-3"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />

            <input
              type="password"
              placeholder="Confirm password"
              className="border p-2 w-full mb-4"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <button
              onClick={handleResetPassword}
              className="w-full bg-orange-500 text-white py-2 rounded"
            >
              Reset Password
            </button>

          </div>
        </div>
      )}

      {/* ================= ALERT MODAL ================= */}
      {mounted && showAlert && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-[#071b3a] text-white p-6 rounded-lg text-center">
            <p>{alertMessage}</p>
            <button
              onClick={() => setShowAlert(false)}
              className="mt-4 bg-orange-500 px-6 py-2 rounded"
            >
              OK
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
