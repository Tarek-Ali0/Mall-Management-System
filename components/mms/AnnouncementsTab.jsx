"use client";

import React from "react";
import { BellRing, Plus, Check, Trash2 } from "lucide-react";

export default function AnnouncementsTab({
  announcements,
  perms,
  onOpenAddModal,
  onRequestDelete,
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-[#0B192C] p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BellRing className="w-5 h-5 text-[#00D8F6]" /> سجل التنبيهات والإعلانات
          </h2>
          <p className="text-xs text-slate-400">بث الإشعارات للملاك والمستأجرين</p>
        </div>
        {perms.canManageAnnouncements && (
          <button
            type="button"
            onClick={onOpenAddModal}
            className="bg-[#00D8F6] text-slate-950 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> إعلان جديد
          </button>
        )}
      </div>

      <div className="space-y-4">
        {announcements.length === 0 ? (
          <div className="bg-[#0B192C] p-8 text-center text-slate-500 rounded-2xl border border-slate-800">لا توجد تنبيهات مرسلة حالياً.</div>
        ) : (
          announcements.map((item) => (
            <div key={item.id} className="bg-[#0B192C] p-5 rounded-2xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${item.priority === "هام" ? "bg-rose-500/20 text-rose-400 border-rose-500/30" : "bg-[#00D8F6]/20 text-[#00D8F6] border-[#00D8F6]/30"}`}>{item.priority}</span>
                  <h3 className="font-bold text-slate-100 text-sm">{item.title}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">{item.date}</span>
                  {perms.canDelete && (
                    <button
                      type="button"
                      onClick={() => onRequestDelete(item.id, item.title)}
                      className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1 transition"
                    >
                      <Trash2 className="w-3 h-3" /> حذف
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{item.content}</p>
              <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400">
                <span>المستهدف: <strong className="text-slate-200">{item.target}</strong></span>
                <span className="text-emerald-400 flex items-center gap-1"><Check className="w-3 h-3" /> تم الإرسال</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
