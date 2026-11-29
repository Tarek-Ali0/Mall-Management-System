"use client";

import React from "react";

export default function PortalAnnouncementsTab({ announcements }) {
  return (
    <div className="space-y-3 text-xs">
      {announcements.length === 0 ? (
        <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-6 text-center text-slate-500">
          لا توجد تنبيهات حالياً.
        </div>
      ) : (
        announcements.map((a) => (
          <div key={a.id} className="bg-[#0B192C] border border-slate-800 rounded-2xl p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-sm">{a.title}</h3>
              <span className="text-[11px] text-slate-400">{a.date}</span>
            </div>
            <p className="text-slate-300 leading-relaxed">{a.content}</p>
          </div>
        ))
      )}
    </div>
  );
}
