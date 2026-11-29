"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  CreditCard,
  Wrench,
  BellRing,
  Lock,
  LogOut,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import {
  DEFAULT_PORTAL_CONFIG,
  mapUnitFromDb,
  mapInvoiceFromDb,
  mapTicketToDb,
  mapTicketFromDb,
} from "../../lib/mmsData";
import SummaryTab from "../../components/portal/SummaryTab";
import PortalMaintenanceTab from "../../components/portal/PortalMaintenanceTab";
import { PortalBillingTab } from "../../components/portal/PortalBillingTab";
import PortalAnnouncementsTab from "../../components/portal/PortalAnnouncementsTab";
import PortalInvoiceModal from "../../components/portal/PortalInvoiceModal";

export default function PortalPage() {
  const [mallName, setMallName] = useState(DEFAULT_PORTAL_CONFIG.mallName);
  const [units, setUnits] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  const [selectedUnitId, setSelectedUnitId] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [authenticatedUnitId, setAuthenticatedUnitId] = useState("");
  const [authReady, setAuthReady] = useState(false);

  const [activeTab, setActiveTab] = useState("summary");
  const [notice, setNotice] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const [ticketForm, setTicketForm] = useState({
    title: "",
    category: "تكييف",
    priority: "متوسط",
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedUnit = localStorage.getItem("mms_portal_unit") || "";
      const savedTab = localStorage.getItem("mms_portal_tab") || "summary";
      setAuthenticatedUnitId(savedUnit);
      setActiveTab(savedTab);
    }
    setAuthReady(true);
  }, []);

  const handleSelectPortalTab = useCallback((tabName) => {
    setActiveTab(tabName);
    if (typeof window !== "undefined") {
      localStorage.setItem("mms_portal_tab", tabName);
    }
  }, []);

  const loadPortalData = useCallback(async () => {
    if (!supabase) return;

    const [settingsRes, unitsRes, invoicesRes, ticketsRes, announcementsRes] = await Promise.all([
      supabase.from("mall_settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("units").select("*"),
      supabase.from("invoices").select("*"),
      supabase.from("tickets").select("*"),
      supabase.from("announcements").select("*").order("id", { ascending: false }),
    ]);

    if (!settingsRes.error && settingsRes.data?.mall_name) {
      setMallName(settingsRes.data.mall_name);
    }
    if (!unitsRes.error) {
      const mappedUnits = (unitsRes.data || []).map(mapUnitFromDb);
      setUnits(mappedUnits);
      if (mappedUnits.length > 0) {
        setSelectedUnitId((prev) => (mappedUnits.some((u) => u.id === prev) ? prev : mappedUnits[0].id));
      }
    }
    if (!invoicesRes.error) {
      setInvoices((invoicesRes.data || []).map(mapInvoiceFromDb));
    }
    if (!ticketsRes.error) {
      setTickets((ticketsRes.data || []).map(mapTicketFromDb));
    }
    if (!announcementsRes.error) {
      setAnnouncements(announcementsRes.data || []);
    }
  }, []);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  const activeUnit = useMemo(
    () => units.find((u) => u.id === authenticatedUnitId) || null,
    [units, authenticatedUnitId]
  );

  const unitInvoices = useMemo(
    () => (activeUnit ? invoices.filter((inv) => inv.unitId === activeUnit.id) : []),
    [invoices, activeUnit]
  );

  const unitTickets = useMemo(
    () => (activeUnit ? tickets.filter((t) => t.unitId === activeUnit.id) : []),
    [tickets, activeUnit]
  );

  const unpaidAmount = useMemo(
    () => unitInvoices.filter((inv) => inv.status !== "مدفوع").reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0),
    [unitInvoices]
  );

  const handleLogin = (e) => {
    e.preventDefault();
    const target = units.find((u) => u.id === selectedUnitId);
    if (!target) {
      setLoginError("اختر وحدة صحيحة.");
      return;
    }
    if (String(target.portalPassword || "1234") !== passwordInput) {
      setLoginError("كلمة مرور البوابة غير صحيحة لهذه الوحدة.");
      return;
    }
    setLoginError("");
    setPasswordInput("");
    setActiveTab("summary");
    setAuthenticatedUnitId(target.id);
    if (typeof window !== "undefined") {
      localStorage.setItem("mms_portal_unit", target.id);
      localStorage.setItem("mms_portal_tab", "summary");
    }
  };

  const handleLogout = () => {
    setAuthenticatedUnitId("");
    setPasswordInput("");
    setLoginError("");
    setNotice("");
    setActiveTab("summary");
    if (typeof window !== "undefined") {
      localStorage.removeItem("mms_portal_unit");
      localStorage.removeItem("mms_portal_tab");
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!activeUnit || !ticketForm.title.trim()) return;

    const ticketRecord = {
      id: `TCK-${Math.floor(200 + Math.random() * 799)}`,
      unitId: activeUnit.id,
      title: ticketForm.title.trim(),
      category: ticketForm.category,
      priority: ticketForm.priority,
      status: "new",
      date: "الآن",
      assignedTo: "بانتظار مراجعة مسؤول الصيانة",
      billingType: "غير محدد",
      serviceFee: 0,
      paymentStatus: "غير محدد",
      approvalStatus: "غير مطلوب",
      depositCovered: false,
      invoiceIssued: false,
      invoiceId: null,
    };

    setTickets((prev) => [ticketRecord, ...prev]);

    if (supabase) {
      await supabase.from("tickets").upsert(mapTicketToDb(ticketRecord));
    }

    setTicketForm({ title: "", category: "تكييف", priority: "متوسط" });
    setNotice(`تم إرسال بلاغ الصيانة ${ticketRecord.id} إلى مسؤول الصيانة لتحديد التبعية التعاقدية والمبلغ.`);
  };

  const handleApproveQuote = async (ticketId) => {
    const target = tickets.find((t) => t.id === ticketId);
    if (!target) return;

    const updated = {
      ...target,
      approvalStatus: "موافق عليه",
      paymentStatus: "بانتظار إتمام الإصلاح وإصدار الفاتورة",
      status: "in_progress",
      assignedTo:
        target.assignedTo && !target.assignedTo.includes("بانتظار")
          ? target.assignedTo
          : "فني الصيانة (تمت الموافقة وجارٍ التنفيذ)",
    };

    setTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)));

    if (supabase) {
      await supabase
        .from("tickets")
        .update({
          approval_status: updated.approvalStatus,
          payment_status: updated.paymentStatus,
          status: updated.status,
          assigned_to: updated.assignedTo,
        })
        .eq("id", ticketId);
    }

    setNotice(`تمت موافقتك على مبلغ الصيانة (${Number(target.serviceFee || 0).toLocaleString()} ج.م) للبلاغ ${ticketId}؛ سيتم توجيه الفني للتنفيذ.`);
  };

  if (!authReady) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#070F1B] text-slate-400 flex items-center justify-center p-4 text-xs font-sans">
        جاري تحميل الجلسة...
      </div>
    );
  }

  if (!activeUnit) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#070F1B] text-slate-100 flex items-center justify-center p-4 font-sans">
        <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-5 shadow-2xl">
          <div className="flex flex-col items-center text-center border-b border-slate-800 pb-4 gap-2">
            <img src="/valict-logo.png" alt="MMS Logo" className="h-12 w-auto object-contain" />
            <h1 className="text-lg font-black text-white">بوابة المالك والمستأجر — {mallName}</h1>
            <p className="text-xs text-slate-400">متابعة المطالبات والفواتير، الموافقة على صيانة خارج العقد، وتقديم بلاغات الصيانة</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 mb-1.5 font-semibold">اختر الوحدة</label>
              <select
                value={selectedUnitId}
                onChange={(e) => {
                  setSelectedUnitId(e.target.value);
                  setLoginError("");
                }}
                className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-[#00D8F6]"
              >
                {units.length === 0 ? (
                  <option value="">لا توجد وحدات مسجلة حالياً</option>
                ) : (
                  units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.id} — {u.tenant} ({u.ownershipType})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 mb-1.5 font-semibold">كلمة مرور الوحدة</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="أدخل كلمة مرور الوحدة"
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl pr-10 pl-3 py-3 text-slate-100 focus:outline-none focus:border-[#00D8F6]"
                />
              </div>
            </div>

            {loginError && <p className="text-rose-400 text-[11px] font-semibold">{loginError}</p>}

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold py-2.5 rounded-xl hover:brightness-110 transition"
            >
              دخول إلى بوابة الوحدة
            </button>
          </form>

          <div className="pt-2 border-t border-slate-800 flex justify-center">
            <Link href="/" className="text-xs text-[#00D8F6] hover:underline inline-flex items-center gap-1">
              <ArrowRight className="w-3.5 h-3.5" /> العودة إلى لوحة الإدارة
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-[#070F1B] text-slate-100 text-right font-sans">
      <header className="bg-[#0B192C] border-b border-slate-800 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img src="/valict-logo.png" alt="MMS Logo" className="h-10 w-auto object-contain" />
          <div>
            <h1 className="text-sm sm:text-base font-black text-white">
              الوحدة {activeUnit.id} • {activeUnit.tenant}
            </h1>
            <p className="text-[11px] text-slate-400">
              {mallName} — {activeUnit.floor} ({activeUnit.ownershipType})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Link href="/" className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700">
            لوحة الإدارة
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 px-3 py-1.5 rounded-lg border border-rose-500/30 inline-flex items-center gap-1 font-bold"
          >
            <LogOut className="w-3.5 h-3.5" /> خروج
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        {notice && (
          <div className="bg-[#0B192C] border border-[#00D8F6]/40 text-slate-200 px-4 py-3 rounded-xl text-xs flex items-center justify-between gap-3">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice("")} className="text-slate-400 hover:text-white">
              إغلاق
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-4">
            <p className="text-slate-400">وديعة الصيانة للوحدة</p>
            <p className="text-xl font-black text-[#00D8F6] mt-1">
              {Number(activeUnit.maintenanceDeposit || 0).toLocaleString()} ج.م
            </p>
          </div>
          <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-4">
            <p className="text-slate-400">المطالبات غير المسددة</p>
            <p className={`text-xl font-black mt-1 ${unpaidAmount > 0 ? "text-rose-400" : "text-emerald-400"}`}>
              {unpaidAmount.toLocaleString()} ج.م
            </p>
          </div>
          <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-4">
            <p className="text-slate-400">بلاغات الصيانة</p>
            <p className="text-xl font-black text-amber-400 mt-1">{unitTickets.length} بلاغ</p>
          </div>
          <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-4">
            <p className="text-slate-400">حالة الوحدة</p>
            <p className="text-base font-black text-emerald-400 mt-1">{activeUnit.status}</p>
            {activeUnit.ownershipType === "مالك" && activeUnit.isSubleased && (
              <p className="text-[10px] text-slate-400 mt-0.5">مؤجرة لـ: {activeUnit.subtenantName}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {[
            { id: "summary", label: "ملخص الوحدة والسجل التاريخي", icon: <ShieldCheck className="w-4 h-4" /> },
            { id: "maintenance", label: "طلبات الصيانة والموافقات", icon: <Wrench className="w-4 h-4" /> },
            { id: "billing", label: "الفواتير والإيصالات", icon: <CreditCard className="w-4 h-4" /> },
            { id: "announcements", label: "التنبيهات", icon: <BellRing className="w-4 h-4" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectPortalTab(tab.id)}
              className={`px-4 py-2 rounded-xl font-bold inline-flex items-center gap-2 border transition ${
                activeTab === tab.id
                  ? "bg-[#00D8F6] text-slate-950 border-[#00D8F6]"
                  : "bg-[#0B192C] text-slate-300 border-slate-800 hover:border-slate-700"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {activeTab === "summary" && <SummaryTab activeUnit={activeUnit} />}

        {activeTab === "maintenance" && (
          <PortalMaintenanceTab
            ticketForm={ticketForm}
            setTicketForm={setTicketForm}
            unitTickets={unitTickets}
            onCreateTicket={handleCreateTicket}
            onApproveQuote={handleApproveQuote}
          />
        )}

        {activeTab === "billing" && (
          <PortalBillingTab unitInvoices={unitInvoices} onSelectInvoice={setSelectedInvoice} />
        )}

        {activeTab === "announcements" && <PortalAnnouncementsTab announcements={announcements} />}
      </main>

      <PortalInvoiceModal
        invoice={selectedInvoice}
        mallName={mallName}
        onClose={() => setSelectedInvoice(null)}
      />
    </div>
  );
}
