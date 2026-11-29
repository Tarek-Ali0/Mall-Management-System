"use client";

import React from "react";
import { Printer } from "lucide-react";

export default function PortalInvoiceModal({ invoice, mallName, onClose }) {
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
