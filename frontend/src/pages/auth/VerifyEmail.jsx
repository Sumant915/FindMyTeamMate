import React, { useState, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import axiosInstance from "../../utils/axios";

const VerifyEmail = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { getMe } = useAuth();

  // Retrieve email from registration/login redirect state
  const stateEmail = location.state?.email || "";

  const [email, setEmail] = useState(stateEmail);
  const [otp, setOtp] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  // 60-second countdown timer for resend limits
  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else {
      setCanResend(true);
    }
    return () => clearInterval(timer);
  }, [countdown]);

  // Basic email pattern check
  const isValidEmail = (val) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  };

  const handleVerify = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
      return toast.error("Email address is required");
    }
    if (!isValidEmail(email)) {
      return toast.error("Please enter a valid email address");
    }
    if (!otp.trim()) {
      return toast.error("Verification code is required");
    }
    if (otp.trim().length !== 6 || isNaN(otp)) {
      return toast.error("Please enter a valid 6-digit number code");
    }

    setIsSubmitting(true);
    const verifyToast = toast.loading("Verifying your code...");

    try {
      const response = await axiosInstance.post("/auth/verify-otp", {
        email: email.trim(),
        otp: otp.trim(),
      });

      const token = response.data?.token || response.data?.data?.token;

      if (token) {
        localStorage.setItem("token", token);
        await getMe(); // Sync session directly
        toast.success("Email verified successfully! Welcome to ProvenStack.", { id: verifyToast });
        navigate("/dashboard");
      } else {
        toast.success("Email verified successfully! Please log in.", { id: verifyToast });
        navigate("/login");
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data?.data?.message || "Invalid or expired verification code.";
      toast.error(errMsg, { id: verifyToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      return toast.error("Please provide your email address to resend the code");
    }
    if (!isValidEmail(email)) {
      return toast.error("Please enter a valid email address");
    }

    setIsResending(true);
    const resendToast = toast.loading("Resending code...");

    try {
      await axiosInstance.post("/auth/resend-otp", {
        email: email.trim(),
      });
      toast.success("A new verification code has been sent to your email address.", { id: resendToast });
      setCountdown(60);
      setCanResend(false);
      setOtp(""); // Clear previous input
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data?.data?.message || "Failed to resend verification code.";
      toast.error(errMsg, { id: resendToast });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F8FAFC] relative overflow-hidden font-sans">
      {/* Subtle orbs */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Clean Navbar */}
      <header className="px-8 py-5 flex items-center justify-between z-10 shrink-0 border-b border-[#E5E7EB]/50 bg-white/50 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#4F46E5] flex items-center justify-center text-white font-display font-extrabold text-sm shadow-md shadow-indigo-600/20">
            P
          </div>
          <span className="font-display font-bold text-lg tracking-tight text-[#0F172A]">
            ProvenStack <span className="text-[#4F46E5]">Hub</span>
          </span>
        </div>
      </header>

      {/* Main card viewport */}
      <main className="flex-1 flex justify-center items-center px-4 py-8 z-10 shrink-0">
        <div className="w-full max-w-[420px] bg-white border border-[#E5E7EB] rounded-2xl p-8 sm:p-10 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.05),0_2px_4px_-1px_rgba(0,0,0,0.02)] transition-all duration-300">
          
          {/* Header */}
          <div className="text-center space-y-2 mb-6">
            <h2 className="font-display font-extrabold text-2xl text-[#0F172A] tracking-tight">
              Verify Your Email
            </h2>
            <p className="text-xs text-[#64748B] font-medium leading-relaxed">
              We have sent a verification code to your email address.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleVerify} className="space-y-4">
            
            {/* Email Field (Editable if not in state) */}
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-semibold text-[#374151]">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={!!stateEmail}
                className="w-full px-4 py-2.5 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] placeholder-[#9CA3AF] outline-none transition-all duration-200 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-500/10 font-medium disabled:bg-[#F3F4F6] disabled:text-[#9CA3AF] disabled:cursor-not-allowed"
                placeholder="you@example.com"
              />
            </div>

            {/* 6 digit OTP Input */}
            <div className="space-y-1.5">
              <label htmlFor="otp" className="block text-xs font-semibold text-[#374151]">
                6-Digit Verification Code
              </label>
              <input
                id="otp"
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] placeholder-[#9CA3AF] outline-none transition-all duration-200 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-500/10 font-medium tracking-widest text-center text-lg font-mono"
                placeholder="000000"
              />
            </div>

            {/* Buttons */}
            <div className="space-y-3 pt-2">
              {/* Verify Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white transition-all duration-200 border border-[#4F46E5] shadow-sm active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                ) : (
                  <span>Verify OTP</span>
                )}
              </button>

              {/* Resend Button & Timer */}
              <button
                type="button"
                onClick={handleResend}
                disabled={!canResend || isResending}
                className="w-full py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 bg-white text-[#374151] border border-[#D1D5DB] hover:bg-[#F8FAFC] transition-colors shadow-sm active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isResending ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#374151] border-t-transparent"></div>
                ) : canResend ? (
                  <span>Resend OTP</span>
                ) : (
                  <span>Resend OTP ({countdown}s)</span>
                )}
              </button>
            </div>

          </form>

          {/* Footer Link */}
          <p className="text-center text-xs text-[#64748B] mt-6 pt-4 border-t border-[#E5E7EB]">
            Back to{" "}
            <Link
              to="/login"
              className="font-semibold text-[#4F46E5] hover:underline transition-colors font-sans"
            >
              Sign In
            </Link>
          </p>

        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-[10px] text-[#64748B] z-10 shrink-0 select-none border-t border-[#E5E7EB]/50 bg-white/30 backdrop-blur-sm">
        <p>© 2026 ProvenStack Platform. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default VerifyEmail;
