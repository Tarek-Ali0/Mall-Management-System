"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Wallet,
  ArrowUpLeft,
  ArrowDownRight,
  Plus,
  Receipt,
  PiggyBank,
  Trash2,
  Filter,
  CreditCard,
  Printer,
  FileText,
  Pencil,
  Lock,
} from "lucide-react";
import {
  getAvailableTicketsForExpense,
  getTicketSettlementState,
  getVendorBalanceSummary,
} from "../../lib/expenseSettlement";

const EXPENSE_CATEGORIES = [
  "صيانة وقطع غيار",
  "صيانة عامة للمول",
  "رواتب وأجور",
  "نظافة وأمن",
  "كهرباء ومرافق",
  "عام",
];

const EMPTY_EXPENSE_FORM = {
  title: "",
  category: "صيانة وقطع غيار",
  amount: "",
  recipient: "",
  notes: "",
  unitId: "",
  ticketId: "",
  maintenanceScope: "unit",
  referenceDoc: "",
};

function getInvoiceAmounts(inv) {
  const total = Math.max(0, Number(inv?.amount) || 0);
  const rawPaid =
    inv?.paidAmount !== undefined && inv?.paidAmount !== null
      ? Number(inv.paidAmount) || 0
      : inv?.status === "مدفوع"
        ? total
        : 0;
  const paid = Math.min(total, Math.max(0, rawPaid));
  const remaining = Math.max(0, total - paid);
  const statusLabel =
    total > 0 && remaining === 0
      ? "محصّل"
      : paid > 0
        ? "سداد جزئي"
        : inv?.status || "قيد الانتظار";

  return {
    total,
    paid,
    remaining,
    isFullyPaid: total > 0 && remaining === 0,
    isPartiallyPaid: paid > 0 && remaining > 0,
    statusLabel,
  };
}

