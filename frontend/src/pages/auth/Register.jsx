import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

const Register = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [location, setLocation] = useState("");
  const [github, setGithub] = useState("");
  const [leetcode, setLeetcode] = useState("");
  const [codeforces, setCodeforces] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  // Basic email pattern check
  const isValidEmail = (val) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validations
    if (!name.trim()) {
      return toast.error("Full Name is required");
    }
    if (!email.trim()) {
      return toast.error("Email is required");
    }
    if (!isValidEmail(email)) {
      return toast.error("Please enter a valid email address");
    }
    if (!password) {
      return toast.error("Password is required");
    }
    if (password.length < 6) {
      return toast.error("Password must be at least 6 characters");
    }
    if (!location.trim()) {
      return toast.error("Location / City is required");
    }

    setIsSubmitting(true);
    const registerToast = toast.loading("Creating your squad profile...");

    try {
      await register(
        name.trim(),
        email.trim(),
        password,
        location.trim(),
        github.trim(),
        leetcode.trim(),
        codeforces.trim()
      );
      toast.success("Account created successfully! Please verify your email.", { id: registerToast });
      navigate("/verify-email", { state: { email: email.trim() } });
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data?.data?.message || "Registration failed. Please check your inputs.";
      toast.error(errMsg, { id: registerToast });
    } finally {
      setIsSubmitting(false);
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
        <div className="w-full max-w-2xl bg-white border border-[#E5E7EB] rounded-2xl p-8 sm:p-10 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.05),0_2px_4px_-1px_rgba(0,0,0,0.02)] transition-all duration-300">
          
          {/* Header */}
          <div className="text-center space-y-2 mb-6">
            <h2 className="font-display font-extrabold text-2xl text-[#0F172A] tracking-tight">
              Create your Account
            </h2>
            <p className="text-xs text-[#64748B] font-medium leading-relaxed">
              Join ProvenStack to form high-chemistry hackathon projects
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Core Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Full Name */}
              <div className="space-y-1.5">
                <label htmlFor="name" className="block text-xs font-semibold text-[#374151]">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF] text-sm select-none">
                    👤
                  </span>
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-12 pr-4 py-2.5 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] placeholder-[#9CA3AF] outline-none transition-all duration-200 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-500/10 font-medium"
                    placeholder="John Doe"
                  />
                </div>
              </div>

              {/* Email Address */}
              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-xs font-semibold text-[#374151]">
                  Email <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF] text-sm select-none">
                    ✉️
                  </span>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-2.5 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] placeholder-[#9CA3AF] outline-none transition-all duration-200 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-500/10 font-medium"
                    placeholder="john@example.com"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-xs font-semibold text-[#374151]">
                  Password <span className="text-red-500">*</span> (min 6)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF] text-sm select-none">
                    🔒
                  </span>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-4 py-2.5 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] placeholder-[#9CA3AF] outline-none transition-all duration-200 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-500/10 font-medium"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              {/* Location */}
              <div className="space-y-1.5">
                <label htmlFor="location" className="block text-xs font-semibold text-[#374151]">
                  Location / City <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF] text-sm select-none">
                    📍
                  </span>
                  <input
                    id="location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full pl-12 pr-4 py-2.5 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111827] placeholder-[#9CA3AF] outline-none transition-all duration-200 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-500/10 font-medium"
                    placeholder="Bangalore, Karnataka"
                  />
                </div>
              </div>
            </div>

            {/* Developer handles */}
            <div className="border-t border-[#E5E7EB] pt-4 space-y-4">
              <h3 className="text-xs font-bold text-[#4F46E5] uppercase tracking-wider">Developer Handles & Platform Sync</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                {/* GitHub */}
                <div className="space-y-1.5">
                  <label htmlFor="github" className="block text-[10px] font-bold uppercase tracking-wider text-[#374151]">
                    GitHub Username
                  </label>
                  <input
                    id="github"
                    type="text"
                    value={github}
                    onChange={(e) => setGithub(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#D1D5DB] bg-white text-xs text-[#111827] placeholder-[#9CA3AF] outline-none transition-all duration-200 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-500/10 font-semibold"
                    placeholder="github-username"
                  />
                </div>

                {/* LeetCode */}
                <div className="space-y-1.5">
                  <label htmlFor="leetcode" className="block text-[10px] font-bold uppercase tracking-wider text-[#374151]">
                    LeetCode Handle
                  </label>
                  <input
                    id="leetcode"
                    type="text"
                    value={leetcode}
                    onChange={(e) => setLeetcode(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#D1D5DB] bg-white text-xs text-[#111827] placeholder-[#9CA3AF] outline-none transition-all duration-200 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-500/10 font-semibold"
                    placeholder="leetcode-handle"
                  />
                </div>

                {/* Codeforces */}
                <div className="space-y-1.5">
                  <label htmlFor="codeforces" className="block text-[10px] font-bold uppercase tracking-wider text-[#374151]">
                    Codeforces Handle
                  </label>
                  <input
                    id="codeforces"
                    type="text"
                    value={codeforces}
                    onChange={(e) => setCodeforces(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#D1D5DB] bg-white text-xs text-[#111827] placeholder-[#9CA3AF] outline-none transition-all duration-200 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-500/10 font-semibold"
                    placeholder="cf-handle"
                  />
                </div>

              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 mt-6 bg-[#4F46E5] hover:bg-[#4338CA] text-white transition-all duration-200 border border-[#4F46E5] shadow-sm active:scale-[0.98] disabled:opacity-50"
            >
              {isSubmitting ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
              ) : (
                <>
                  <span>Create Account</span>
                  <span className="text-xs">➜</span>
                </>
              )}
            </button>
          </form>

          {/* Footer Link */}
          <p className="text-center text-xs text-[#64748B] mt-6 pt-4 border-t border-[#E5E7EB]">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-[#4F46E5] hover:underline transition-colors font-sans"
            >
              Login Here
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

export default Register;
