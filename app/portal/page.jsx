"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Lock,
  LogOut,
  Receipt,
  Wrench,
  BellRing,
  Plus,
  KeyRound,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import { mapUnitFromDb, mapInvoiceFromDb, mapTicketFromDb } from "../../lib/mmsData";
import BrandLogoBlock from "../../components/mms/BrandLogoBlock";

export default function PortalPage() {
  const [unitIdInput, setUnitIdInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");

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

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");

    if (!unitIdInput.trim()) {
      setLoginError("يرجى إدخال رقم الوحدة.");
      return;
    }

    const { data: unitData, error } = await supabase
      .from("units")
      .select("*")
      .eq("id", unitIdInput.trim())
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

    setActiveUnit(unit);

    const [invRes, tckRes, annRes] = await Promise.all([
      supabase.from("invoices").select("*").eq("unit_id", unit.id),
      supabase.from("tickets").select("*").eq("unit_id", unit.id),
      supabase.from("announcements").select("*").order("id", { ascending: false }),
    ]);

    setUnitInvoices(invRes.data ? invRes.data.map(mapInvoiceFromDb) : []);
    setUnitTickets(tckRes.data ? tckRes.data.map(mapTicketFromDb) : []);
    setAnnouncements(annRes.data || []);
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!newTicket.title.trim()) return;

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

  const handleChangePortalPassword = async (e) => {
    e.preventDefault();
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
                placeholder="مثال: G-01 أو DX-02"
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

        <div className="flex items-center gap-2">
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
            onClick={() => setActiveUnit(null)}
            className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
          >
            <LogOut className="w-4 h-4" /> خروج
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#00D8F6]" /> المطالبات والفواتير
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {unitInvoices.length === 0 ? (
              <p className="text-xs text-slate-500">لا توجد مطالبات حالية.</p>
            ) : (
              unitInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="bg-[#070F1B] p-3 rounded-xl border border-slate-800 flex justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-200">{inv.type}</p>
                    <p className="text-[10px] text-slate-400">الاستحقاق: {inv.dueDate}</p>
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-white">{inv.amount.toLocaleString()} ج.م</p>
                    <span
                      className={`text-[10px] ${
                        inv.status === "مدفوع" ? "text-emerald-400" : "text-amber-400"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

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
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {unitTickets.length === 0 ? (
              <p className="text-xs text-slate-500">لا توجد بلاغات صيانة.</p>
            ) : (
              unitTickets.map((tck) => (
                <div
                  key={tck.id}
                  className="bg-[#070F1B] p-3 rounded-xl border border-slate-800 text-xs space-y-1"
                >
                  <p className="font-bold text-slate-200">{tck.title}</p>
                  <p className="text-[10px] text-slate-400">
                    التصنيف: {tck.category} • الحالة: {tck.status}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-3 md:col-span-2 lg:col-span-1">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <BellRing className="w-4 h-4 text-rose-400" /> الإعلانات والتنبيهات
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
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