export default function AccountsTab({
  invoices,
  tickets,
  units,
  expenses,
  dynamicKpis,
  filteredInvoices,
  invoiceFilter,
  setInvoiceFilter,
  perms,
  onAddExpense,
  onUpdateExpense,
  onRequestDeleteExpense,
  onOpenAddInvoiceModal,
  onPayInvoice,
  onSelectInvoice,
  onRequestDeleteInvoice,
}) {
  const [subSection, setSubSection] = useState("all"); // all | treasury | billing
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [expenseFilter, setExpenseFilter] = useState("الكل");
  const [selectedExpenseDoc, setSelectedExpenseDoc] = useState(null);
  const [formState, setFormState] = useState(EMPTY_EXPENSE_FORM);

  const [paymentModalInvoice, setPaymentModalInvoice] = useState(null);
  const [paymentAmountInput, setPaymentAmountInput] = useState("");
  const [paymentError, setPaymentError] = useState("");

  const isEditing = Boolean(editingExpenseId);

  const selectedTicket = useMemo(
    () => (tickets || []).find((t) => t.id === formState.ticketId) || null,
    [tickets, formState.ticketId]
  );

  const isLinkedToOpenTicket = useMemo(() => {
    if (!selectedTicket) return false;
    return selectedTicket.status !== "resolved";
  }, [selectedTicket]);

  const isReferenceDocLocked = Boolean(formState.ticketId && isLinkedToOpenTicket);

  const availableTickets = useMemo(
    () =>
      getAvailableTicketsForExpense(
        tickets,
        invoices,
        expenses,
        isEditing ? formState.ticketId : ""
      ),
    [tickets, invoices, expenses, isEditing, formState.ticketId]
  );

  useEffect(() => {
    if (!showExpenseModal) return;
    if (selectedTicket && isLinkedToOpenTicket) {
      const lockedDoc = `INV-${selectedTicket.id}`;
      setFormState((prev) =>
        prev.referenceDoc === lockedDoc ? prev : { ...prev, referenceDoc: lockedDoc }
      );
    }
  }, [showExpenseModal, selectedTicket, isLinkedToOpenTicket]);

  const totals = useMemo(() => {
    const totalIncome = (invoices || []).reduce(
      (sum, inv) => sum + getInvoiceAmounts(inv).paid,
      0
    );

    const totalExpenses = (expenses || []).reduce(
      (sum, exp) => sum + (Number(exp.amount) || 0),
      0
    );

    const netCash = totalIncome - totalExpenses;

    const depositPending = (tickets || [])
      .filter((t) => t.billingType === "داخل العقد" && t.status === "resolved")
      .reduce((sum, t) => sum + (Number(t.serviceFee) || 0), 0);

    const remainingVendorOwed = (tickets || []).reduce((sum, t) => {
      const st = getTicketSettlementState(t, invoices, expenses);
      return sum + st.remainingPayoutToVendor;
    }, 0);

    return {
      totalIncome,
      totalExpenses,
      netCash,
      depositPending,
      remainingVendorOwed,
    };
  }, [invoices, expenses, tickets]);

  const filteredExpenses = useMemo(() => {
    if (expenseFilter === "الكل") return expenses;
    return expenses.filter((e) => e.category === expenseFilter);
  }, [expenses, expenseFilter]);

  const openPaymentModal = (inv) => {
    const info = getInvoiceAmounts(inv);
    setPaymentModalInvoice(inv);
    setPaymentAmountInput(String(info.remaining));
    setPaymentError("");
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!paymentModalInvoice) return;
    const info = getInvoiceAmounts(paymentModalInvoice);
    const amountVal = Number(paymentAmountInput);
    if (!Number.isFinite(amountVal) || amountVal <= 0 || amountVal > info.remaining) {
      setPaymentError(
        `أدخل مبلغاً أكبر من 0 ولا يتجاوز المديونية المتبقية (${info.remaining.toLocaleString()} ج.م).`
      );
      return;
    }

    await onPayInvoice(paymentModalInvoice.id, amountVal);
    setPaymentModalInvoice(null);
    setPaymentAmountInput("");
    setPaymentError("");
  };

  const openCreateExpenseModal = () => {
    setEditingExpenseId(null);
    setFormState(EMPTY_EXPENSE_FORM);
    setShowExpenseModal(true);
  };

  const openEditExpenseModal = (exp) => {
    setEditingExpenseId(exp.id);
    setFormState({
      title: exp.title || "",
      category: exp.category || "صيانة وقطع غيار",
      amount: exp.amount !== undefined ? String(exp.amount) : "",
      recipient: exp.recipient || "",
      notes: exp.notes || "",
      unitId: exp.unitId || "",
      ticketId: exp.ticketId || "",
      maintenanceScope:
        exp.maintenanceScope ||
        (exp.category === "صيانة عامة للمول"
          ? "mall_general"
          : exp.category === "صيانة وقطع غيار" || exp.ticketId
            ? "unit"
            : ""),
      referenceDoc: exp.referenceDoc || "",
    });
    setShowExpenseModal(true);
  };

  const closeExpenseModal = () => {
    setShowExpenseModal(false);
    setEditingExpenseId(null);
    setFormState(EMPTY_EXPENSE_FORM);
  };

  const handleTicketChange = (ticketId) => {
    const matched = (tickets || []).find((t) => t.id === ticketId);
    if (!matched) {
      setFormState((prev) => ({
        ...prev,
        ticketId: "",
        maintenanceScope: prev.category === "صيانة عامة للمول" ? "mall_general" : "unit",
      }));
      return;
    }

    const settlement = getTicketSettlementState(matched, invoices, expenses);
    const isOpen = matched.status !== "resolved";
    const suggestedAmount =
      settlement.remainingPayoutToVendor > 0
        ? String(settlement.remainingPayoutToVendor)
        : matched.serviceFee
          ? String(matched.serviceFee)
          : "";

    setFormState((prev) => ({
      ...prev,
      ticketId: matched.id,
      unitId: matched.unitId || prev.unitId,
      category: "صيانة وقطع غيار",
      maintenanceScope: "unit",
      amount: prev.amount || suggestedAmount,
      referenceDoc: isOpen
        ? `INV-${matched.id}`
        : prev.referenceDoc || `INV-${matched.id}`,
      title: prev.title || `مصروف صيانة تيكت ${matched.id} - ${matched.title}`,
    }));
  };

  const handleCategoryChange = (nextCategory) => {
    setFormState((prev) => {
      const keepLockedDoc =
        nextCategory === "صيانة وقطع غيار" && prev.ticketId && isLinkedToOpenTicket;
      return {
        ...prev,
        category: nextCategory,
        maintenanceScope:
          nextCategory === "صيانة عامة للمول"
            ? "mall_general"
            : nextCategory === "صيانة وقطع غيار" || prev.ticketId
              ? "unit"
              : "",
        unitId: nextCategory === "صيانة عامة للمول" ? "" : prev.unitId,
        ticketId: nextCategory === "صيانة عامة للمول" ? "" : prev.ticketId,
        referenceDoc:
          nextCategory === "صيانة عامة للمول"
            ? ""
            : keepLockedDoc
              ? `INV-${prev.ticketId}`
              : prev.referenceDoc,
      };
    });
  };

  const handleExpenseSubmit = async (e) => {
    e.preventDefault();
    if (!formState.title.trim() || !Number(formState.amount)) return;

    const cleanTicketId = formState.ticketId.trim();
    const matchedTicket = (tickets || []).find((t) => t.id === cleanTicketId);
    const ticketIsOpen = Boolean(matchedTicket && matchedTicket.status !== "resolved");

    const cleanUnitId =
      formState.category === "صيانة عامة للمول" ? "" : formState.unitId.trim();

    const cleanRefDoc = ticketIsOpen
      ? `INV-${cleanTicketId}`
      : formState.referenceDoc.trim() ||
        (cleanTicketId
          ? `INV-${cleanTicketId}`
          : `DOC-${Date.now().toString().slice(-5)}`);

    const payload = {
      title: formState.title.trim(),
      category: formState.category,
      amount: Number(formState.amount),
      recipient: formState.recipient.trim(),
      notes: formState.notes.trim(),
      ticketId: cleanTicketId,
      unitId: cleanUnitId,
      maintenanceScope:
        formState.category === "صيانة عامة للمول"
          ? "mall_general"
          : formState.category === "صيانة وقطع غيار" || cleanTicketId
            ? "unit"
            : "",
      referenceDoc: cleanRefDoc,
    };

    if (isEditing && onUpdateExpense) {
      const updated = await onUpdateExpense(editingExpenseId, payload);
      if (updated === false) return;
    } else {
      const saved = await onAddExpense({
        ...payload,
        date: new Date().toISOString().split("T")[0],
      });
      if (saved === false) return;
    }

    closeExpenseModal();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0B192C] p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#00D8F6]" /> الحسابات والخزينة
          </h2>
          <p className="text-xs text-slate-400">
            إدارة الخزينة والمصروفات وسجل التحصيل والمديونيات الجزئية في مكان واحد
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { id: "all", label: "عرض شامل" },
            { id: "treasury", label: "الخزينة والمصروفات" },
            { id: "billing", label: "التحصيل والمطالبات" },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setSubSection(btn.id)}
              className={`px-3 py-1.5 rounded-xl font-bold border transition ${
                subSection === btn.id
                  ? "bg-[#00D8F6] text-slate-950 border-[#00D8F6]"
                  : "bg-[#070F1B] text-slate-300 border-slate-800 hover:border-slate-700"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0B192C] p-4 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">إجمالي متحصلات الخزينة</span>
            <div className="p-2 bg-emerald-500/10 rounded-xl">
              <ArrowDownRight className="w-5 h-5 text-emerald-400" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-400">
            {totals.totalIncome.toLocaleString()} ج.م
          </p>
          <p className="text-[10px] text-slate-400">من الفواتير والمطالبات المحصلة (كامل أو جزئي)</p>
        </div>

        <div className="bg-[#0B192C] p-4 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">إجمالي المصروفات والنفقات</span>
            <div className="p-2 bg-rose-500/10 rounded-xl">
              <ArrowUpLeft className="w-5 h-5 text-rose-400" />
            </div>
          </div>
          <p className="text-2xl font-black text-rose-400">
            {totals.totalExpenses.toLocaleString()} ج.م
          </p>
          <p className="text-[10px] text-slate-400">
            متبقي مستحق لفنيي/جهات صيانة: {totals.remainingVendorOwed.toLocaleString()} ج.م
          </p>
        </div>

        <div className="bg-[#0B192C] p-4 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">صافي الخزينة الحالية</span>
            <div className="p-2 bg-[#00D8F6]/10 rounded-xl">
              <Wallet className="w-5 h-5 text-[#00D8F6]" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#00D8F6]">
            {totals.netCash.toLocaleString()} ج.م
          </p>
          <p className="text-[10px] text-slate-400">الإيراد الفعلي مطروحاً منه المصروفات</p>
        </div>

        <div className="bg-[#0B192C] p-4 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">مطالبات غير محصلة / الوديعة</span>
            <div className="p-2 bg-amber-500/10 rounded-xl">
              <PiggyBank className="w-5 h-5 text-amber-400" />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-400">
            {Number(dynamicKpis?.totalPending ?? totals.depositPending).toLocaleString()} ج.م
          </p>
          <p className="text-[10px] text-slate-400">
            وديعة معلقة: {totals.depositPending.toLocaleString()} ج.م
          </p>
        </div>
      </div>

      {(subSection === "all" || subSection === "billing") && (
        <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#00D8F6]" /> التحصيل والمطالبات والفواتير
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              {perms.canManageBilling && (
                <button
                  type="button"
                  onClick={onOpenAddInvoiceModal}
                  className="bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 hover:brightness-110 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> مطالبة / فاتورة جديدة
                </button>
              )}
              {[
                { key: "الكل", label: "الكل" },
                { key: "قيد الانتظار", label: "مطالبة" },
                { key: "سداد جزئي", label: "سداد جزئي" },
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
                  <th className="p-3">المبلغ / المسدد / المديونية</th>
                  <th className="p-3">الاستحقاق</th>
                  <th className="p-3">الحالة</th>
                  <th className="p-3 text-center">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-slate-500">
                      لا توجد مطالبات أو فواتير مسجلة.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => {
                    const info = getInvoiceAmounts(inv);
                    return (
                      <tr key={inv.id} className="hover:bg-slate-800/40 transition">
                        <td className="p-3 font-mono font-semibold text-slate-300">{inv.id}</td>
                        <td className="p-3 font-bold text-slate-100">
                          {inv.tenant} ({inv.unitId})
                        </td>
                        <td className="p-3 text-slate-300">{inv.type}</td>
                        <td className="p-3">
                          <div className="font-bold text-white">
                            {info.total.toLocaleString()} ج.م
                          </div>
                          {info.paid > 0 && (
                            <div className="text-[10px] text-emerald-400">
                              مسدد: {info.paid.toLocaleString()} ج.م
                            </div>
                          )}
                          {info.remaining > 0 && (
                            <div className="text-[10px] text-amber-400 font-semibold">
                              مديونية متبقية: {info.remaining.toLocaleString()} ج.م
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-slate-400">{inv.dueDate}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              info.isFullyPaid
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                                : info.isPartiallyPaid
                                  ? "bg-sky-500/10 text-sky-300 border-sky-500/30"
                                  : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                            }`}
                          >
                            {info.statusLabel}
                          </span>
                        </td>
                        <td className="p-3 text-center flex items-center justify-center gap-2">
                          {perms.canManageBilling && !info.isFullyPaid && (
                            <button
                              type="button"
                              onClick={() => openPaymentModal(inv)}
                              className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 px-2 py-1 rounded text-[10px] font-bold transition"
                            >
                              تحصيل / سداد جزئي
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectInvoice(inv)}
                            className="bg-slate-800 hover:bg-[#00D8F6] hover:text-slate-950 text-slate-200 border border-slate-700 px-2.5 py-1 rounded text-[10px] font-semibold flex items-center gap-1 transition"
                          >
                            <Printer className="w-3 h-3" />{" "}
                            {info.isFullyPaid ? "الإيصال" : "المطالبة"}
                          </button>
                          {perms.canDelete && (
                            <button
                              type="button"
                              onClick={() => onRequestDeleteInvoice(inv.id)}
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
      )}

      {(subSection === "all" || subSection === "treasury") && (
        <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Receipt className="w-4 h-4 text-rose-400" /> دفتر المصروفات والنفقات التشغيلية
              </h3>
              <p className="text-xs text-slate-400">
                ربط مصروف الصيانة برقم التيكت والوحدة، وتعديل طلبات الصرف وإصدار مستندات الصيانة
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {perms.canManageBilling && (
                <button
                  type="button"
                  onClick={openCreateExpenseModal}
                  className="bg-gradient-to-r from-rose-500 to-red-600 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 hover:brightness-110 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> تسجيل سند صرف / مصروف
                </button>
              )}

              <div className="flex items-center gap-1 bg-[#070F1B] p-1 rounded-lg border border-slate-800 flex-wrap">
                <Filter className="w-3.5 h-3.5 text-slate-400 mr-1" />
                {["الكل", ...EXPENSE_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setExpenseFilter(cat)}
                    className={`px-2 py-1 rounded text-[10px] font-semibold transition ${
                      expenseFilter === cat
                        ? "bg-rose-500 text-white font-bold"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#070F1B] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">رقم السند / المستند</th>
                  <th className="p-3">البيان والنفقات</th>
                  <th className="p-3">التصنيف / النطاق</th>
                  <th className="p-3">الجهة المستلمة</th>
                  <th className="p-3">المبلغ / المستحق المتبقي</th>
                  <th className="p-3">التاريخ</th>
                  <th className="p-3 text-center">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-slate-500">
                      لا توجد مصروفات مسجلة في هذا التصنيف.
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((exp) => {
                    const vendorBal = getVendorBalanceSummary(exp, expenses, tickets);
                    return (
                      <tr key={exp.id} className="hover:bg-slate-800/40 transition">
                        <td className="p-3 font-mono font-semibold text-slate-300">
                          {exp.id}
                          {exp.referenceDoc && (
                            <span className="block text-[10px] text-[#00D8F6] font-normal">
                              مستند: {exp.referenceDoc}
                            </span>
                          )}
                        </td>
                        <td className="p-3 font-bold text-white">
                          {exp.title}
                          <div className="flex flex-wrap gap-2 mt-0.5 text-[10px] font-normal">
                            {exp.ticketId && (
                              <span className="text-[#00D8F6] font-mono">
                                تيكت: {exp.ticketId}
                              </span>
                            )}
                            {exp.unitId && (
                              <span className="text-amber-300">وحدة: {exp.unitId}</span>
                            )}
                            {!exp.unitId && exp.maintenanceScope === "mall_general" && (
                              <span className="text-slate-300">صيانة عامة للمول</span>
                            )}
                          </div>
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                            {exp.category}
                          </span>
                        </td>
                        <td className="p-3 text-slate-300">{exp.recipient || "-"}</td>
                        <td className="p-3">
                          <div className="font-bold text-rose-400">
                            {Number(exp.amount).toLocaleString()} ج.م
                          </div>
                          {exp.ticketId && vendorBal.remainingToPay > 0 && (
                            <div className="text-[10px] text-amber-300 font-semibold">
                              متبقي للجهة/الفني: {vendorBal.remainingToPay.toLocaleString()} ج.م
                              (من {vendorBal.targetFee.toLocaleString()} ج.م)
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-slate-400">{exp.date}</td>
                        <td className="p-3 text-center flex items-center justify-center gap-1.5">
                          {perms.canManageBilling && (
                            <button
                              type="button"
                              onClick={() => openEditExpenseModal(exp)}
                              className="bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-1 rounded text-[10px] font-semibold inline-flex items-center gap-1 transition"
                            >
                              <Pencil className="w-3 h-3" /> تعديل الطلب
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedExpenseDoc(exp)}
                            className="bg-slate-800 hover:bg-[#00D8F6] hover:text-slate-950 text-slate-200 border border-slate-700 px-2 py-1 rounded text-[10px] font-semibold inline-flex items-center gap-1 transition"
                          >
                            <FileText className="w-3 h-3" /> مستند الصيانة
                          </button>
                          {perms.canDelete && (
                            <button
                              type="button"
                              onClick={() => onRequestDeleteExpense(exp.id, exp.title)}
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
      )}

      {paymentModalInvoice && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0B192C] border border-slate-800 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl p-5 space-y-4 text-xs">
            <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
              <h3 className="font-bold text-white text-sm">
                تحصيل / سداد جزئي للمطالبة ({paymentModalInvoice.id})
              </h3>
              <button
                type="button"
                onClick={() => setPaymentModalInvoice(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {(() => {
              const info = getInvoiceAmounts(paymentModalInvoice);
              return (
                <form onSubmit={handleConfirmPayment} className="space-y-3">
                  <div className="bg-[#070F1B] border border-slate-800 rounded-xl p-3 space-y-1">
                    <p className="text-slate-300">
                      <strong>الجهة / الوحدة:</strong> {paymentModalInvoice.tenant} (
                      {paymentModalInvoice.unitId})
                    </p>
                    <p className="text-slate-300">
                      <strong>إجمالي المطالبة:</strong> {info.total.toLocaleString()} ج.م
                    </p>
                    <p className="text-emerald-400">
                      <strong>المسدد سابقاً:</strong> {info.paid.toLocaleString()} ج.م
                    </p>
                    <p className="text-amber-400 font-bold">
                      <strong>المديونية المتبقية:</strong> {info.remaining.toLocaleString()} ج.م
                    </p>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">
                      المبلغ المحصّل الآن (ج.م)
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      max={info.remaining}
                      value={paymentAmountInput}
                      onChange={(e) => {
                        setPaymentAmountInput(e.target.value);
                        setPaymentError("");
                      }}
                      className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-100"
                    />
                    <div className="flex gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => setPaymentAmountInput(String(info.remaining))}
                        className="px-2.5 py-1 rounded bg-slate-800 text-slate-200 text-[10px]"
                      >
                        سداد كامل المتبقي ({info.remaining.toLocaleString()})
                      </button>
                    </div>
                  </div>

                  {paymentError && (
                    <p className="text-rose-400 text-[11px] font-semibold">{paymentError}</p>
                  )}

                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentModalInvoice(null)}
                      className="px-4 py-2 rounded-xl text-slate-400 hover:bg-slate-800"
                    >
                      إلغاء
                    </button>
                    <button
                      type="submit"
                      className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-5 py-2 rounded-xl"
                    >
                      تأكيد التحصيل
                    </button>
                  </div>
                </form>
              );
            })()}
          </div>
        </div>
      )}

      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0B192C] border border-slate-800 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Receipt className="w-4 h-4 text-rose-400" />
                {isEditing
                  ? `تعديل طلب الصرف (${editingExpenseId})`
                  : "تسجيل سند صرف / مصروف جديد"}
              </h3>
              <button
                type="button"
                onClick={closeExpenseModal}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleExpenseSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">
                  عنوان المصروف / البيان
                </label>
                <input
                  required
                  type="text"
                  value={formState.title}
                  onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  placeholder="مثال: صيانة التكييف المركزي للمول أو قطع غيار تيكت"
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">التصنيف</label>
                  <select
                    value={formState.category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">المبلغ (ج.م)</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={formState.amount}
                    onChange={(e) => setFormState({ ...formState, amount: e.target.value })}
                    placeholder="0.00"
                    className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                  />
                </div>
              </div>

              {formState.category !== "صيانة عامة للمول" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">
                      تيكت صيانة مرتبط (اختياري)
                    </label>
                    <select
                      value={formState.ticketId}
                      onChange={(e) => handleTicketChange(e.target.value)}
                      className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                    >
                      <option value="">بدون تيكت محدد</option>
                      {availableTickets.map((t) => {
                        const settlement = getTicketSettlementState(t, invoices, expenses);
                        const notes = [];
                        if (settlement.hasRemainingPayout) {
                          notes.push(
                            `متبقي للفني: ${settlement.remainingPayoutToVendor.toLocaleString()} ج.م`
                          );
                        }
                        if (settlement.hasPartialPayment) {
                          notes.push(
                            `سداد جزئي (متبقي ${settlement.remainingAmount.toLocaleString()} ج.م)`
                          );
                        }
                        if (t.status !== "resolved") {
                          notes.push("مفتوح");
                        }
                        const suffix = notes.length ? ` — ${notes.join(" | ")}` : "";
                        return (
                          <option key={t.id} value={t.id}>
                            {t.id} — {t.unitId} ({t.title}){suffix}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">
                      وحدة مرتبطة (اختياري)
                    </label>
                    <select
                      value={formState.unitId}
                      onChange={(e) => setFormState({ ...formState, unitId: e.target.value })}
                      className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                    >
                      <option value="">بدون وحدة خاصة</option>
                      {(units || []).map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.id} - {u.tenant}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">
                    الجهة المستلمة / الفني / المورد
                  </label>
                  <input
                    type="text"
                    value={formState.recipient}
                    onChange={(e) => setFormState({ ...formState, recipient: e.target.value })}
                    placeholder="اسم المورد أو الفني أو القسم"
                    className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between text-slate-400 mb-1 font-semibold">
                    <span>رقم فاتورة / مستند الصيانة</span>
                    {isReferenceDocLocked && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-amber-300">
                        <Lock className="w-3 h-3" /> مرتبط بتكت مفتوحة
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    readOnly={isReferenceDocLocked}
                    value={formState.referenceDoc}
                    onChange={(e) =>
                      !isReferenceDocLocked &&
                      setFormState({ ...formState, referenceDoc: e.target.value })
                    }
                    placeholder="مثال: INV-TCK-205"
                    className={`w-full border rounded-xl p-2.5 ${
                      isReferenceDocLocked
                        ? "bg-slate-900/90 border-amber-500/40 text-amber-200 cursor-not-allowed select-all"
                        : "bg-[#070F1B] border-slate-700 text-slate-200"
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">ملاحظات إضافية</label>
                <textarea
                  rows="2"
                  value={formState.notes}
                  onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeExpenseModal}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:bg-slate-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-rose-500 hover:bg-rose-600 text-white font-bold px-5 py-2 rounded-xl"
                >
                  {isEditing ? "حفظ تعديل الطلب" : "حفظ سند الصرف"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedExpenseDoc && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 w-full max-w-md rounded-2xl p-6 space-y-4 text-right font-sans text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h4 className="text-base font-black text-[#0B192C]">
                  مستند / فاتورة حركة الصيانة والمصروف
                </h4>
                <p className="text-slate-500 text-[11px]">
                  رقم المستند: {selectedExpenseDoc.referenceDoc || selectedExpenseDoc.id}
                </p>
              </div>
              <span className="font-mono font-bold text-slate-700">{selectedExpenseDoc.id}</span>
            </div>

            <div className="space-y-1.5 text-xs">
              <p>
                <strong>التصنيف:</strong> {selectedExpenseDoc.category}
              </p>
              <p>
                <strong>البيان:</strong> {selectedExpenseDoc.title}
              </p>
              {selectedExpenseDoc.ticketId && (
                <p>
                  <strong>رقم التيكت المرتبط:</strong> {selectedExpenseDoc.ticketId}
                </p>
              )}
              {selectedExpenseDoc.unitId && (
                <p>
                  <strong>الوحدة المرتبطة:</strong> {selectedExpenseDoc.unitId}
                </p>
              )}
              {!selectedExpenseDoc.unitId &&
                selectedExpenseDoc.maintenanceScope === "mall_general" && (
                  <p>
                    <strong>النطاق:</strong> صيانة عامة للمول
                  </p>
                )}
              {selectedExpenseDoc.recipient && (
                <p>
                  <strong>الجهة المستلمة:</strong> {selectedExpenseDoc.recipient}
                </p>
              )}
              <p>
                <strong>المبلغ:</strong> {Number(selectedExpenseDoc.amount || 0).toLocaleString()} ج.م
              </p>
              {selectedExpenseDoc.ticketId && (
                <p>
                  <strong>المتبقي للجهة / الفني:</strong>{" "}
                  {getVendorBalanceSummary(
                    selectedExpenseDoc,
                    expenses,
                    tickets
                  ).remainingToPay.toLocaleString()}{" "}
                  ج.م
                </p>
              )}
              <p>
                <strong>التاريخ:</strong> {selectedExpenseDoc.date}
              </p>
              {selectedExpenseDoc.notes && (
                <p>
                  <strong>ملاحظات:</strong> {selectedExpenseDoc.notes}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t">
              <button
                type="button"
                onClick={() => window.print()}
                className="bg-[#0B192C] text-white px-4 py-2 rounded-xl font-bold inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5 text-[#00D8F6]" /> طباعة المستند
              </button>
              <button
                type="button"
                onClick={() => setSelectedExpenseDoc(null)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
