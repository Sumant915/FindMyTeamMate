import React from 'react';

const TeamCard = ({ team, isApplied, isMember, onInterest }) => {
  if (!team) return null;

  return (
    <div className="bg-white border border-border hover:border-blue-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 rounded-2xl p-6 flex flex-col h-full">
      
      {/* Title & Chemistry */}
      <div className="flex justify-between items-start mb-4 gap-3">
        <div>
          <h3 className="text-base font-extrabold text-gray-900 tracking-tight leading-tight">{team.teamName || team.name}</h3>
          {team.hackathon && (
            <p className="text-xs text-gray-500 mt-1 font-semibold">{team.hackathon.name}</p>
          )}
        </div>
        {team.chemistryScore && (
          <div className="shrink-0 bg-blue-50/80 text-primary px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 border border-blue-100/60 shadow-sm">
            <span>{team.chemistryScore.score}/100</span>
            <span className="text-[10px]">🧪</span>
          </div>
        )}
      </div>

      {/* Roster & Location */}
      <div className="mb-5 space-y-2 border-y border-border/60 py-3">
        <p className="text-xs text-gray-500 flex items-center justify-between font-medium">
          <span>Members</span>
          <span className="text-gray-900 font-bold">{team.members?.length || 0} / {(team.members?.length || 0) + (team.openSlots?.length || 0)}</span>
        </p>
        <p className="text-xs text-gray-500 flex items-center justify-between font-medium">
          <span>Location</span>
          <span className="text-gray-900 font-bold">{team.isRemote ? 'Remote 🌐' : (team.location || 'Not specified')}</span>
        </p>
      </div>

      {/* Open slots list */}
      <div className="flex-1 flex flex-col">
        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-wider mb-2.5">Open Slots</h4>
        {team.openSlots && team.openSlots.filter(slot => !(slot.filled || slot.isFilled)).length > 0 ? (
          <div className="space-y-2.5 flex-1">
            {team.openSlots.filter(slot => !(slot.filled || slot.isFilled)).map((slot, idx) => (
              <div key={idx} className="bg-gray-50/50 p-3 rounded-xl border border-border/80">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-gray-900">{slot.role}</span>
                  <span className="text-[10px] text-amber-700 font-bold bg-amber-50 border border-amber-100/80 px-2 py-0.5 rounded-md flex items-center gap-0.5">⭐ Min {slot.minScore || 0}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {slot.requiredSkills?.map((skill, sIdx) => (
                    <span key={sIdx} className="text-[9px] bg-blue-50 border border-blue-100/60 px-2 py-0.5 rounded-full text-primary font-bold">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-500 italic mt-1">No open slots available.</p>
        )}
      </div>

      {/* Bottom Action */}
      <div className="mt-6 pt-4 border-t border-border/60">
        {isMember ? (
          <div className="w-full py-2 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-xl text-xs font-bold text-center select-none">
            Member
          </div>
        ) : isApplied ? (
          <div className="w-full py-2 bg-gray-50 text-gray-400 border border-border rounded-xl text-xs font-bold text-center select-none">
            Already Applied
          </div>
        ) : (
          <button
            onClick={() => onInterest(team)}
            className="w-full btn-primary py-2.5 text-xs font-bold rounded-xl shadow-sm"
          >
            Express Interest &rarr;
          </button>
        )}
      </div>
    </div>
  );
};

export default TeamCard;
