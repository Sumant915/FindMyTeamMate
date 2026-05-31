import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { 
  SparklesIcon, 
  UserGroupIcon, 
  ChatBubbleLeftRightIcon, 
  ClipboardDocumentCheckIcon, 
  VideoCameraIcon,
  AcademicCapIcon,
  ArrowRightIcon,
  CheckIcon
} from "@heroicons/react/24/outline";

const LandingPage = () => {
  const { isLoggedIn, user } = useAuth();

  const features = [
    {
      title: "Algorithmic Teammate Matching",
      description: "Discover verified co-builders based on engineering stack, college standings, and real-world project compatibility index.",
      icon: UserGroupIcon,
      color: "text-blue-600 bg-blue-50"
    },
    {
      title: "Google Meet Style Video Rooms",
      description: "Initiate high-fidelity instant group sessions with low latency audio/video WebRTC peer connections directly in browser.",
      icon: VideoCameraIcon,
      color: "text-indigo-600 bg-indigo-50"
    },
    {
      title: "Jira-Inspired Sprint Boards",
      description: "Track developer contributions, assign roles, schedule milestones, and align sprints seamlessly via a sleek minimal board.",
      icon: ClipboardDocumentCheckIcon,
      color: "text-emerald-600 bg-emerald-50"
    },
    {
      title: "Generative AI Team Chemistry",
      description: "Utilize Gemini-powered diagnostics to audit skill gap ratios, analyze group dynamics, and validate startup pitch ideas.",
      icon: SparklesIcon,
      color: "text-violet-600 bg-violet-50"
    },
    {
      title: "Slack-Like Secure Channels",
      description: "Coordinate with your forming and approved team members in real-time using fully synchronized, low-latency chats.",
      icon: ChatBubbleLeftRightIcon,
      color: "text-pink-600 bg-pink-50"
    },
    {
      title: "Campus Peer Discovery Network",
      description: "Instantly coordinate with hackers from your own university or regional area to brainstorm projects and form local hubs.",
      icon: AcademicCapIcon,
      color: "text-amber-600 bg-amber-50"
    }
  ];

  const steps = [
    {
      number: "01",
      title: "Create Builder Passport",
      description: "Fill in your institution details, link GitHub or LeetCode usernames, and showcase your core programming skills."
    },
    {
      number: "02",
      title: "Discover Compatible Matches",
      description: "Let our smart recommendation algorithm calculate compatibility scores and suggest developers to cover your squad's skill gaps."
    },
    {
      number: "03",
      title: "Coordinate & Launch Sprint",
      description: "Create vacancies, approve candidates, start secure chat lounges, open WebRTC video meetings, and manage tasks smoothly."
    }
  ];

  const testimonials = [
    {
      quote: "ProvenStack changed how we form squads. The AI-driven compatibility index matched me with a stellar designer on campus who saved our project. We ended up winning first place!",
      author: "Aditya Sharma",
      role: "Lead Software Architect",
      institution: "LNCT Group of Colleges"
    },
    {
      quote: "The integration of Google Meet-style peer video, real-time Slack-like lounge chats, and active Jira task boards makes this a state-of-the-art developer collaboration platform.",
      author: "Rohit Deshmukh",
      role: "Full-Stack Engineer",
      institution: "IIT Bombay"
    },
    {
      quote: "No more messy Discord links and spreadsheet team signups. ProvenStack brings verification, capability matching, and sprint coordination into one incredibly clean dashboard.",
      author: "Sneha Patel",
      role: "AI Product Manager",
      institution: "MIT Pune"
    }
  ];

  const stats = [
    { value: "10,000+", label: "Verified Developers" },
    { value: "450+", label: "Hackathon Squads Formed" },
    { value: "98.2%", label: "WebRTC Connection Success" },
    { value: "85+", label: "AI-Validated Project Pitches" }
  ];

  return (
    <div className="min-h-screen bg-main text-text-primary flex flex-col font-sans select-none overflow-x-hidden">
      {/* Dynamic Header */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-border/80 px-6 lg:px-8 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-primary flex items-center justify-center font-bold text-white shadow-md shadow-primary/20">
            P
          </div>
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            ProvenStack
          </span>
        </div>
        <nav className="flex items-center gap-4">
          {isLoggedIn ? (
            <Link to="/dashboard" className="btn-primary text-xs font-semibold px-4 py-2.5 rounded-lg shadow">
              Go to Dashboard &rarr;
            </Link>
          ) : (
            <>
              <Link to="/login" className="text-sm font-semibold text-text-muted hover:text-text-primary transition-colors">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary text-xs font-semibold px-4 py-2.5 rounded-lg shadow">
                Get Started
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* Hero Section */}
      <section className="relative px-6 lg:px-8 py-20 md:py-28 max-w-5xl mx-auto text-center space-y-8 z-10 shrink-0">
        <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-full px-3.5 py-1 text-xs text-blue-700 font-semibold uppercase tracking-wider">
          <SparklesIcon className="w-4 h-4 animate-spin text-blue-600" /> Startup-Quality Hackathon Suite
        </div>
        <h1 className="text-4xl md:text-6xl font-black tracking-tight text-text-primary max-w-4xl mx-auto leading-[1.1]">
          Launch your next project with a <span className="text-gradient">high-performance team</span>
        </h1>
        <p className="text-base md:text-xl text-text-muted max-w-2xl mx-auto leading-relaxed">
          The all-in-one developer workspace. Find campus partners, analyze team skill gaps using Gemini intelligence, coordinate sprints, and join high-fidelity video rooms.
        </p>
        <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-4">
          {isLoggedIn ? (
            <Link to="/dashboard" className="w-full sm:w-auto btn-primary px-8 py-3.5 rounded-xl text-sm font-semibold shadow-lg shadow-primary/20">
              Return to Your Dashboard &rarr;
            </Link>
          ) : (
            <>
              <Link to="/register" className="w-full sm:w-auto btn-primary px-8 py-3.5 rounded-xl text-sm font-semibold shadow-lg shadow-primary/20 flex items-center justify-center gap-2">
                Start Building Free <ArrowRightIcon className="w-4 h-4" />
              </Link>
              <Link to="/login" className="w-full sm:w-auto btn-secondary px-8 py-3.5 rounded-xl text-sm font-semibold">
                Sign In to Platform
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Features Grid */}
      <section className="bg-white border-y border-border py-20 px-6 lg:px-8 relative z-10">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="text-center space-y-4">
            <h2 className="text-3xl font-extrabold tracking-tight text-text-primary">
              Built for funded startups & top builders
            </h2>
            <p className="text-sm md:text-base text-text-muted max-w-xl mx-auto leading-relaxed">
              Every tool your sprint needs is compiled into a single, cohesive, premium environment. No visual clutter. Pure productivity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feat, idx) => (
              <div key={idx} className="glass-card p-6 flex flex-col justify-between h-64 hover:border-primary/50 transition-all duration-300">
                <div className="space-y-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${feat.color} shadow-inner shrink-0`}>
                    <feat.icon className="w-5 h-5 shrink-0" />
                  </div>
                  <h3 className="font-extrabold text-lg text-text-primary leading-tight">{feat.title}</h3>
                  <p className="text-xs text-text-muted leading-relaxed">{feat.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works Vertical Progress Dashboard */}
      <section className="py-20 px-6 lg:px-8 max-w-5xl mx-auto space-y-16 relative z-10">
        <div className="text-center space-y-4">
          <h2 className="text-3xl font-extrabold tracking-tight text-text-primary">
            How ProvenStack Works
          </h2>
          <p className="text-sm text-text-muted max-w-md mx-auto">
            Get from project ideation to professional sprint execution in three simple steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 relative">
          {steps.map((step, idx) => (
            <div key={idx} className="space-y-4 relative bg-white border border-border p-6 rounded-2xl shadow-sm hover:border-primary/30 transition-all">
              <span className="block font-display font-black text-3xl text-primary/20">{step.number}</span>
              <h3 className="font-extrabold text-base text-text-primary leading-tight">{step.title}</h3>
              <p className="text-xs text-text-muted leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-white border-y border-border py-20 px-6 lg:px-8 relative z-10">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="text-center space-y-4">
            <h2 className="text-3xl font-extrabold tracking-tight text-text-primary">
              Loved by hackathon champions
            </h2>
            <p className="text-sm text-text-muted max-w-sm mx-auto">
              See how modern university students form teams and win hackathons globally.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((test, idx) => (
              <div key={idx} className="glass-card p-6 space-y-6 flex flex-col justify-between">
                <p className="text-xs text-text-muted leading-relaxed italic">
                  "{test.quote}"
                </p>
                <div>
                  <h4 className="font-extrabold text-sm text-text-primary">{test.author}</h4>
                  <p className="text-[10px] text-text-muted font-semibold mt-0.5">{test.role} • {test.institution}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="py-20 px-6 lg:px-8 max-w-5xl mx-auto text-center space-y-12 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, idx) => (
            <div key={idx} className="bg-white border border-border p-6 rounded-2xl shadow-sm">
              <span className="block text-3xl md:text-4xl font-black text-primary">{stat.value}</span>
              <span className="block text-xs font-semibold text-text-muted mt-2 uppercase tracking-wider">{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Call To Action Minimalist Box */}
      <section className="px-6 lg:px-8 pb-20 max-w-5xl mx-auto relative z-10">
        <div className="bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-3xl p-8 md:p-12 text-center space-y-6 shadow-xl shadow-indigo-600/10">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
            Ready to form your premium dream squad?
          </h2>
          <p className="text-sm md:text-base text-indigo-100 max-w-lg mx-auto leading-relaxed">
            Create open vacancies, discover top candidates, test chemical group dynamics using Gemini, and collaborate in pristine environment today.
          </p>
          <div className="pt-4 flex justify-center">
            {isLoggedIn ? (
              <Link to="/dashboard" className="px-8 py-3.5 bg-white text-blue-700 hover:bg-blue-50 font-bold text-sm rounded-xl shadow-md transition-all">
                Enter Your Lounge Workspace &rarr;
              </Link>
            ) : (
              <Link to="/register" className="px-8 py-3.5 bg-white text-blue-700 hover:bg-blue-50 font-bold text-sm rounded-xl shadow-md transition-all">
                Sign Up for ProvenStack
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-white py-8 px-6 text-center text-xs text-text-muted relative z-10 shrink-0">
        <p>© 2026 ProvenStack Platform. All rights reserved. Built for champions.</p>
      </footer>
    </div>
  );
};

export default LandingPage;
