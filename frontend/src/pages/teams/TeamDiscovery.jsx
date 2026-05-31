import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from '../../utils/axios';
import { useAuth } from '../../context/AuthContext';
import TeamCard from '../../components/TeamCard';
import Modal from '../../components/Modal';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import toast from 'react-hot-toast';

const TeamDiscovery = () => {
  const { user } = useAuth();
  const [teams, setTeams] = useState([]);
  const [hackathons, setHackathons] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedHackathon, setSelectedHackathon] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [locationFilter, setLocationFilter] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [applyRole, setApplyRole] = useState('');
  const [applyMessage, setApplyMessage] = useState('');
  const [submittingInterest, setSubmittingInterest] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [teamsRes, hackathonsRes, requestsRes] = await Promise.all([
          axios.get('/teams'),
          axios.get('/hackathon'),
          axios.get('/join-request/my-requests')
        ]);
        
        setTeams(teamsRes.data?.teams || teamsRes.data?.data || teamsRes.data || []);
        setHackathons(hackathonsRes.data?.hackathons || hackathonsRes.data?.data || hackathonsRes.data || []);
        setMyRequests(requestsRes.data?.data || requestsRes.data || []);
      } catch (error) {
        toast.error('Failed to load teams data');
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleInterestClick = (team) => {
    setSelectedTeam(team);
    setApplyRole(team.openSlots?.[0]?.role || '');
    setApplyMessage('');
    setIsModalOpen(true);
  };

  const submitInterest = async () => {
    if (!applyRole) {
      toast.error('Please select a role');
      return;
    }
    
    try {
      setSubmittingInterest(true);
      await axios.post('/join-request/send', {
        teamId: selectedTeam._id,
        appliedRole: applyRole,
        message: applyMessage
      });
      
      toast.success('Interest sent successfully!');
      setMyRequests(prev => [...prev, { team: selectedTeam._id, status: 'pending' }]);
      setIsModalOpen(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send interest');
    } finally {
      setSubmittingInterest(false);
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedHackathon('');
    setSelectedRole('');
    setLocationFilter('');
  };

  const filteredTeams = teams.filter(team => {
    const matchesSearch = (team.teamName || team.name || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesHackathon = selectedHackathon ? team.hackathon?._id === selectedHackathon : true;
    const matchesLocation = locationFilter ? 
      (team.isRemote ? 'remote' : team.location?.toLowerCase() || '').includes(locationFilter.toLowerCase()) 
      : true;
    
    const matchesRole = selectedRole ? team.openSlots?.some(slot => !(slot.filled || slot.isFilled) && slot.role?.toLowerCase().includes(selectedRole.toLowerCase())) : true;

    return matchesSearch && matchesHackathon && matchesLocation && matchesRole;
  });

  const checkIsApplied = (teamId) => {
    return myRequests.some(req => 
      (typeof req.team === 'object' ? req.team._id === teamId : req.team === teamId) && 
      ['pending', 'accepted'].includes(req.status)
    );
  };

  const checkIsMember = (team) => {
    return team.leader?._id === user?._id || team.members?.some(m => m._id === user?._id);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in font-sans relative">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border/80 pb-6">
        <div>
          <h1 className="font-display font-black text-2xl sm:text-3xl text-gray-900 tracking-tight">
            Find Your Hackathon Team
          </h1>
          <p className="text-sm text-gray-500 mt-1 font-semibold">
            Discover active builder squads seeking specific engineering specialties and roles.
          </p>
        </div>
        <Link 
          to="/teams/create" 
          className="btn-primary text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm flex items-center justify-center gap-1.5 shrink-0"
        >
          <span>➕</span>
          <span>Create Team</span>
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-border p-5 shadow-sm rounded-2xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          
          {/* Search Input */}
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm select-none">
              🔍
            </span>
            <input
              type="text"
              placeholder="Search by team name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-border rounded-xl pl-12 pr-4 py-2.5 text-xs text-gray-900 placeholder-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/10 font-bold transition-all"
            />
          </div>
          
          {/* Hackathon Filter */}
          <div className="relative flex items-center">
            <select
              value={selectedHackathon}
              onChange={(e) => setSelectedHackathon(e.target.value)}
              className="w-full bg-white border border-border rounded-xl pl-4 pr-10 py-2.5 text-xs text-gray-900 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 font-bold transition-all appearance-none cursor-pointer"
            >
              <option value="">All Hackathons</option>
              {hackathons.map(h => (
                <option key={h._id} value={h._id}>{h.name}</option>
              ))}
            </select>
            <svg className="w-4 h-4 text-gray-400 absolute right-3.5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>

          {/* Specialty Role Filter */}
          <div className="relative flex items-center">
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full bg-white border border-border rounded-xl pl-4 pr-10 py-2.5 text-xs text-gray-900 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 font-bold transition-all appearance-none cursor-pointer"
            >
              <option value="">All Specialties</option>
              <option value="frontend">Frontend Experts</option>
              <option value="backend">Backend Architects</option>
              <option value="fullstack">Full Stack Engineers</option>
              <option value="design">UI/UX Designers</option>
              <option value="ai">AI / ML Coders</option>
            </select>
            <svg className="w-4 h-4 text-gray-400 absolute right-3.5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>

          {/* Location Filter */}
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm select-none">
              📍
            </span>
            <input
              type="text"
              placeholder="Location or 'Remote'"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="w-full bg-white border border-border rounded-xl pl-12 pr-4 py-2.5 text-xs text-gray-900 placeholder-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/10 font-bold transition-all"
            />
          </div>

        </div>
      </div>

      {/* Teams Grid */}
      {loading ? (
        <div className="flex justify-center items-center h-64">
          <LoadingSpinner />
        </div>
      ) : filteredTeams.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeams.map((team) => (
            <TeamCard 
              key={team._id} 
              team={team} 
              isApplied={checkIsApplied(team._id)}
              isMember={checkIsMember(team)}
              onInterest={handleInterestClick}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-border p-12 text-center rounded-2xl shadow-sm">
          <EmptyState 
            icon={<span className="text-4xl block mb-2 select-none">👥</span>}
            title="No squads match your filters"
            description="Try broadening your search terms or clearing role filters."
            action={{ label: 'Clear All Filters', onClick: clearFilters }}
          />
        </div>
      )}

      {/* Interest Submission Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Express Collaboration Interest">
        {selectedTeam && (
          <div className="space-y-5 font-sans">
            <div>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Selected Squad</p>
              <p className="font-extrabold text-base text-gray-900 tracking-tight leading-snug">{selectedTeam.teamName || selectedTeam.name}</p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Choose Desired Role</label>
              <div className="relative flex items-center">
                <select
                  value={applyRole}
                  onChange={(e) => setApplyRole(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl pl-4 pr-10 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-primary transition-all font-bold appearance-none cursor-pointer"
                >
                  {selectedTeam.openSlots?.filter(slot => !(slot.filled || slot.isFilled)).map((slot, idx) => (
                    <option key={idx} value={slot.role}>{slot.role}</option>
                  ))}
                </select>
                <svg className="w-4 h-4 text-gray-400 absolute right-3.5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Cover Note / Message (Optional)</label>
              <textarea
                value={applyMessage}
                onChange={(e) => setApplyMessage(e.target.value)}
                maxLength={300}
                rows={4}
                placeholder="Briefly state your competencies and why you are a good fit for this squad..."
                className="w-full bg-white border border-border rounded-xl px-4 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-primary transition-all font-semibold resize-none"
              ></textarea>
              <p className="text-[10px] text-gray-400 text-right mt-1 font-bold">{applyMessage.length}/300 chars</p>
            </div>

            <div className="pt-4 flex justify-end gap-3 border-t border-border">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="btn-outline px-5 py-2.5 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={submitInterest}
                disabled={submittingInterest}
                className="btn-primary px-5 py-2.5 text-xs font-bold shadow-sm"
              >
                {submittingInterest ? 'Submitting...' : 'Submit Interest 🚀'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default TeamDiscovery;
