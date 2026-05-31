import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axiosInstance from '../utils/axios';
import { 
  HomeIcon, 
  SparklesIcon, 
  UsersIcon, 
  BriefcaseIcon, 
  BellIcon, 
  QueueListIcon,
  ArrowLeftOnRectangleIcon,
  UserCircleIcon
} from '@heroicons/react/24/outline';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isLeader, setIsLeader] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchSidebarMetrics = async () => {
      if (!user?._id) return;
      try {
        // 1. Leader status check
        const teamsRes = await axiosInstance.get('/teams');
        const allTeams = teamsRes.data?.teams || teamsRes.data?.data || [];
        const isLeaderOfAny = allTeams.some(t => {
          const leaderId = t.leader?._id || t.leader;
          return leaderId && String(leaderId).trim().toLowerCase() === String(user._id).trim().toLowerCase();
        });
        setIsLeader(isLeaderOfAny);

        // 2. Unread notification check
        const notifRes = await axiosInstance.get('/notifications');
        const notifs = notifRes.data?.data?.notifications || notifRes.data?.notifications || notifRes.data?.data || [];
        const count = notifs.filter(n => !n.isRead).length;
        setUnreadCount(count);
      } catch (err) {
        console.error("Error fetching sidebar metrics:", err);
      }
    };
    fetchSidebarMetrics();
  }, [user, location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: HomeIcon },
    { name: 'Discover Matches', path: '/discover-matches', icon: SparklesIcon, badge: 'AI' },
    { name: 'Discover Teams', path: '/teams', icon: UsersIcon },
    { name: 'Hackathons', path: '/hackathons', icon: BriefcaseIcon },
    { name: 'Notifications', path: '/notifications', icon: BellIcon, count: unreadCount },
  ];

  if (isLeader) {
    menuItems.push({ name: 'Leader Panel', path: '/leader', icon: QueueListIcon });
  }

  return (
    <aside className="w-64 border-r border-border bg-white flex flex-col justify-between fixed inset-y-0 left-0 z-30 shrink-0 select-none">
      
      <div className="flex flex-col flex-1 min-h-0 pt-5 pb-4">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-6 pb-6 border-b border-border/80">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center font-display font-extrabold text-white shadow-md shadow-primary/20">
            P
          </div>
          <span className="text-lg font-black tracking-tight text-text-primary font-display">
            ProvenStack
          </span>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 mt-6 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`relative group flex items-center gap-3.5 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-50/80 text-primary'
                    : 'text-text-muted hover:bg-gray-50 hover:text-text-primary'
                }`}
              >
                {/* Left Active border pill segment */}
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary rounded-r-md" />
                )}
                
                <item.icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-primary' : 'text-text-muted group-hover:text-text-primary'}`} />
                
                <span className="flex-1 truncate">{item.name}</span>
                
                {/* Special capsule indicator badges */}
                {item.badge && (
                  <span className="bg-blue-50 border border-blue-100 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                    {item.badge}
                  </span>
                )}

                {item.count > 0 && (
                  <span className="bg-danger text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {item.count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User profile details bottom card */}
      <div className="p-4 border-t border-border flex flex-col gap-3">
        <div className="flex items-center gap-3 px-2">
          {user?.avatar ? (
            <img src={user.avatar} alt="Profile" className="w-9 h-9 rounded-full border border-border object-cover" />
          ) : (
            <div className="w-9 h-9 rounded-full bg-blue-50 text-primary border border-blue-100 flex items-center justify-center text-sm font-bold uppercase">
              {user?.name?.slice(0, 2) || 'US'}
            </div>
          )}
          <div className="truncate flex-1">
            <p className="text-xs font-bold text-text-primary truncate">{user?.name || "Builder"}</p>
            <p className="text-[10px] text-text-muted truncate mt-0.5">{user?.email}</p>
          </div>
        </div>

        <button 
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-danger hover:bg-red-50 rounded-lg transition-colors"
        >
          <ArrowLeftOnRectangleIcon className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>

    </aside>
  );
};

export default Sidebar;
