"use client";

import React, { useState, useMemo } from "react";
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
} from "lucide-react";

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
  onRequestDeleteExpense,
  onOpenAddInvoiceModal,
  onPayInvoice,
  onSelectInvoice,
  onRequestDeleteInvoice,
}) {
  const [subSection, setSubSection] = useState("all"); // all | treasury | billing
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [expenseFilter, setExpenseFilter] = useState("الكل");

  const [newExpense, setNewExpense] = useState({
    title: "",
    category: "صيانة وقطع غيار",
    amount: "",
    recipient: "",
    notes: "",
    relatedUnitId: "",
    relatedTicketId: "",
  });

  const totals = useMemo(() => {
    const totalIncome = invoices
      .filter((inv) => inv.status === "مدفوع")
      .reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);

    const totalExpenses = expenses.reduce(
      (sum, exp) => sum + (Number(exp.amount) || 0),
      0
    );

    const netCash = totalIncome - totalExpenses;

    const depositPending = tickets
      .filter((t) => t.billingType === "داخل العقد" && t.status === "resolved")
      .reduce((sum, t) => sum + (Number(t.serviceFee) || 0), 0);

    return { totalIncome, totalExpenses, netCash, depositPending };
  }, [invoices, expenses, tickets]);

  const filteredExpenses = useMemo(() => {
    if (expenseFilter === "الكل") return expenses;
    return expenses.filter((e) => e.category === expenseFilter);
  }, [expenses, expenseFilter]);

  const handleExpenseSubmit = (e) => {
    e.preventDefault();
    if (!newExpense.title.trim() || !Number(newExpense.amount)) return;

    onAddExpense({
      ...newExpense,
      amount: Number(newExpense.amount),
      date: new Date().toISOString().split("T")[0],
    });

    setNewExpense({
      title: "",
      category: "صيانة وقطع غيار",
      amount: "",
      recipient: "",
      notes: "",
      relatedUnitId: "",
      relatedTicketId: "",
    });
    setShowAddExpenseModal(false);
  };

  return (
    <div className="space-y-6">
      {/* شريط التنقل الفرعي داخل الحسابات والخزينة */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0B192C] p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#00D8F6]" /> الحسابات والخزينة
          </h2>
          <p className="text-xs text-slate-400">
            إدارة الخزينة والمصروفات وسجل التحصيل والمطالبات في مكان واحد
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

      {/* كروت ملخص الخزينة والمطالبات */}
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
          <p className="text-[10px] text-slate-400">من الفواتير والمطالبات المحصلة</p>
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
          <p className="text-[10px] text-slate-400">مصنعيات، خدمات، ومشتريات</p>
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

      {/* قسم التحصيل والمطالبات */}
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
                    <td colSpan="7" className="p-8 text-center text-slate-500">
                      لا توجد مطالبات أو فواتير مسجلة.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => {
                    const isPaid = inv.status === "مدفوع";
                    return (
                      <tr key={inv.id} className="hover:bg-slate-800/40 transition">
                        <td className="p-3 font-mono font-semibold text-slate-300">{inv.id}</td>
                        <td className="p-3 font-bold text-slate-100">
                          {inv.tenant} ({inv.unitId})
                        </td>
                        <td className="p-3 text-slate-300">{inv.type}</td>
                        <td className="p-3 font-bold text-white">
                          {Number(inv.amount || 0).toLocaleString()} ج.م
                        </td>
                        <td className="p-3 text-slate-400">{inv.dueDate}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              isPaid
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                                : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                            }`}
                          >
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

      {/* قسم المصروفات والنفقات */}
      {(subSection === "all" || subSection === "treasury") && (
        <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Receipt className="w-4 h-4 text-rose-400" /> دفتر المصروفات والنفقات التشغيلية
              </h3>
              <p className="text-xs text-slate-400">تسجيل نفقات المول، أجور الفنيين، والخدمات</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {perms.canManageBilling && (
                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(true)}
                  className="bg-gradient-to-r from-rose-500 to-red-600 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 hover:brightness-110 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> تسجيل سند صرف / مصروف
                </button>
              )}

              <div className="flex items-center gap-1 bg-[#070F1B] p-1 rounded-lg border border-slate-800">
                <Filter className="w-3.5 h-3.5 text-slate-400 mr-1" />
                {["الكل", "صيانة وقطع غيار", "كهرباء ومرافق", "رواتب وأجور", "نظافة وأمن", "عام"].map(
                  (cat) => (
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
                  )
                )}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#070F1B] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">رقم السند</th>
                  <th className="p-3">البيان / النفقات</th>
                  <th className="p-3">التصنيف</th>
                  <th className="p-3">الجهة المستلمة</th>
                  <th className="p-3">المبلغ</th>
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
                  filteredExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-3 font-mono font-semibold text-slate-300">{exp.id}</td>
                      <td className="p-3 font-bold text-white">
                        {exp.title}
                        {exp.relatedUnitId && (
                          <span className="block text-[10px] text-cyan-400 font-normal">
                            مرتبط بالوحدة: {exp.relatedUnitId}
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                          {exp.category}
                        </span>
                      </td>
                      <td className="p-3 text-slate-300">{exp.recipient || "-"}</td>
                      <td className="p-3 font-bold text-rose-400">
                        {Number(exp.amount).toLocaleString()} ج.م
                      </td>
                      <td className="p-3 text-slate-400">{exp.date}</td>
                      <td className="p-3 text-center">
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* مودال إضافة مصروف جديد */}
      {showAddExpenseModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0B192C] border border-slate-800 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Receipt className="w-4 h-4 text-rose-400" /> تسجيل سند صرف / مصروف جديد
              </h3>
              <button
                type="button"
                onClick={() => setShowAddExpenseModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleExpenseSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">عنوان المصروف / البيان</label>
                <input
                  required
                  type="text"
                  value={newExpense.title}
                  onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
                  placeholder="مثال: شراء قطع غيار تكييف للغلايات"
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">التصنيف</label>
                  <select
                    value={newExpense.category}
                    onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                    className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                  >
                    <option value="صيانة وقطع غيار">صيانة وقطع غيار</option>
                    <option value="كهرباء ومرافق">كهرباء ومرافق</option>
                    <option value="رواتب وأجور">رواتب وأجور</option>
                    <option value="نظافة وأمن">نظافة وأمن</option>
                    <option value="عام">عام</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">المبلغ (ج.م)</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={newExpense.amount}
                    onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                    placeholder="0.00"
                    className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">الجهة المستلمة / الفني</label>
                  <input
                    type="text"
                    value={newExpense.recipient}
                    onChange={(e) => setNewExpense({ ...newExpense, recipient: e.target.value })}
                    placeholder="اسم المورد أو الفني"
                    className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">وحدة مرتبطة (اختياري)</label>
                  <select
                    value={newExpense.relatedUnitId}
                    onChange={(e) => setNewExpense({ ...newExpense, relatedUnitId: e.target.value })}
                    className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                  >
                    <option value="">بدون وحدة خاصة</option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.id} - {u.tenant}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">ملاحظات إضافية</label>
                <textarea
                  rows="2"
                  value={newExpense.notes}
                  onChange={(e) => setNewExpense({ ...newExpense, notes: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:bg-slate-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-rose-500 hover:bg-rose-600 text-white font-bold px-5 py-2 rounded-xl"
                >
                  حفظ سند الصرف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
