"use client";

import React from "react";
import { Building2, Plus, History, Pencil, Trash2 } from "lucide-react";

export default function UnitsTab({
  filteredUnits,
  unitFilterOptions,
  unitFilter,
  setUnitFilter,
  perms,
  onOpenAddModal,
  onOpenEditModal,
  onRequestDelete,
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0B192C] p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#00D8F6]" /> دليل الوحدات والملاك والعقود
          </h2>
          <p className="text-xs text-slate-400">إدارة الوحدات والملاك والمستأجرين ووديعة الصيانة والسجل التاريخي</p>
        </div>
        {perms.canManageUnits && (
          <button
            type="button"
            onClick={onOpenAddModal}
            className="bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 hover:brightness-110 transition"
          >
            <Plus className="w-4 h-4" /> إضافة وحدة جديدة
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {unitFilterOptions.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setUnitFilter(filter)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
              unitFilter === filter
                ? "bg-[#00D8F6] text-slate-950 font-bold border-[#00D8F6]"
                : "bg-[#0B192C] text-slate-300 border-slate-800 hover:border-slate-700"
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      <div className="bg-[#0B192C] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#070F1B] text-slate-400 border-b border-slate-800 font-semibold">
              <tr>
                <th className="p-4">رقم الوحدة</th>
                <th className="p-4">المالك / المستأجر</th>
                <th className="p-4">الصفة</th>
                <th className="p-4">التفاصيل المالية والوديعة</th>
                <th className="p-4">نهاية العقد</th>
                <th className="p-4">الحالة</th>
                <th className="p-4 text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              {filteredUnits.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-slate-500">لا توجد وحدات مضافة بعد.</td>
                </tr>
              ) : (
                filteredUnits.map((unit) => {
                  const isOwner = unit.ownershipType === "مالك";
                  const historyCount = Array.isArray(unit.contractHistory) ? unit.contractHistory.length : 0;
                  return (
                    <tr key={unit.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-4 font-bold text-[#00D8F6]">
                        {unit.id}
                        <span className="block text-[10px] text-slate-400 font-normal">{unit.floor} • {unit.area}</span>
                        {historyCount > 0 && (
                          <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[9px]">
                            <History className="w-2.5 h-2.5 text-[#00D8F6]" /> سجل سابق ({historyCount})
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-slate-100">{unit.tenant}</p>
                        <p className="text-[10px] text-slate-400">{unit.phone}</p>
                        <p className="text-[10px] text-[#00D8F6] font-mono mt-0.5">باسورد الدخول: {unit.portalPassword || "1234"}</p>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${isOwner ? "bg-indigo-500/15 text-indigo-300 border-indigo-500/30" : "bg-cyan-500/15 text-cyan-300 border-cyan-500/30"}`}>
                          {unit.ownershipType}
                        </span>
                      </td>
                      <td className="p-4 text-slate-300 space-y-0.5">
                        {isOwner ? (
                          unit.isSubleased ? (
                            <>
                              <p className="text-emerald-400 font-semibold">مؤجر للغير: {unit.subtenantName || "مستأجر فرعي"}</p>
                              <p className="text-[10px] text-slate-400">إيجار التأجير: {Number(unit.subleaseRent || 0).toLocaleString()} ج.م</p>
                            </>
                          ) : (
                            <span className="text-slate-400">بدون عقد إيجار (ملك خاص)</span>
                          )
                        ) : (
                          <p className="font-bold text-emerald-400">{Number(unit.rent || 0).toLocaleString()} ج.م / شهر</p>
                        )}
                        <p className="text-[10px] text-cyan-300">
                          وديعة الصيانة: {Number(unit.maintenanceDeposit || 0).toLocaleString()} ج.م
                        </p>
                      </td>
                      <td className="p-4 text-slate-300">
                        {isOwner ? (unit.isSubleased ? unit.subleaseExpireDate || "-" : "لا يوجد عقد إيجار") : unit.expireDate || "-"}
                      </td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold border bg-emerald-500/10 text-emerald-400 border-emerald-500/30">
                          {unit.status}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          {perms.canManageUnits && (
                            <button
                              type="button"
                              onClick={() => onOpenEditModal(unit)}
                              className="bg-[#00D8F6]/10 hover:bg-[#00D8F6]/20 text-[#00D8F6] border border-[#00D8F6]/30 px-2.5 py-1 rounded text-[10px] font-bold inline-flex items-center gap-1 transition"
                            >
                              <Pencil className="w-3 h-3" /> تعديل
                            </button>
                          )}
                          {perms.canDelete && (
                            <button
                              type="button"
                              onClick={() => onRequestDelete(unit)}
                              className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2.5 py-1 rounded text-[10px] font-bold inline-flex items-center gap-1 transition"
                            >
                              <Trash2 className="w-3 h-3" /> حذف
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
