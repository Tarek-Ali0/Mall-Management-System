"use client";

import React, { useState, useEffect } from "react";
import { Wrench, Plus, Trash2, ThumbsUp, FileCheck2 } from "lucide-react";

export default function MaintenanceTab({
  tickets,
  perms,
  onOpenAddModal,
  onMoveTicket,
  onEvaluateTicket,
  onApproveClient,
  onResolveAndInvoice,
  onRequestDelete,
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0B192C] p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Wrench className="w-5 h-5 text-amber-400" /> مركز الصيانة والخدمات الفنية
          </h2>
          <p className="text-xs text-slate-400">
            داخل العقد يُصدر مطالبة على الجهة المسؤولة عن الوديعة • خارج العقد يُصدر مطالبة على العميل بعد الموافقة
          </p>
        </div>
        {perms.canManageTickets && (
          <button
            type="button"
            onClick={onOpenAddModal}
            className="bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 hover:brightness-110 transition"
          >
            <Plus className="w-4 h-4" /> بلاغ صيانة جديد
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <KanbanColumn title="بلاغات جديدة / بانتظار التقييم" count={tickets.filter((t) => t.status === "new").length} color="border-rose-500/50 bg-rose-500/5">
          {tickets.filter((t) => t.status === "new").map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              canManageTickets={perms.canManageTickets}
              canDelete={perms.canDelete}
              onMove={(status) => onMoveTicket(ticket.id, status)}
              onEvaluate={(payload) => onEvaluateTicket(ticket.id, payload)}
              onApproveClient={() => onApproveClient(ticket.id)}
              onResolveAndInvoice={() => onResolveAndInvoice(ticket.id)}
              onDelete={() => onRequestDelete(ticket.id)}
            />
          ))}
        </KanbanColumn>

        <KanbanColumn title="قيد التنفيذ" count={tickets.filter((t) => t.status === "in_progress").length} color="border-amber-500/50 bg-amber-500/5">
          {tickets.filter((t) => t.status === "in_progress").map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              canManageTickets={perms.canManageTickets}
              canDelete={perms.canDelete}
              onMove={(status) => onMoveTicket(ticket.id, status)}
              onEvaluate={(payload) => onEvaluateTicket(ticket.id, payload)}
              onApproveClient={() => onApproveClient(ticket.id)}
              onResolveAndInvoice={() => onResolveAndInvoice(ticket.id)}
              onDelete={() => onRequestDelete(ticket.id)}
            />
          ))}
        </KanbanColumn>

        <KanbanColumn title="تم الحل" count={tickets.filter((t) => t.status === "resolved").length} color="border-emerald-500/50 bg-emerald-500/5">
          {tickets.filter((t) => t.status === "resolved").map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              canManageTickets={perms.canManageTickets}
              canDelete={perms.canDelete}
              onMove={(status) => onMoveTicket(ticket.id, status)}
              onEvaluate={(payload) => onEvaluateTicket(ticket.id, payload)}
              onApproveClient={() => onApproveClient(ticket.id)}
              onResolveAndInvoice={() => onResolveAndInvoice(ticket.id)}
              onDelete={() => onRequestDelete(ticket.id)}
            />
          ))}
        </KanbanColumn>
      </div>
    </div>
  );
}

function KanbanColumn({ title, count, color, children }) {
  return (
    <div className={`border rounded-2xl p-4 flex flex-col min-h-[320px] ${color}`}>
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800">
        <h3 className="font-bold text-slate-200 text-xs">{title}</h3>
        <span className="bg-slate-800 text-slate-300 text-[10px] font-bold px-2 py-0.5 rounded-full">{count}</span>
      </div>
      <div className="space-y-3 flex-1">{children}</div>
    </div>
  );
}

