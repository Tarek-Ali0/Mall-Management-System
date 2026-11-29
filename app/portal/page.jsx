"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Lock,
  LogOut,
  Receipt,
  Wrench,
  BellRing,
  Plus,
  KeyRound,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import { mapUnitFromDb, mapInvoiceFromDb, mapTicketFromDb, mapInvoiceToDb } from "../../lib/mmsData";
import BrandLogoBlock from "../../components/mms/BrandLogoBlock";

const PORTAL_SESSION_KEY = "mms_portal_unit_id";

export default function PortalPage() {
  const [unitIdInput, setUnitIdInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");

  const [sessionReady, setSessionReady] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [approvingTicketId, setApprovingTicketId] = useState("");

  const [activeUnit, setActiveUnit] = useState(null);
  const [unitInvoices, setUnitInvoices] = useState([]);
  const [unitTickets, setUnitTickets] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  const [showAddTicketModal, setShowAddTicketModal] = useState(false);
  const [newTicket, setNewTicket] = useState({ title: "", category: "تكييف" });

  const [showPassModal, setShowPassModal] = useState(false);
  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [passMsg, setPassMsg] = useState("");

  const fetchUnitPortalData = useCallback(async (unitId) => {
    const cleanId = String(unitId || "").trim();
    if (!cleanId) return null;

    const { data: unitData, error } = await supabase
      .from("units")
      .select("*")
      .eq("id", cleanId)
      .maybeSingle();

    if (error || !unitData) return null;

    const unit = mapUnitFromDb(unitData);

    const [invRes, tckRes, annRes] = await Promise.all([
      supabase.from("invoices").select("*").eq("unit_id", unit.id),
      supabase.from("tickets").select("*").eq("unit_id", unit.id),
      supabase.from("announcements").select("*").order("id", { ascending: false }),
    ]);

    setActiveUnit(unit);
    setUnitInvoices(invRes.data ? invRes.data.map(mapInvoiceFromDb) : []);
    setUnitTickets(tckRes.data ? tckRes.data.map(mapTicketFromDb) : []);
    setAnnouncements(annRes.data || []);

    return unit;
  }, []);

  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      if (typeof window === "undefined") {
        if (isMounted) setSessionReady(true);
        return;
      }

      const savedUnitId = localStorage.getItem(PORTAL_SESSION_KEY);
      if (!savedUnitId) {
        if (isMounted) setSessionReady(true);
        return;
      }

      const restoredUnit = await fetchUnitPortalData(savedUnitId);
      if (!restoredUnit && isMounted) {
        localStorage.removeItem(PORTAL_SESSION_KEY);
      }

      if (isMounted) setSessionReady(true);
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, [fetchUnitPortalData]);

  const handleRefreshPortal = async () => {
    if (!activeUnit?.id) return;
    setIsRefreshing(true);
    await fetchUnitPortalData(activeUnit.id);
    setIsRefreshing(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");

    const cleanUnitId = unitIdInput.trim();
    if (!cleanUnitId) {
      setLoginError("يرجى إدخال رقم الوحدة.");
      return;
    }

    const { data: unitData, error } = await supabase
      .from("units")
      .select("*")
      .eq("id", cleanUnitId)
      .maybeSingle();

    if (error || !unitData) {
      setLoginError("رقم الوحدة غير مسجل بالنظام.");
      return;
    }

    const unit = mapUnitFromDb(unitData);
    const expectedPass = unit.portalPassword || "1234";

    if (passwordInput !== expectedPass) {
      setLoginError("كلمة المرور غير صحيحة.");
      return;
    }

    if (typeof window !== "undefined") {
      localStorage.setItem(PORTAL_SESSION_KEY, unit.id);
    }

    setPasswordInput("");
    await fetchUnitPortalData(unit.id);
  };

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(PORTAL_SESSION_KEY);
    }
    setActiveUnit(null);
    setUnitInvoices([]);
    setUnitTickets([]);
    setAnnouncements([]);
    setPasswordInput("");
    setLoginError("");
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!newTicket.title.trim() || !activeUnit) return;

    const tck = {
      id: `TCK-PORTAL-${Math.floor(100 + Math.random() * 899)}`,
      unit_id: activeUnit.id,
      title: newTicket.title.trim(),
      priority: "متوسط",
      status: "new",
      category: newTicket.category,
      date_label: "الآن",
      assigned_to: "بانتظار توجيه مسؤول الصيانة",
      billing_type: "غير محدد",
      service_fee: 0,
      payment_status: "غير محدد",
      approval_status: "غير مطلوب",
      deposit_covered: false,
      invoice_issued: false,
    };

    await supabase.from("tickets").insert(tck);
    setUnitTickets((prev) => [mapTicketFromDb(tck), ...prev]);
    setShowAddTicketModal(false);
    setNewTicket({ title: "", category: "تكييف" });
  };

  const handleApproveExternalMaintenance = async (ticket) => {
    if (!ticket?.id || !activeUnit) return;
    setApprovingTicketId(ticket.id);

    const feeNum = Number(ticket.serviceFee) || 0;
    const today = new Date().toISOString().split("T")[0];
    const generatedInvoiceId = `INV-MNT-${ticket.id}-${Math.floor(10 + Math.random() * 89)}`;

    // 1. تحديث حالة البلاغ في قاعدة البيانات
    const patchTicketDb = {
      approval_status: "موافق عليه",
      payment_status: "مطالبة قائمة بانتظار التحصيل",
      status: "in_progress",
      assigned_to:
        ticket.assignedTo && !ticket.assignedTo.includes("بانتظار")
          ? ticket.assignedTo
          : "فني الصيانة (تم التوجيه بعد موافقة العميل)",
      invoice_issued: feeNum > 0,
      invoice_id: feeNum > 0 ? generatedInvoiceId : null,
    };

    await supabase.from("tickets").update(patchTicketDb).eq("id", ticket.id);

    // 2. إنشاء المطالبة تلقائياً وتخزينها في قاعدة البيانات لو توجد تكلفة
    let newInvoiceObj = null;
    if (feeNum > 0) {
      newInvoiceObj = {
        id: generatedInvoiceId,
        unitId: activeUnit.id,
        tenant: `${activeUnit.tenant} (وحدة ${activeUnit.id})`,
        amount: feeNum,
        paidAmount: 0,
        type: `صيانة خارج العقد (${ticket.title} - ${ticket.id})`,
        dueDate: today,
        status: "قيد الانتظار",
        paymentDate: "-",
      };

      await supabase.from("invoices").upsert(mapInvoiceToDb(newInvoiceObj));
    }

    // 3. تحديث الـ State المحلية بالبوابة
    setUnitTickets((prev) =>
      prev.map((item) =>
        item.id === ticket.id
          ? {
              ...item,
              approvalStatus: patchTicketDb.approval_status,
              paymentStatus: patchTicketDb.payment_status,
              status: patchTicketDb.status,
              assignedTo: patchTicketDb.assigned_to,
              invoiceIssued: patchTicketDb.invoice_issued,
              invoiceId: patchTicketDb.invoice_id,
            }
          : item
      )
    );

    if (newInvoiceObj) {
      setUnitInvoices((prev) => [newInvoiceObj, ...prev]);
    }

    setApprovingTicketId("");
  };

  const handleChangePortalPassword = async (e) => {
    e.preventDefault();
    if (!activeUnit) return;

    const currentExpected = activeUnit.portalPassword || "1234";
    const trimmedNew = newPass.trim();
    const trimmedConfirm = confirmPass.trim();

    if (oldPass !== currentExpected) {
      setPassMsg("كلمة المرور الحالية غير صحيحة.");
      return;
    }
    if (trimmedNew.length < 4) {
      setPassMsg("كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل.");
      return;
    }
    if (trimmedNew !== trimmedConfirm) {
      setPassMsg("كلمة المرور الجديدة وتأكيدها غير متطابقين.");
      return;
    }

    await supabase
      .from("units")
      .update({ portal_password: trimmedNew })
      .eq("id", activeUnit.id);

    setActiveUnit({ ...activeUnit, portalPassword: trimmedNew });
    setPassMsg("تم تغيير كلمة المرور بنجاح.");
    setOldPass("");
    setNewPass("");
    setConfirmPass("");
    setTimeout(() => {
      setPassMsg("");
      setShowPassModal(false);
    }, 1500);
  };

  if (!sessionReady) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#070F1B] text-slate-400 flex items-center justify-center p-4 text-xs font-sans"
      >
        جاري التحقق من جلسة البوابة...
      </div>
    );
  }

  if (!activeUnit) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#070F1B] text-slate-100 flex items-center justify-center p-4 font-sans"
      >
        <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-5 shadow-2xl">
          <div className="flex flex-col items-center border-b border-slate-800 pb-4 gap-3">
            <BrandLogoBlock compact />
            <h2 className="text-base font-black text-[#00D8F6]">بوابة المالك والمستأجر</h2>
          </div>

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 mb-1.5 font-semibold">رقم / كود الوحدة</label>
              <input
                required
                type="text"
                placeholder="مثال: G-01 أو F1-26"
                value={unitIdInput}
                onChange={(e) => setUnitIdInput(e.target.value)}
                className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-[#00D8F6]"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1.5 font-semibold">كلمة المرور</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="كلمة المرور الخاصة بالبوابة"
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl pr-10 pl-3 py-3 text-slate-100 focus:outline-none focus:border-[#00D8F6]"
                />
              </div>
            </div>

            {loginError && <p className="text-rose-400 text-[11px] font-semibold">{loginError}</p>}

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold py-2.5 rounded-xl hover:brightness-110 transition"
            >
              دخول إلى البوابة
            </button>
          </form>

          <div className="text-center pt-2 border-t border-slate-800">
            <Link href="/" className="text-xs text-slate-400 hover:text-white">
              الرجوع إلى لوحة التحكم الرئيسية
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#070F1B] text-slate-100 p-4 sm:p-6 lg:p-8 font-sans space-y-6"
    >
      <header className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs text-[#00D8F6] font-bold">بوابة الخدمات</span>
          <h1 className="text-xl font-black text-white">
            مرحباً بك، {activeUnit.tenant} (الوحدة {activeUnit.id})
          </h1>
          <p className="text-xs text-slate-400">
            الدور: {activeUnit.floor} • المساحة: {activeUnit.area || "غير محددة"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRefreshPortal}
            disabled={isRefreshing}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#00D8F6] ${isRefreshing ? "animate-spin" : ""}`} />
            {isRefreshing ? "جاري التحديث..." : "تحديث البيانات"}
          </button>
          <button
            type="button"
            onClick={() => {
              setPassMsg("");
              setShowPassModal(true);
            }}
            className="bg-slate-800 hover:bg-slate-700 text-[#00D8F6] border border-slate-700 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
          >
            <KeyRound className="w-4 h-4" /> تغيير كلمة المرور
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
          >
            <LogOut className="w-4 h-4" /> خروج
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* المطالبات والفواتير */}
        <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#00D8F6]" /> المطالبات والفواتير
          </h3>
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pl-1 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900">
            {unitInvoices.length === 0 ? (
              <p className="text-xs text-slate-500">لا توجد مطالبات حالية.</p>
            ) : (
              unitInvoices.map((inv) => {
                const total = Number(inv.amount) || 0;
                const paid =
                  inv.paidAmount !== undefined && inv.paidAmount !== null
                    ? Number(inv.paidAmount) || 0
                    : inv.status === "مدفوع"
                      ? total
                      : 0;
                const remaining = Math.max(0, total - paid);
                const label =
                  total > 0 && remaining === 0
                    ? "مدفوع"
                    : paid > 0
                      ? "سداد جزئي"
                      : inv.status || "قيد الانتظار";

                return (
                  <div
                    key={inv.id}
                    className="bg-[#070F1B] p-3 rounded-xl border border-slate-800 flex justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-200">{inv.type}</p>
                      <p className="text-[10px] text-slate-400">الاستحقاق: {inv.dueDate}</p>
                      {paid > 0 && remaining > 0 && (
                        <p className="text-[10px] text-emerald-400 mt-0.5">
                          مسدد: {paid.toLocaleString()} ج.م • متبقي: {remaining.toLocaleString()} ج.م
                        </p>
                      )}
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-white">{total.toLocaleString()} ج.م</p>
                      <span
                        className={`text-[10px] font-semibold ${
                          label === "مدفوع"
                            ? "text-emerald-400"
                            : label === "سداد جزئي"
                              ? "text-sky-300"
                              : "text-amber-400"
                        }`}
                      >
                        {label}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* بلاغات الصيانة */}
        <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Wrench className="w-4 h-4 text-amber-400" /> بلاغات الصيانة
            </h3>
            <button
              type="button"
              onClick={() => setShowAddTicketModal(true)}
              className="bg-[#00D8F6] text-slate-950 font-bold px-2.5 py-1 rounded-lg text-xs flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> تقديم بلاغ
            </button>
          </div>

          <div className="space-y-3 max-h-[420px] overflow-y-auto pl-1 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900">
            {unitTickets.length === 0 ? (
              <p className="text-xs text-slate-500">لا توجد بلاغات صيانة.</p>
            ) : (
              unitTickets.map((tck) => {
                const isExternal = tck.billingType === "خارج العقد";
                const isInside = tck.billingType === "داخل العقد";
                const needsClientApproval =
                  isExternal && tck.approvalStatus === "بانتظار موافقة العميل";
                const feeAmount = Number(tck.serviceFee) || 0;

                return (
                  <div
                    key={tck.id}
                    className="bg-[#070F1B] p-3.5 rounded-xl border border-slate-800 text-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-slate-200">{tck.title}</p>
                      {tck.billingType && tck.billingType !== "غير محدد" && (
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                            isExternal
                              ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                              : "bg-sky-500/15 text-sky-300 border border-sky-500/30"
                          }`}
                        >
                          {tck.billingType}
                        </span>
                      )}
                    </div>

                    <p className="text-[10px] text-slate-400">
                      التصنيف: {tck.category} • الحالة: {tck.status}
                    </p>

                    {isExternal && feeAmount > 0 && (
                      <div className="bg-[#0B192C] border border-amber-500/30 rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-300">القيمة المقدرة للصيانة (خارج العقد):</span>
                          <span className="font-black text-amber-300">
                            {feeAmount.toLocaleString()} ج.م
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400">
                          حالة الاعتماد: {tck.approvalStatus || "بانتظار موافقة العميل"}
                        </p>

                        {needsClientApproval ? (
                          <button
                            type="button"
                            disabled={approvingTicketId === tck.id}
                            onClick={() => handleApproveExternalMaintenance(tck)}
                            className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2 px-3 rounded-lg text-[11px] flex items-center justify-center gap-1.5 transition disabled:opacity-60"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {approvingTicketId === tck.id
                              ? "جاري تسجيل الموافقة وإصدار المطالبة..."
                              : `الموافقة على قيمة الصيانة وإصدار المطالبة (${feeAmount.toLocaleString()} ج.م)`}
                          </button>
                        ) : (
                          <p className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> تم اعتماد التكلفة وإصدار المطالبة بنجاح
                          </p>
                        )}
                      </div>
                    )}

                    {isInside && (
                      <p className="text-[10px] text-sky-300 bg-[#0B192C] p-2 rounded-lg border border-sky-500/20">
                        صيانة داخل العقد — تتحملها شركة التشغيل (لا تتطلب موافقة مالية من العميل).
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* الإعلانات والتنبيهات */}
        <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-3 md:col-span-2 lg:col-span-1">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <BellRing className="w-4 h-4 text-rose-400" /> الإعلانات والتنبيهات
          </h3>
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pl-1 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900">
            {announcements.length === 0 ? (
              <p className="text-xs text-slate-500">لا توجد تنبيهات عامة.</p>
            ) : (
              announcements.map((anc) => (
                <div
                  key={anc.id}
                  className="bg-[#070F1B] p-3 rounded-xl border border-slate-800 text-xs space-y-1"
                >
                  <p className="font-bold text-[#00D8F6]">{anc.title}</p>
                  <p className="text-slate-300 text-[11px]">{anc.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {showAddTicketModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0B192C] border border-slate-800 w-full max-w-md rounded-2xl p-5 space-y-4 text-xs">
            <h3 className="font-bold text-white text-sm">تقديم بلاغ صيانة جديد</h3>
            <form onSubmit={handleCreateTicket} className="space-y-3">
              <div>
                <label className="block text-slate-400 mb-1">وصف المشكلة / العطل</label>
                <input
                  required
                  type="text"
                  value={newTicket.title}
                  onChange={(e) => setNewTicket({ ...newTicket, title: e.target.value })}
                  placeholder="مثال: تسريب مياه في المكيف"
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">القسم</label>
                <select
                  value={newTicket.category}
                  onChange={(e) => setNewTicket({ ...newTicket, category: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                >
                  <option value="تكييف">تكييف</option>
                  <option value="سباكة">سباكة</option>
                  <option value="كهرباء">كهرباء</option>
                  <option value="عام">عام</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddTicketModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:bg-slate-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-[#00D8F6] text-slate-950 font-bold px-5 py-2 rounded-xl"
                >
                  إرسال البلاغ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPassModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0B192C] border border-slate-800 w-full max-w-md rounded-2xl p-5 space-y-4 text-xs">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#00D8F6]" /> تغيير كلمة مرور البوابة
            </h3>
            <form onSubmit={handleChangePortalPassword} className="space-y-3">
              <div>
                <label className="block text-slate-400 mb-1">كلمة المرور الحالية</label>
                <input
                  required
                  type="password"
                  value={oldPass}
                  onChange={(e) => {
                    setOldPass(e.target.value);
                    setPassMsg("");
                  }}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">كلمة المرور الجديدة</label>
                <input
                  required
                  type="password"
                  value={newPass}
                  onChange={(e) => {
                    setNewPass(e.target.value);
                    setPassMsg("");
                  }}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">تأكيد كلمة المرور الجديدة</label>
                <input
                  required
                  type="password"
                  value={confirmPass}
                  onChange={(e) => {
                    setConfirmPass(e.target.value);
                    setPassMsg("");
                  }}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>

              {passMsg && (
                <p
                  className={`text-xs font-bold ${
                    passMsg.includes("بنجاح") ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {passMsg}
                </p>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPassModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:bg-slate-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="bg-[#00D8F6] text-slate-950 font-bold px-5 py-2 rounded-xl"
                >
                  حفظ كلمة المرور
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
