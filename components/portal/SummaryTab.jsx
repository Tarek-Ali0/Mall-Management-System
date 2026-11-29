"use client";

import React from "react";
import { Building2, History } from "lucide-react";

export default function SummaryTab({ activeUnit }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
      <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-2.5 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-[#00D8F6]" /> بيانات العقد والتشغيل الحالية
        </h2>
        <div className="space-y-2 text-slate-300">
          <p>
            الطرف الرئيسي: <strong className="text-white">{activeUnit.tenant}</strong> ({activeUnit.ownershipType})
          </p>
          <p>
            المساحة والدور: <strong className="text-white">{activeUnit.area || "-"} — {activeUnit.floor}</strong>
          </p>
          <p>
            وديعة الصيانة المسجلة للوحدة:{" "}
            <strong className="text-[#00D8F6]">{Number(activeUnit.maintenanceDeposit || 0).toLocaleString()} ج.م</strong>
          </p>
          {activeUnit.ownershipType === "مستأجر" ? (
            <>
              <p>
                الإيجار الشهري: <strong className="text-emerald-400">{Number(activeUnit.rent || 0).toLocaleString()} ج.م</strong>
              </p>
              <p>
                تاريخ نهاية العقد: <strong className="text-white">{activeUnit.expireDate || "-"}</strong>
              </p>
            </>
          ) : activeUnit.isSubleased ? (
            <>
              <p>
                المستأجر الحالي للوحدة: <strong className="text-emerald-400">{activeUnit.subtenantName || "-"}</strong>
              </p>
              <p>
                قيمة الإيجار / التأجير: <strong className="text-emerald-400">{Number(activeUnit.subleaseRent || 0).toLocaleString()} ج.م</strong>
              </p>
              <p>
                نهاية التأجير: <strong className="text-white">{activeUnit.subleaseExpireDate || "-"}</strong>
              </p>
            </>
          ) : (
            <p className="text-slate-400">الوحدة مدارَة مباشرة بواسطة المالك بدون عقد إيجار حالي.</p>
          )}
        </div>
      </div>

      <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-2.5 flex items-center gap-2">
          <History className="w-4 h-4 text-[#00D8F6]" /> السجل التاريخي للعقود والمشغلين السابقين
        </h2>
        {Array.isArray(activeUnit.contractHistory) && activeUnit.contractHistory.length > 0 ? (
          <div className="space-y-2.5">
            {activeUnit.contractHistory.map((h) => (
              <div key={h.id} className="bg-[#070F1B] border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-100">
                    {h.partyName} ({h.ownershipType})
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {h.reason} • أُرشف في: {h.archivedAt}
                  </p>
                </div>
                <span className="text-emerald-400 font-bold shrink-0">{Number(h.amount || 0).toLocaleString()} ج.م</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-400 text-xs">لا توجد عقود أو مشغلون سابقون مؤرشفون على هذه الوحدة حتى الآن.</p>
        )}
      </div>
    </div>
  );
}
