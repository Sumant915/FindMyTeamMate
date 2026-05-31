import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from '../../utils/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import toast from 'react-hot-toast';
import { 
  SparklesIcon, 
  CodeBracketIcon, 
  AcademicCapIcon, 
  MapPinIcon, 
  UserGroupIcon, 
  ChartBarIcon, 
  PaperAirplaneIcon,
  ChevronRightIcon,
  UserPlusIcon,
  LinkIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';

const DiscoverMatches = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    recommended: [],
    sameCollege: [],
    sameCommunity: [],
    recentlyActive: []
  });

  // Teams that current user is leader of
  const [myTeams, setMyTeams] = useState([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [inviting, setInviting] = useState(false);

  // Profile Completion Calculations
  const hasSkills = user?.skills && user.skills.length > 0;
  const hasCollege = user?.education?.institutionName && user.education.institutionName.trim() !== "" && user.education.institutionName.trim() !== "ProvenStack University";
  const hasGithub = user?.github && user.github.trim() !== "";
  const hasLeetcode = user?.leetcode && user.leetcode.trim() !== "";
  const hasBio = user?.bio && user.bio.trim() !== "";
  const hasLocation = user?.location && user.location.trim() !== "";

  let completionPercent = 0;
  if (hasSkills) completionPercent += 20;
  if (hasCollege) completionPercent += 20;
  if (hasGithub) completionPercent += 15;
  if (hasLeetcode) completionPercent += 15;
  if (hasBio) completionPercent += 15;
  if (hasLocation) completionPercent += 15;

  useEffect(() => {
    fetchMatches();
    fetchMyTeams();
  }, []);

  const fetchMatches = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/discover-matches');
      setData(res.data?.data || res.data || {});
    } catch (err) {
      toast.error('Failed to load teammate matches');
    } finally {
      setLoading(false);
    }
  };

  const fetchMyTeams = async () => {
    try {
      const res = await axios.get('/teams');
      const allTeams = res.data?.teams || res.data?.data || [];
      const ledTeams = allTeams.filter(t => {
        const leaderId = t.leader?._id || t.leader;
        return leaderId && String(leaderId).trim().toLowerCase() === String(user?._id).trim().toLowerCase();
      });
      setMyTeams(ledTeams);
      if (ledTeams.length > 0) {
        setSelectedTeamId(ledTeams[0]._id);
      }
    } catch (err) {
      console.error('Failed to fetch user teams:', err);
    }
  };

  const handleConnect = async (candidateId, candidateName) => {
    try {
      await axios.post('/connections/send', { receiverId: candidateId });
      toast.success(`Connection request sent to ${candidateName}!`);
      fetchMatches();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to send connection request to ${candidateName}`);
    }
  };

  const handleOpenInvite = (candidate) => {
    if (myTeams.length === 0) {
      toast.error('Only team leaders can send team requests.', {
        duration: 4000,
      });
      return;
    }
    
    setSelectedCandidate(candidate);
    
    if (myTeams.length === 1) {
      sendTeamInvite(myTeams[0]._id, candidate);
    } else {
      setShowInviteModal(true);
    }
  };

  const sendTeamInvite = async (teamId, candidate) => {
    setInviting(true);
    const candidateId = candidate._id;
    try {
      await axios.post('/join-request/send', {
        teamId,
        candidateId,
        appliedRole: candidate.preferredRole || 'Developer',
        message: 'Hello! I found your profile in ProvenStack Discover Matches. Our AI compatibility score is excellent, and I would love to invite you to join my squad!',
        isInvite: true
      });
      toast.success(`Invitation successfully sent to ${candidate.name}!`);
      setShowInviteModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send team invitation');
    } finally {
      setInviting(false);
    }
  };

  const handleModalSubmit = (e) => {
    e.preventDefault();
    if (!selectedTeamId || !selectedCandidate) return;
    sendTeamInvite(selectedTeamId, selectedCandidate);
  };

  if (loading) return <div className="flex justify-center items-center h-screen bg-main"><LoadingSpinner /></div>;

  const sections = [
    {
      id: 'recommended',
      title: 'Recommended Matches',
      subtitle: 'Highly compatible co-builders matched specifically to your skill gap and scores',
      icon: SparklesIcon,
      accentColor: 'text-violet-400',
      list: data.recommended || []
    },
    {
      id: 'sameCollege',
      title: 'Same College Matches',
      subtitle: `Builders from ${user?.education?.institutionName || 'your institution'} ready to pair up`,
      icon: AcademicCapIcon,
      accentColor: 'text-indigo-400',
      list: data.sameCollege || []
    },
    {
      id: 'sameCommunity',
      title: 'Same Community Matches',
      subtitle: `Co-builders in ${user?.location || 'your area'} to brainstorm and build together`,
      icon: UserGroupIcon,
      accentColor: 'text-emerald-400',
      list: data.sameCommunity || []
    },
    {
      id: 'recentlyActive',
      title: 'Recently Active Builders',
      subtitle: 'Builders who have actively updated their sprint tasks, synchronizing repositories',
      icon: ChartBarIcon,
      accentColor: 'text-amber-400',
      list: data.recentlyActive || []
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12 animate-fade-in font-sans relative overflow-hidden select-none">
      
      {/* Flagship Header */}
      <div className="border-b border-border pb-8 relative z-10">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-text-primary flex items-center gap-3">
          Teammate Discover Matches <SparklesIcon className="w-8 h-8 text-primary animate-pulse" />
        </h1>
        <p className="text-text-muted mt-2 text-sm sm:text-base max-w-2xl leading-relaxed">
          Advanced developer recommendation engine syncing skill gaps, education matrices, coding standings, and AI credentials to match your squad.
        </p>
      </div>

      {/* ==================================================
          ONBOARDING & PROFILE COMPLETION HUB
          ================================================== */}
      <div className="glass-card bg-white border border-border rounded-2xl p-6 sm:p-8 relative z-10 space-y-6 shadow-sm">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <h3 className="font-display font-extrabold text-xl text-text-primary flex items-center gap-2">
              <span>🤖</span> AI Matching Compatibility Index
            </h3>
            <p className="text-xs text-text-muted max-w-xl leading-relaxed">
              Your profile is the source of truth for the ProvenStack developer matchmaking algorithm. Complete your passport credentials to receive premium compatible team recommendations.
            </p>
          </div>
          
          <div className="w-full md:w-64 space-y-2 shrink-0">
            <div className="flex justify-between text-xs font-black">
              <span className="text-primary">PROFILE COMPLETION</span>
              <span className="text-text-primary">{completionPercent}%</span>
            </div>
            <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden border border-border">
              <div 
                className="h-full bg-primary rounded-full transition-all duration-500" 
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Dynamic Warning Panels / Nudges */}
        {completionPercent < 100 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-4 border-t border-border text-xs font-semibold">
            {!hasSkills && (
              <div className="p-3.5 bg-input border border-border text-text-muted rounded-xl flex items-start gap-2.5">
                <span className="text-amber-500 text-sm mt-0.5">⚠️</span>
                <div>
                  <p className="text-text-primary font-extrabold">Skills Not Added</p>
                  <p className="text-[10px] text-text-muted mt-0.5 font-medium leading-relaxed">Add skills to receive better teammate compatibility suggestions.</p>
                  <Link to="/profile" className="text-primary hover:text-primary/80 font-bold block mt-1.5 transition-colors">Add Skills &rarr;</Link>
                </div>
              </div>
            )}

            {!hasCollege && (
              <div className="p-3.5 bg-input border border-border text-text-muted rounded-xl flex items-start gap-2.5">
                <span className="text-amber-500 text-sm mt-0.5">⚠️</span>
                <div>
                  <p className="text-text-primary font-extrabold">College Not Added</p>
                  <p className="text-[10px] text-text-muted mt-0.5 font-medium leading-relaxed">Complete your institution details to discover matches on your campus.</p>
                  <Link to="/profile" className="text-primary hover:text-primary/80 font-bold block mt-1.5 transition-colors">Add College &rarr;</Link>
                </div>
              </div>
            )}

            {(!hasGithub || !hasLeetcode) && (
              <div className="p-3.5 bg-input border border-border text-text-muted rounded-xl flex items-start gap-2.5">
                <span className="text-amber-500 text-sm mt-0.5">⚠️</span>
                <div>
                  <p className="text-text-primary font-extrabold">Coding Profiles Missing</p>
                  <p className="text-[10px] text-text-muted mt-0.5 font-medium leading-relaxed">Add GitHub or LeetCode usernames to calculate and unlock your AI Score.</p>
                  <Link to="/profile" className="text-primary hover:text-primary/80 font-bold block mt-1.5 transition-colors">Link Profiles &rarr;</Link>
                </div>
              </div>
            )}

            {!hasBio && (
              <div className="p-3.5 bg-input border border-border text-text-muted rounded-xl flex items-start gap-2.5">
                <span className="text-text-muted text-sm mt-0.5">ℹ️</span>
                <div>
                  <p className="text-text-primary font-extrabold">Biography Empty</p>
                  <p className="text-[10px] text-text-muted mt-0.5 font-medium leading-relaxed">Write a bio to let co-hackers understand your background.</p>
                  <Link to="/profile" className="text-primary hover:text-primary/80 font-bold block mt-1.5 transition-colors">Edit Bio &rarr;</Link>
                </div>
              </div>
            )}

            {!hasLocation && (
              <div className="p-3.5 bg-input border border-border text-text-muted rounded-xl flex items-start gap-2.5">
                <span className="text-text-muted text-sm mt-0.5">ℹ️</span>
                <div>
                  <p className="text-text-primary font-extrabold">Location Not Set</p>
                  <p className="text-[10px] text-text-muted mt-0.5 font-medium leading-relaxed">Set your city/location to discover matches in your geographic area.</p>
                  <Link to="/profile" className="text-primary hover:text-primary/80 font-bold block mt-1.5 transition-colors">Set Location &rarr;</Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Teammate Sections */}
      {sections.map(section => {
        const isCollegeSection = section.id === 'sameCollege';
        const isCommunitySection = section.id === 'sameCommunity';
        const isEmpty = !section.list || section.list.length === 0;

        // Hide section entirely if empty, unless it can render an interactive onboarding card
        if (isEmpty && !((isCollegeSection && !hasCollege) || (isCommunitySection && !hasLocation))) {
          return null;
        }
        
        return (
          <div key={section.id} className="space-y-5 relative z-10 animate-fade-in">
            {/* Section Title */}
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-white border border-border rounded-xl shadow-sm text-primary">
                <section.icon className="w-5 h-5 shrink-0" />
              </div>
              <div>
                <h2 className="text-lg font-black text-text-primary">{section.title}</h2>
                <p className="text-xs text-text-muted font-medium mt-0.5">{section.subtitle}</p>
              </div>
            </div>

            {/* Grid Rendering */}
            {isEmpty ? (
              <div className="glass-card bg-white border border-border border-dashed rounded-2xl p-6 text-center text-sm font-semibold max-w-xl shadow-sm">
                {isCollegeSection ? (
                  <div className="space-y-2 py-4">
                    <p className="text-text-primary font-extrabold flex items-center justify-center gap-1.5 text-sm sm:text-base">
                      <span>🎓</span> Unlock Campus Peer Discovery
                    </p>
                    <p className="text-xs text-text-muted max-w-md mx-auto leading-relaxed">
                      Please enter your college / institution details in your profile to automatically discover classmates and build squads on your campus!
                    </p>
                    <Link to="/profile" className="text-primary hover:text-primary/80 font-black block mt-2.5 transition-colors text-xs">Add College Credentials &rarr;</Link>
                  </div>
                ) : (
                  <div className="space-y-2 py-4">
                    <p className="text-text-primary font-extrabold flex items-center justify-center gap-1.5 text-sm sm:text-base">
                      <span>📍</span> Unlock Geographic Matchmaking
                    </p>
                    <p className="text-xs text-text-muted max-w-md mx-auto leading-relaxed">
                      Please set your location / city in your profile to brainstorm and build together with hackers in your region!
                    </p>
                    <Link to="/profile" className="text-primary hover:text-primary/80 font-black block mt-2.5 transition-colors text-xs">Set Geographic Location &rarr;</Link>
                  </div>
                )}
              </div>
            ) : (
              /* Teammate Cards Grid */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {section.list.map(match => {
                  const fitRating = match.matchScore;
                  const fitColor = fitRating >= 85 ? 'text-indigo-700 border-indigo-200 bg-indigo-50' : fitRating >= 70 ? 'text-slate-700 border-slate-200 bg-slate-50' : 'text-amber-700 border-amber-200 bg-amber-50';
                  const isProfileIncomplete = !match.skills || match.skills.length === 0 || !match.education?.institutionName || match.education.institutionName.trim() === "";

                  return (
                    <div key={match._id} className="glass-card bg-white border border-border rounded-xl p-5 shadow-sm flex flex-col justify-between hover:border-primary/50 transition-all duration-300 relative group overflow-hidden">
                      
                      <div>
                        {/* Avatar, Name, College */}
                        <div className="flex items-start gap-4 mb-4">
                          {match.avatar ? (
                            <img src={match.avatar} alt={match.name} className="w-14 h-14 rounded-full border border-border object-cover shrink-0 shadow-sm" />
                          ) : (
                            <div className="w-14 h-14 rounded-full bg-indigo-50 text-primary flex items-center justify-center font-display font-extrabold text-xl shrink-0 shadow-sm border border-indigo-100">
                              {match.name?.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="truncate flex-1">
                            <h4 className="font-extrabold text-text-primary text-base truncate group-hover:text-primary transition-colors">{match.name}</h4>
                            <p className="text-xs text-primary font-bold truncate capitalize mt-0.5">{match.preferredRole}</p>
                            
                            {/* Verified Social Profile Badges */}
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {match.githubVerified && (
                                <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm" title={`GitHub: @${match.githubUsername}`}>
                                  GitHub ✅
                                </span>
                              )}
                              {match.leetcodeVerified && (
                                <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm" title={`LeetCode: @${match.leetcodeUsername}`}>
                                  LeetCode ✅
                                </span>
                              )}
                              {match.linkedinVerified && (
                                <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm" title={`LinkedIn: ${match.linkedinUrl}`}>
                                  LinkedIn ✅
                                </span>
                              )}
                            </div>

                            {isProfileIncomplete && (
                              <span className="bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider block mt-1.5 w-fit">
                                ⚠️ Profile Incomplete
                              </span>
                            )}

                            <p className="text-[10px] text-text-muted truncate mt-1.5 flex items-center gap-1 font-medium">
                              <AcademicCapIcon className="w-3.5 h-3.5 text-primary shrink-0" />
                              {match.education?.institutionName && match.education.institutionName.trim() !== "" ? (
                                <span className="truncate">{match.education.institutionName}</span>
                              ) : (
                                <span className="text-amber-600 font-bold italic">College Not Added</span>
                              )}
                            </p>
                          </div>
                        </div>

                        {/* Scores & Sync stats */}
                        <div className="grid grid-cols-3 gap-2 bg-input border border-border px-3 py-2 rounded-xl mb-4 text-[10px] font-semibold text-text-muted">
                          <div className="text-center border-r border-border py-0.5 flex flex-col items-center justify-center">
                            <span className="text-sm font-extrabold text-text-primary">{match.scores?.total}</span>
                            <span className="text-[9px] text-text-muted mt-1 uppercase block tracking-wider font-semibold">Total Score</span>
                          </div>
                          <div className="text-center border-r border-border py-0.5 flex flex-col items-center justify-center">
                            {match.scores?.ai > 0 ? (
                              <span className="bg-indigo-50 border border-indigo-100/80 text-indigo-700 text-[11px] px-1.5 py-0.5 rounded-full font-bold inline-flex items-center gap-0.5">
                                🤖 {match.scores.ai}
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400 font-bold italic">N/A</span>
                            )}
                            <span className="text-[9px] text-text-muted mt-1 uppercase block tracking-wider font-semibold">AI Score</span>
                          </div>
                          <div className="text-center py-0.5 truncate flex flex-col items-center justify-center">
                            <span className="text-sm font-extrabold text-text-primary truncate">{match.tier}</span>
                            <span className="text-[9px] text-text-muted mt-1 uppercase block tracking-wider font-semibold">Standing</span>
                          </div>
                        </div>

                        {/* AI Recommendations "Why this match?" */}
                        <div className="bg-indigo-50/30 border border-indigo-100/40 rounded-xl p-3.5 mb-4 space-y-1.5 shadow-inner">
                          <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-primary mb-1">
                            <SparklesIcon className="w-3.5 h-3.5" /> Why this match?
                          </div>
                          {match.whyReasoning?.map((reason, rIdx) => (
                            <div key={rIdx} className="flex items-start gap-1.5 text-xs text-text-muted font-medium leading-relaxed">
                              <span className="text-primary text-[10px] mt-0.5 shrink-0">●</span>
                              <span>{reason}</span>
                            </div>
                          ))}
                        </div>

                        {/* Core Skills Tags */}
                        <div className="flex flex-wrap gap-1 mb-5">
                          {match.skills && match.skills.length > 0 ? (
                            <>
                              {match.skills.slice(0, 3).map((skill, sIdx) => (
                                <span key={sIdx} className="bg-indigo-50/40 text-indigo-700/90 border border-indigo-100/50 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider">
                                  {skill}
                                </span>
                              ))}
                              {match.skills.length > 3 && (
                                <span className="bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded-md text-[10px] font-bold text-primary uppercase tracking-wider">
                                  +{match.skills.length - 3} more
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="text-[10px] text-amber-600 border border-amber-200 bg-amber-50 px-2.5 py-0.5 rounded-md font-bold italic uppercase tracking-wider">
                              Skills Not Added
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions Panel */}
                      <div>
                        {/* Match compatibility Percentage Floating Badge */}
                        <div className={`absolute top-4 right-4 border px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wide flex items-center gap-1 shadow-sm ${fitColor}`}>
                          <span>🔥</span> {fitRating}% Match
                        </div>

                        <div className="flex gap-2 border-t border-border pt-4 mt-auto">
                          <Link 
                            to={`/profile/${match._id}`}
                            className="flex-grow text-center py-2 btn-secondary text-xs font-bold transition-all shadow-sm"
                          >
                            View Profile
                          </Link>
                          <button 
                            onClick={() => handleConnect(match._id, match.name)}
                            disabled={match.connectionStatus === 'pending' || match.connectionStatus === 'accepted'}
                            className={`flex-grow py-2 rounded-lg text-xs font-bold transition-all shadow-sm border ${
                              match.connectionStatus === 'accepted' 
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 cursor-default font-semibold'
                                : match.connectionStatus === 'pending'
                                ? 'bg-blue-50 text-primary border-blue-200 cursor-default font-semibold animate-pulse'
                                : 'btn-secondary text-primary'
                            }`}
                          >
                            {match.connectionStatus === 'accepted' ? 'Connected' : match.connectionStatus === 'pending' ? 'Pending' : 'Connect'}
                          </button>
                          <button 
                            onClick={() => handleOpenInvite(match)}
                            className="px-3.5 py-2 btn-primary rounded-lg text-xs font-bold transition-all shadow-sm flex items-center justify-center shrink-0"
                            title="Send Team Request"
                          >
                            <PaperAirplaneIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {/* ==================================================
          PREMIUM MULTI-TEAM INVITATION SELECTION OVERLAY MODAL
          ================================================== */}
      {showInviteModal && selectedCandidate && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="glass-card bg-white border border-border max-w-md w-full rounded-2xl p-6 shadow-xl space-y-6 relative overflow-hidden">
            
            <div>
              <h3 className="font-display font-extrabold text-xl text-text-primary flex items-center gap-2">
                <span>✉</span> Teammate Invitation Request
              </h3>
              <p className="text-xs text-text-muted mt-1 leading-relaxed">
                Invite <strong className="text-text-primary">{selectedCandidate.name}</strong> to join one of your active hackathon squads. This will send an official request to their inbox.
              </p>
            </div>

            <form onSubmit={handleModalSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-text-muted uppercase tracking-wider">Select Squad / Team</label>
                <select
                  value={selectedTeamId}
                  onChange={(e) => setSelectedTeamId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-input focus:outline-none focus:border-primary text-xs font-semibold text-text-primary"
                >
                  {myTeams.map(t => (
                    <option key={t._id} value={t._id}>{t.teamName || t.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-text-muted uppercase tracking-wider block">Target Role</label>
                <input 
                  type="text"
                  value={selectedCandidate.preferredRole}
                  disabled
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-gray-50 text-text-muted text-xs font-semibold"
                />
              </div>

              <div className="flex gap-2.5 border-t border-border pt-4 mt-6">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="flex-1 py-2.5 btn-secondary rounded-xl text-xs font-bold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviting}
                  className="flex-1 py-2.5 btn-primary rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5"
                >
                  {inviting ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                  ) : (
                    <>Send Request</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default DiscoverMatches;
