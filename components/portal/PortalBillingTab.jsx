"use client";

import React from "react";
import { Printer } from "lucide-react";

export function PortalBillingTab({ unitInvoices, onSelectInvoice }) {
  return (
    <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-4 text-xs">
      <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-2.5">مطالبات وفواتير الوحدة</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-right">
          <thead className="bg-[#070F1B] text-slate-400 border-b border-slate-800">
            <tr>
              <th className="p-3">رقم المرجع</th>
              <th className="p-3">النوع</th>
              <th className="p-3">البيان</th>
              <th className="p-3">المبلغ</th>
              <th className="p-3">تاريخ الاستحقاق</th>
              <th className="p-3">الحالة</th>
              <th className="p-3 text-center">المستند</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {unitInvoices.length === 0 ? (
              <tr>
                <td colSpan="7" className="p-6 text-center text-slate-500">لا توجد مطالبات أو فواتير مسجلة لهذه الوحدة حالياً.</td>
              </tr>
            ) : (
              unitInvoices.map((inv) => {
                const isPaid = inv.status === "مدفوع";
                return (
                  <tr key={inv.id}>
                    <td className="p-3 font-mono text-slate-300">{inv.id}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${isPaid ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30" : "bg-amber-500/10 text-amber-300 border-amber-500/30"}`}>
                        {isPaid ? "فاتورة / إيصال" : "مطالبة"}
                      </span>
                    </td>
                    <td className="p-3 text-slate-100">{inv.type}</td>
                    <td className="p-3 font-bold text-white">{Number(inv.amount || 0).toLocaleString()} ج.م</td>
                    <td className="p-3 text-slate-400">{inv.dueDate}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${isPaid ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" : "bg-amber-500/10 text-amber-400 border-amber-500/30"}`}>
                        {isPaid ? "مدفوع" : inv.status}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => onSelectInvoice(inv)}
                        className="bg-slate-800 hover:bg-[#00D8F6] hover:text-slate-950 text-slate-200 px-2.5 py-1 rounded text-[10px] font-semibold inline-flex items-center gap-1"
                      >
                        <Printer className="w-3 h-3" /> {isPaid ? "عرض الفاتورة" : "عرض المطالبة"}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PortalAnnouncementsTab({ announcements }) {
  return (
    <div className="space-y-3 text-xs">
      {announcements.length === 0 ? (
        <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-6 text-center text-slate-500">لا توجد تنبيهات حالياً.</div>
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

export function PortalInvoiceModal({ invoice, mallName, onClose }) {
  if (!invoice) return null;
  const isSelectedPaid = invoice.status === "مدفوع";

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-white text-slate-900 w-full max-w-md rounded-2xl p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h3 className="text-base font-black text-[#0B192C]">
              {isSelectedPaid ? "إيصال فاتورة مسددة" : "بيان مطالبة مالية"}
            </h3>
            <p className="text-slate-500">{mallName}</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-500 hover:text-slate-900">
            ✕
          </button>
        </div>
        <div className="space-y-1.5">
          <p>رقم المرجع: <strong>{invoice.id}</strong></p>
          <p>الوحدة: <strong>{invoice.unitId} — {invoice.tenant}</strong></p>
          <p>البيان: <strong>{invoice.type}</strong></p>
          <p>
            المبلغ:{" "}
            <strong className={isSelectedPaid ? "text-emerald-700" : "text-amber-700"}>
              {Number(invoice.amount || 0).toLocaleString()} ج.م
            </strong>
          </p>
          <p>تاريخ الاستحقاق: <strong>{invoice.dueDate}</strong></p>
          <p>الحالة: <strong>{isSelectedPaid ? "مدفوع" : invoice.status}</strong></p>
          {!isSelectedPaid && (
            <p className="text-[11px] text-slate-600 pt-1">
              ملاحظة: هذه مطالبة قائمة؛ تصبح فاتورة وإيصالاً بعد سدادها وتحصيلها من الإدارة.
            </p>
          )}
        </div>
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={() => window.print()}
            className="bg-[#0B192C] text-white px-4 py-2 rounded-lg font-bold inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5 text-[#00D8F6]" /> طباعة
          </button>
        </div>
      </div>
    </div>
  );
}