function TicketCard({ ticket, canManageTickets, canDelete, onMove, onEvaluate, onApproveClient, onResolveAndInvoice, onDelete }) {
  const getInitialBilling = () => (ticket.billingType === "خارج العقد" ? "خارج العقد" : "داخل العقد");
  const getInitialFee = () => (ticket.serviceFee ? String(ticket.serviceFee) : "");
  const getInitialTech = () =>
    ticket.assignedTo && !ticket.assignedTo.includes("بانتظار") && ticket.assignedTo !== "فني الصيانة"
      ? ticket.assignedTo
      : "";

  const [evalBillingType, setEvalBillingType] = useState(getInitialBilling);
  const [evalFee, setEvalFee] = useState(getInitialFee);
  const [evalTechnician, setEvalTechnician] = useState(getInitialTech);

  useEffect(() => {
    setEvalBillingType(getInitialBilling());
    setEvalFee(getInitialFee());
    setEvalTechnician(getInitialTech());
  }, [ticket.id, ticket.billingType, ticket.serviceFee, ticket.assignedTo]);

  const isOutside = ticket.billingType === "خارج العقد";
  const isWaitingApproval = isOutside && ticket.approvalStatus !== "موافق عليه";
  const canIssueNow = ticket.status !== "resolved" && ticket.billingType !== "غير محدد" && (!isOutside || ticket.approvalStatus === "موافق عليه");

  return (
    <div className="bg-[#0B192C] border border-slate-800 p-3.5 rounded-xl space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold text-[#00D8F6]">{ticket.id} • {ticket.unitId}</span>
        <div className="flex items-center gap-1.5">
          <span className={`text-[9px] px-2 py-0.5 rounded font-bold ${ticket.priority === "عاجل" ? "bg-rose-500/20 text-rose-400" : "bg-slate-800 text-slate-300"}`}>
            {ticket.priority}
          </span>
          {canDelete && (
            <button type="button" onClick={onDelete} className="text-slate-400 hover:text-rose-400 p-0.5 rounded">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <p className="font-bold text-slate-100">{ticket.title}</p>
      <p className="text-[10px] text-slate-400">الفني: {ticket.assignedTo}</p>
      {ticket.billingType !== "غير محدد" && (
        <p className="text-[10px] text-slate-300">
          {ticket.billingType === "داخل العقد"
            ? `داخل العقد • تكلفة مصنعيات/قطع غيار: ${Number(ticket.serviceFee || 0).toLocaleString()} ج.م (تحصيل من جهة الوديعة)`
            : `خارج العقد • المبلغ على العميل: ${Number(ticket.serviceFee || 0).toLocaleString()} ج.م (${ticket.approvalStatus})`}
        </p>
      )}

      {canManageTickets && ticket.status !== "resolved" && (
        <div className="bg-[#070F1B] border border-slate-800 rounded-lg p-2.5 space-y-2 text-[10px]">
          <div className="grid grid-cols-2 gap-1.5">
            <select value={evalBillingType} onChange={(e) => setEvalBillingType(e.target.value)} className="bg-[#0B192C] border border-slate-700 rounded px-2 py-1 text-slate-200">
              <option value="داخل العقد">داخل العقد (جهة الوديعة)</option>
              <option value="خارج العقد">خارج العقد (على العميل)</option>
            </select>
            <input
              type="text"
              value={evalTechnician}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setEvalTechnician(e.target.value)}
              placeholder="اسم الفني أو المورد"
              className="bg-[#0B192C] border border-slate-700 rounded px-2 py-1 text-slate-200"
            />
          </div>
          <input
            type="number"
            min="0"
            value={evalFee}
            onChange={(e) => setEvalFee(e.target.value)}
            placeholder={evalBillingType === "داخل العقد" ? "تكلفة المصنعيات/القطع (لتحصيلها من جهة الوديعة)" : "مبلغ الصيانة خارج العقد (ج.م)"}
            className={`w-full bg-[#0B192C] border rounded px-2 py-1 text-slate-200 ${evalBillingType === "خارج العقد" ? "border-amber-500/40" : "border-cyan-500/30"}`}
          />
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => onEvaluate({ billingType: evalBillingType, serviceFee: evalFee, assignedTo: evalTechnician })} className="bg-[#00D8F6]/20 text-[#00D8F6] border border-[#00D8F6]/40 px-2.5 py-1 rounded font-bold">
              حفظ التحديد
            </button>
            {isWaitingApproval && (
              <button type="button" onClick={onApproveClient} className="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2.5 py-1 rounded font-bold inline-flex items-center gap-1">
                <ThumbsUp className="w-3 h-3" /> موافقة العميل
              </button>
            )}
          </div>
        </div>
      )}

      {canManageTickets && ticket.status !== "resolved" && (
        <button
          type="button"
          disabled={!canIssueNow}
          onClick={onResolveAndInvoice}
          className={`w-full py-1.5 rounded-lg text-[10px] font-bold inline-flex items-center justify-center gap-1 ${
            canIssueNow ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "bg-slate-800/70 text-slate-500 border border-slate-700 cursor-not-allowed"
          }`}
        >
          <FileCheck2 className="w-3.5 h-3.5" />
          {isOutside ? "حل وإصدار مطالبة للعميل" : "حل وإصدار مطالبة لجهة الوديعة"}
        </button>
      )}

      {canManageTickets && (
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
          <span className="text-slate-400">{ticket.date}</span>
          <div className="flex items-center gap-1">
            {ticket.status !== "new" && <button type="button" onClick={() => onMove("new")} className="text-slate-400 hover:text-white px-1">جديد</button>}
            {ticket.status !== "in_progress" && <button type="button" onClick={() => onMove("in_progress")} className="text-amber-400 hover:underline px-1">تنفيذ</button>}
            {ticket.status !== "resolved" && (
              <button type="button" disabled={!canIssueNow} onClick={() => onMove("resolved")} className={`px-1 ${canIssueNow ? "text-emerald-400 hover:underline" : "text-slate-600 cursor-not-allowed"}`}>
                تم الحل
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
