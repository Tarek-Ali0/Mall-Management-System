"use client";

import React from "react";
import { CreditCard, Plus, Printer, Trash2 } from "lucide-react";

export default function BillingTab({
  dynamicKpis,
  filteredInvoices,
  invoiceFilter,
  setInvoiceFilter,
  perms,
  onOpenAddModal,
  onPayInvoice,
  onSelectInvoice,
  onRequestDelete,
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#0B192C] p-4 rounded-2xl border border-slate-800">
          <p className="text-xs text-slate-400">إجمالي المطالبات والفواتير</p>
          <p className="text-xl font-black text-white mt-1">{dynamicKpis.totalBilled.toLocaleString()} ج.م</p>
        </div>
        <div className="bg-[#0B192C] p-4 rounded-2xl border border-slate-800">
          <p className="text-xs text-slate-400">المحصّل في الخزينة</p>
          <p className="text-xl font-black text-emerald-400 mt-1">{dynamicKpis.totalCollected.toLocaleString()} ج.م</p>
        </div>
        <div className="bg-[#0B192C] p-4 rounded-2xl border border-slate-800">
          <p className="text-xs text-slate-400">مطالبات لم تُحصّل بعد</p>
          <p className="text-xl font-black text-amber-400 mt-1">{dynamicKpis.totalPending.toLocaleString()} ج.م</p>
        </div>
      </div>

      <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[#00D8F6]" /> سجل المطالبات والفواتير المحصّلة
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            {perms.canManageBilling && (
              <button
                type="button"
                onClick={onOpenAddModal}
                className="bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 hover:brightness-110 transition"
              >
                <Plus className="w-3.5 h-3.5" /> مطالبة / فاتورة جديدة
              </button>
            )}
            {[
              { key: "الكل", label: "الكل" },
              { key: "قيد الانتظار", label: "مطالبة" },
              { key: "متأخر", label: "متأخرة" },
              { key: "مدفوع", label: "محصّل" },
            ].map((filter) => (
              <button
                key={filter.key}
                type="button"
                onClick={() => setInvoiceFilter(filter.key)}
                className={`px-2.5 py-1 rounded-lg text-xs transition ${
                  invoiceFilter === filter.key
                    ? "bg-[#00D8F6] text-slate-950 font-bold"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#070F1B] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">رقم المرجع</th>
                <th className="p-3">الوحدة والطرف / الجهة</th>
                <th className="p-3">البيان</th>
                <th className="p-3">المبلغ</th>
                <th className="p-3">الاستحقاق</th>
                <th className="p-3">الحالة</th>
                <th className="p-3 text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-slate-500">لا توجد مطالبات أو فواتير مسجلة.</td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const isPaid = inv.status === "مدفوع";
                  return (
                    <tr key={inv.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-3 font-mono font-semibold text-slate-300">{inv.id}</td>
                      <td className="p-3 font-bold text-slate-100">{inv.tenant} ({inv.unitId})</td>
                      <td className="p-3 text-slate-300">{inv.type}</td>
                      <td className="p-3 font-bold text-white">{inv.amount.toLocaleString()} ج.م</td>
                      <td className="p-3 text-slate-400">{inv.dueDate}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${isPaid ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" : "bg-amber-500/10 text-amber-400 border-amber-500/30"}`}>
                          {isPaid ? "محصّل" : inv.status}
                        </span>
                      </td>
                      <td className="p-3 text-center flex items-center justify-center gap-2">
                        {perms.canManageBilling && !isPaid && (
                          <button
                            type="button"
                            onClick={() => onPayInvoice(inv.id)}
                            className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 px-2 py-1 rounded text-[10px] font-bold transition"
                          >
                            تحصيل الآن
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectInvoice(inv)}
                          className="bg-slate-800 hover:bg-[#00D8F6] hover:text-slate-950 text-slate-200 border border-slate-700 px-2.5 py-1 rounded text-[10px] font-semibold flex items-center gap-1 transition"
                        >
                          <Printer className="w-3 h-3" /> {isPaid ? "الإيصال" : "المطالبة"}
                        </button>
                        {perms.canDelete && (
                          <button
                            type="button"
                            onClick={() => onRequestDelete(inv.id)}
                            className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2 py-1 rounded text-[10px] font-bold inline-flex items-center gap-1 transition"
                          >
                            <Trash2 className="w-3 h-3" /> حذف
                          </button>
                        )}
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
