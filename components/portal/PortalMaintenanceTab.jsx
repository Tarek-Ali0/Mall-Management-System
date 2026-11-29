"use client";

import React from "react";
import { Plus, ThumbsUp } from "lucide-react";

export default function PortalMaintenanceTab({
  ticketForm,
  setTicketForm,
  unitTickets,
  onCreateTicket,
  onApproveQuote,
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
      <form onSubmit={onCreateTicket} className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="border-b border-slate-800 pb-2.5">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#00D8F6]" /> تقديم طلب صيانة جديد
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            يحدد مسؤول الصيانة التبعية التعاقدية والمبلغ بعد مراجعة العقد
          </p>
        </div>

        <div>
          <label className="block text-slate-400 mb-1 font-semibold">وصف العطل</label>
          <input
            required
            type="text"
            value={ticketForm.title}
            onChange={(e) => setTicketForm({ ...ticketForm, title: e.target.value })}
            placeholder="مثال: عطل في التكييف أو تسريب مياه"
            className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">التصنيف</label>
            <select
              value={ticketForm.category}
              onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}
              className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
            >
              <option value="تكييف">تكييف</option>
              <option value="كهرباء">كهرباء</option>
              <option value="سباكة">سباكة</option>
              <option value="سلامة">سلامة</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1 font-semibold">الأولوية</label>
            <select
              value={ticketForm.priority}
              onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value })}
              className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
            >
              <option value="منخفض">منخفض</option>
              <option value="متوسط">متوسط</option>
              <option value="عاجل">عاجل</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="w-full bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold py-2.5 rounded-xl hover:brightness-110 transition"
        >
          إرسال بلاغ الصيانة
        </button>
      </form>

      <div className="lg:col-span-2 bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-white border-b border-slate-800 pb-2.5">بلاغات الصيانة الخاصة بالوحدة</h2>
        {unitTickets.length === 0 ? (
          <p className="text-slate-400">لا توجد بلاغات صيانة مسجلة لهذه الوحدة.</p>
        ) : (
          <div className="space-y-3">
            {unitTickets.map((t) => {
              const needsApproval = t.billingType === "خارج العقد" && t.approvalStatus !== "موافق عليه";
              return (
                <div key={t.id} className="bg-[#070F1B] border border-slate-800 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#00D8F6]">
                      {t.id} • {t.title}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[10px] font-bold">
                      {t.status === "resolved" ? "تم الحل" : t.status === "in_progress" ? "قيد التنفيذ" : "جديد"}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    التصنيف: {t.category} • التبعية: <strong className="text-slate-200">{t.billingType}</strong>
                    {t.billingType === "داخل العقد" && " (يُحصّل من الجهة المسؤولة عن وديعة الصيانة — لا يُحصّل منك)"}
                  </p>
                  {t.billingType === "خارج العقد" && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                      <span className="text-amber-300 font-bold">
                        المبلغ المحدد خارج العقد: {Number(t.serviceFee || 0).toLocaleString()} ج.م ({t.approvalStatus})
                      </span>
                      {needsApproval && (
                        <button
                          type="button"
                          onClick={() => onApproveQuote(t.id)}
                          className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 px-3 py-1 rounded-lg font-bold inline-flex items-center gap-1"
                        >
                          <ThumbsUp className="w-3.5 h-3.5" /> موافقة على المبلغ وإرسال الفني
                        </button>
                      )}
                    </div>
                  )}
                  {t.invoiceId && (
                    <p className="text-[10px] text-cyan-300 font-mono">مرجع المطالبة الصادرة: {t.invoiceId}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
