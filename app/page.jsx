"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Building2,
  LayoutDashboard,
  Wrench,
  BellRing,
  Settings,
  Search,
  Plus,
  AlertTriangle,
  Printer,
  ShieldCheck,
  Send,
  Sparkles,
  Calendar,
  DollarSign,
  UserCheck,
  ExternalLink,
  Lock,
  LogOut,
  KeyRound,
  X,
  Archive,
  Wallet,
  RefreshCw,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import {
  DEFAULT_MALL_CONFIG,
  ALL_PERMISSION_KEYS,
  INITIAL_USERS,
  mapUserFromDb,
  mapUnitToDb,
  mapUnitFromDb,
  mapInvoiceToDb,
  mapInvoiceFromDb,
  mapTicketToDb,
  mapTicketFromDb,
  mapExpenseToDb,
  mapExpenseFromDb,
} from "../lib/mmsData";

import BrandLogoBlock from "../components/mms/BrandLogoBlock";
import Modal from "../components/mms/Modal";
import UnitsTab from "../components/mms/UnitsTab";
import AccountsTab from "../components/mms/AccountsTab";
import MaintenanceTab from "../components/mms/MaintenanceTab";
import AnnouncementsTab from "../components/mms/AnnouncementsTab";
import SettingsTab from "../components/mms/SettingsTab";

function getInvoiceBreakdown(inv) {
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
      ? "مدفوع"
      : paid > 0
        ? "سداد جزئي"
        : inv?.status || "قيد الانتظار";

  return { total, paid, remaining, statusLabel };
}

export default function App() {
  const [mallInput, setMallInput] = useState("");
  const [activeMall, setActiveMall] = useState(null);
  const [availableMalls, setAvailableMalls] = useState([]);
  const [mallError, setMallError] = useState("");
  const [checkingMall, setCheckingMall] = useState(false);
  const [roleChoice, setRoleChoice] = useState(null);

  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [loginPasswordInput, setLoginPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggedInUserId, setLoggedInUserId] = useState("");
  const [authReady, setAuthReady] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [activeTab, setActiveTab] = useState("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [noticeMessage, setNoticeMessage] = useState("");
  const [dbConnected, setDbConnected] = useState(false);

  const [mallConfig, setMallConfig] = useState(DEFAULT_MALL_CONFIG);
  const [draftConfig, setDraftConfig] = useState(DEFAULT_MALL_CONFIG);

  const [units, setUnits] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [expenses, setExpenses] = useState([]);

  const [showAddUnitModal, setShowAddUnitModal] = useState(false);
  const [editingUnitOriginalId, setEditingUnitOriginalId] = useState(null);
  const [editUnitForm, setEditUnitForm] = useState(null);

  const [showAddInvoiceModal, setShowAddInvoiceModal] = useState(false);
  const [showAddTicketModal, setShowAddTicketModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [unitFilter, setUnitFilter] = useState("الكل");
  const [invoiceFilter, setInvoiceFilter] = useState("الكل");

  const [newUserForm, setNewUserForm] = useState({
    name: "",
    roleTitle: "موظف تشغيل",
    badge: "Staff",
    password: "",
    permissions: {
      canViewBilling: true,
      canManageBilling: false,
      canManageUnits: true,
      canManageTickets: true,
      canManageAnnouncements: false,
      canManageSettings: false,
      canDelete: false,
      canManageUsers: false,
    },
  });

  const initialFloor = DEFAULT_MALL_CONFIG.floors[0];
  const [newUnit, setNewUnit] = useState({
    id: initialFloor?.code ? `${initialFloor.code}-` : "",
    tenant: "",
    ownershipType: "مستأجر",
    isSubleased: false,
    subtenantName: "",
    subleaseRent: "",
    subleaseExpireDate: "",
    type: "تجاري",
    area: "",
    rent: "",
    expireDate: "",
    floor: initialFloor?.name || "الدور الأرضي",
    phone: "",
    portalPassword: "",
    maintenanceDeposit: "10000",
  });

  const [newInvoice, setNewInvoice] = useState({
    unitId: "",
    amount: "",
    type: "إيجار شهري",
    dueDate: "2026-12-05",
    status: "قيد الانتظار",
  });

  const [newTicket, setNewTicket] = useState({
    unitId: "",
    title: "",
    priority: "متوسط",
    category: "تكييف",
    assignedTo: "بانتظار توجيه مسؤول الصيانة",
  });

  const [newAnnouncement, setNewAnnouncement] = useState({
    title: "",
    content: "",
    priority: "عادي",
    target: "جميع المستأجرين",
  });

  const mallCode = activeMall?.mall_code || "";
  const displayMallName = mallConfig?.mallName || activeMall?.mall_name || "";
  const withMall = useCallback((row) => ({ ...row, mall_code: mallCode }), [mallCode]);
  const byMall = useCallback((query) => query.eq("mall_code", mallCode), [mallCode]);

  const applyMall = useCallback((mallObj) => {
    setActiveMall(mallObj);
    setMallError("");
    if (typeof window !== "undefined") {
      sessionStorage.setItem("mms_active_mall", JSON.stringify(mallObj));
    }
  }, []);

  const loadAvailableMalls = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from("malls")
      .select("mall_code, mall_name, is_active")
      .order("mall_code", { ascending: true });

    if (!error && Array.isArray(data)) {
      const activeList = data.filter((m) => m.is_active !== false);
      setAvailableMalls(activeList);
    }
  }, []);

  const verifyMall = useCallback(
    async (rawCode) => {
      const code = (rawCode ?? mallInput).trim().toUpperCase();
      if (!code) {
        setMallError("يرجى إدخال كود المول.");
        return;
      }
      setCheckingMall(true);
      setMallError("");

      if (!supabase) {
        setMallError("تعذر الاتصال بقاعدة البيانات.");
        setCheckingMall(false);
        return;
      }

      const { data, error } = await supabase
        .from("malls")
        .select("*")
        .eq("mall_code", code)
        .maybeSingle();

      if (error || !data) {
        setMallError("كود المول غير صحيح أو غير مسجل.");
      } else if (data.is_active === false) {
        setMallError("هذا المول غير مفعل حالياً.");
      } else {
        applyMall({ mall_code: data.mall_code, mall_name: data.mall_name });
      }
      setCheckingMall(false);
    },
    [mallInput, applyMall]
  );

  useEffect(() => {
    loadAvailableMalls();
  }, [loadAvailableMalls]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedUser = localStorage.getItem("mms_logged_user") || "";
      const savedTab = localStorage.getItem("mms_active_tab") || "overview";
      const urlMall = new URLSearchParams(window.location.search).get("mall");
      let savedMall = null;
      try {
        savedMall = JSON.parse(sessionStorage.getItem("mms_active_mall") || "null");
      } catch {}

      if (urlMall) {
        const clean = urlMall.trim().toUpperCase();
        if (savedMall?.mall_code === clean) {
          setActiveMall(savedMall);
        } else {
          verifyMall(clean);
        }
      } else if (savedMall?.mall_code) {
        setActiveMall(savedMall);
      }

      setLoggedInUserId(savedUser);
      if (savedUser) {
        setRoleChoice("admin");
      }
      setActiveTab(
        savedTab === "billing" ? "accounts" : savedTab === "users" ? "settings" : savedTab
      );
    }
    setAuthReady(true);
  }, [verifyMall]);

  const currentUser = useMemo(
    () => users.find((u) => u.id === loggedInUserId) || null,
    [users, loggedInUserId]
  );

  const loadFromSupabase = useCallback(
    async (syncOnlyOperational = false) => {
      if (!supabase || !activeMall) return;

      if (syncOnlyOperational) {
        const [uRes, iRes, tRes, eRes, aRes] = await Promise.all([
          byMall(supabase.from("units").select("*")),
          byMall(supabase.from("invoices").select("*")),
          byMall(supabase.from("tickets").select("*")),
          byMall(supabase.from("expenses").select("*")).order("id", { ascending: false }),
          byMall(supabase.from("announcements").select("*")).order("id", { ascending: false }),
        ]);

        if (!uRes.error && uRes.data) setUnits(uRes.data.map(mapUnitFromDb));
        if (!iRes.error && iRes.data) setInvoices(iRes.data.map(mapInvoiceFromDb));
        if (!tRes.error && tRes.data) setTickets(tRes.data.map(mapTicketFromDb));
        if (!eRes.error && eRes.data) setExpenses(eRes.data.map(mapExpenseFromDb));
        if (!aRes.error && aRes.data) setAnnouncements(aRes.data);
        return;
      }

      const [sRes, uRes, iRes, tRes, aRes, usrRes, eRes] = await Promise.all([
        byMall(supabase.from("mall_settings").select("*")).maybeSingle(),
        byMall(supabase.from("units").select("*")),
        byMall(supabase.from("invoices").select("*")),
        byMall(supabase.from("tickets").select("*")),
        byMall(supabase.from("announcements").select("*")).order("id", { ascending: false }),
        byMall(supabase.from("portal_users").select("*")),
        byMall(supabase.from("expenses").select("*")).order("id", { ascending: false }),
      ]);

      if (uRes.error || iRes.error || tRes.error || aRes.error) {
        setNoticeMessage("تعذر قراءة بعض جداول Supabase؛ تأكد من إنشاء الجداول والصلاحيات.");
        return;
      }

      setDbConnected(true);

      const resolvedMallName = (sRes.data?.mall_name || "").trim() || activeMall.mall_name;
      if (resolvedMallName && resolvedMallName !== activeMall.mall_name) {
        const syncedMall = { ...activeMall, mall_name: resolvedMallName };
        setActiveMall(syncedMall);
        if (typeof window !== "undefined") {
          sessionStorage.setItem("mms_active_mall", JSON.stringify(syncedMall));
        }
      }

      if (!sRes.error && Array.isArray(sRes.data?.floors)) {
        const normalizedFloors = sRes.data.floors.map((f, idx) => ({
          ...f,
          code: (f.code || `F${idx + 1}`).trim(),
        }));
        const loadedConfig = {
          mallName: resolvedMallName,
          floors: normalizedFloors,
        };
        setMallConfig(loadedConfig);
        setDraftConfig(loadedConfig);
        if (normalizedFloors[0]) {
          setNewUnit((prev) => ({
            ...prev,
            floor: prev.floor || normalizedFloors[0].name,
            id: prev.id || (normalizedFloors[0].code ? `${normalizedFloors[0].code}-` : ""),
          }));
        }
      } else {
        setMallConfig((prev) => ({ ...prev, mallName: resolvedMallName }));
        setDraftConfig((prev) => ({ ...prev, mallName: resolvedMallName }));
      }

      if (!usrRes.error && Array.isArray(usrRes.data) && usrRes.data.length > 0) {
        const mapped = usrRes.data.map(mapUserFromDb);
        setUsers(mapped);
        setSelectedUserId((prev) => (mapped.some((m) => m.id === prev) ? prev : mapped[0].id));
      } else {
        setUsers([]);
        setSelectedUserId("");
      }

      setUnits(uRes.data ? uRes.data.map(mapUnitFromDb) : []);
      setInvoices(iRes.data ? iRes.data.map(mapInvoiceFromDb) : []);
      setTickets(tRes.data ? tRes.data.map(mapTicketFromDb) : []);
      setAnnouncements(aRes.data || []);
      setExpenses(eRes?.data ? eRes.data.map(mapExpenseFromDb) : []);
    },
    [activeMall, byMall]
  );

  const handleRefreshDashboard = useCallback(async () => {
    setIsRefreshing(true);
    await loadFromSupabase(true);
    setIsRefreshing(false);
  }, [loadFromSupabase]);

  const handleSelectTab = useCallback(
    (tabName) => {
      setActiveTab(tabName);
      setSearchQuery("");
      if (typeof window !== "undefined") {
        localStorage.setItem("mms_active_tab", tabName);
      }
      if (tabName !== "units") setUnitFilter("الكل");
      if (tabName !== "accounts") setInvoiceFilter("الكل");
      loadFromSupabase(true);
    },
    [loadFromSupabase]
  );

  useEffect(() => {
    if (activeMall) {
      loadFromSupabase(false);
    }
  }, [loadFromSupabase, activeMall]);

  const handleChangeOwnPassword = async (oldPassword, newPassword) => {
    if (!currentUser || currentUser.password !== oldPassword) return false;
    setUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, password: newPassword } : u))
    );
    if (supabase) {
      await byMall(
        supabase.from("portal_users").update({ password: newPassword }).eq("id", currentUser.id)
      );
    }
    return true;
  };

  const handleChangeUserPassword = async (userId, newPassword) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, password: newPassword } : u))
    );
    if (supabase) {
      await byMall(
        supabase.from("portal_users").update({ password: newPassword }).eq("id", userId)
      );
    }
    setNoticeMessage("تم تحديث كلمة المرور للمستخدم بنجاح.");
  };

  const handleFloorSelectionInAddUnit = (floorName) => {
    const matchedFloor = mallConfig.floors.find((f) => f.name === floorName);
    const nextCode = (matchedFloor?.code || "").trim();
    const existingCodes = mallConfig.floors.map((f) => (f.code || "").trim()).filter(Boolean);
    setNewUnit((prev) => {
      const currentId = prev.id.trim();
      const isEmptyOrJustPrefix =
        !currentId || existingCodes.some((c) => currentId === c || currentId === `${c}-`);
      return {
        ...prev,
        floor: floorName,
        id: isEmptyOrJustPrefix ? (nextCode ? `${nextCode}-` : "") : prev.id,
      };
    });
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    const target = users.find((u) => u.id === selectedUserId);
    if (!target || String(target.password || "") !== loginPasswordInput) {
      setLoginError("كلمة المرور غير صحيحة لهذا المستخدم.");
      return;
    }
    setLoginError("");
    setLoginPasswordInput("");
    setSearchQuery("");
    setActiveTab("overview");
    setLoggedInUserId(target.id);
    if (typeof window !== "undefined") {
      localStorage.setItem("mms_logged_user", target.id);
      localStorage.setItem("mms_active_tab", "overview");
    }
    loadFromSupabase(true);
  };

  const handleLogoutUser = () => {
    setLoggedInUserId("");
    setLoginPasswordInput("");
    setLoginError("");
    setSearchQuery("");
    setActiveTab("overview");
    if (typeof window !== "undefined") {
      localStorage.removeItem("mms_logged_user");
      localStorage.removeItem("mms_active_tab");
    }
  };

  const handleResetMall = () => {
    handleLogoutUser();
    setActiveMall(null);
    setRoleChoice(null);
    setMallInput("");
    setMallError("");
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("mms_active_mall");
    }
    loadAvailableMalls();
  };

  const handleAddExpense = async (expenseData) => {
    const newRecord = {
      id: `EXP-${Date.now().toString().slice(-6)}`,
      ...expenseData,
    };
    setExpenses((prev) => [newRecord, ...prev]);
    if (supabase) {
      const { error } = await supabase.from("expenses").upsert(withMall(mapExpenseToDb(newRecord)));
      if (error) {
        setNoticeMessage(`تم تسجيل المصروف محلياً لكن فشل الحفظ في Supabase: ${error.message}`);
        return true;
      }
    }
    setNoticeMessage(
      `تم تسجيل المصروف "${newRecord.title}" بقيمة ${Number(newRecord.amount).toLocaleString()} ج.م.`
    );
    return true;
  };

  const handleUpdateExpense = async (expenseId, patchData) => {
    const existing = expenses.find((e) => e.id === expenseId);
    if (!existing) return false;
    const updatedRecord = {
      ...existing,
      ...patchData,
      id: existing.id,
      date: existing.date || new Date().toISOString().split("T")[0],
    };
    setExpenses((prev) => prev.map((e) => (e.id === expenseId ? updatedRecord : e)));
    if (supabase) {
      const { error } = await byMall(
        supabase.from("expenses").update(withMall(mapExpenseToDb(updatedRecord))).eq("id", expenseId)
      );
      if (error) {
        setNoticeMessage(
          `تم تعديل طلب الصرف محلياً لكن فشل التحديث في Supabase: ${error.message}`
        );
        return true;
      }
    }
    setNoticeMessage(`تم تحديث طلب الصرف ${expenseId} بنجاح.`);
    return true;
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUserForm.name.trim() || !newUserForm.password.trim()) return;
    const created = {
      id: `USR-${Math.floor(1000 + Math.random() * 8999)}`,
      name: newUserForm.name.trim(),
      roleTitle: newUserForm.roleTitle.trim() || "مستخدم",
      badge: newUserForm.badge.trim() || "Custom Role",
      password: newUserForm.password.trim(),
      permissions: { ...newUserForm.permissions },
    };
    setUsers((prev) => [...prev, created]);
    if (supabase) {
      const { error } = await supabase.from("portal_users").insert(
        withMall({
          id: created.id,
          name: created.name,
          role_title: created.roleTitle,
          badge: created.badge,
          password: created.password,
          permissions: created.permissions,
        })
      );
      setNoticeMessage(
        error
          ? `تم إنشاء المستخدم محلياً لكن فشل الحفظ في Supabase: ${error.message}`
          : `تم إنشاء المستخدم "${created.name}" وحفظ صلاحياته.`
      );
    }
    setNewUserForm({
      name: "",
      roleTitle: "موظف تشغيل",
      badge: "Staff",
      password: "",
      permissions: {
        canViewBilling: true,
        canManageBilling: false,
        canManageUnits: true,
        canManageTickets: true,
        canManageAnnouncements: false,
        canManageSettings: false,
        canDelete: false,
        canManageUsers: false,
      },
    });
  };

  const handleToggleUserPermission = async (userId, permKey) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const nextPerms = { ...target.permissions, [permKey]: !target.permissions[permKey] };
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, permissions: nextPerms } : u)));
    if (supabase) {
      await byMall(
        supabase.from("portal_users").update({ permissions: nextPerms }).eq("id", userId)
      );
    }
  };

  const totalConfiguredUnits = useMemo(() => {
    const sum = mallConfig.floors.reduce((acc, f) => acc + (Number(f.unitsCount) || 0), 0);
    return sum > 0 ? sum : 120;
  }, [mallConfig]);

  const dynamicKpis = useMemo(() => {
    const occupiedCount = units.length;
    const occupancyRate =
      totalConfiguredUnits > 0 ? ((occupiedCount / totalConfiguredUnits) * 100).toFixed(1) : 0;
    const totalBilled = invoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
    const totalCollected = invoices.reduce((sum, inv) => sum + getInvoiceBreakdown(inv).paid, 0);
    const totalPending = invoices.reduce((sum, inv) => sum + getInvoiceBreakdown(inv).remaining, 0);
    const openTicketsCount = tickets.filter((t) => t.status !== "resolved").length;
    const expiringLeasesCount = units.filter(
      (u) =>
        u.status.includes("تنبيه") ||
        (u.ownershipType === "مستأجر" && u.expireDate && u.expireDate.startsWith("2026-12")) ||
        (u.ownershipType === "مالك" &&
          u.isSubleased &&
          u.subleaseExpireDate &&
          u.subleaseExpireDate.startsWith("2026-12"))
    ).length;

    return {
      occupiedCount,
      occupancyRate,
      totalBilled,
      totalCollected,
      totalPending,
      openTicketsCount,
      expiringLeasesCount,
    };
  }, [units, invoices, tickets, totalConfiguredUnits]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const cleanedFloors = draftConfig.floors.map((f, idx) => ({
      ...f,
      code: (f.code || `F${idx + 1}`).trim(),
      name: f.name.trim() || `دور ${idx + 1}`,
      unitsCount: Math.max(0, Number(f.unitsCount) || 0),
    }));
    const updatedMallName = draftConfig.mallName.trim() || activeMall.mall_name;
    const updatedConfig = {
      mallName: updatedMallName,
      floors: cleanedFloors,
    };
    setMallConfig(updatedConfig);
    setDraftConfig(updatedConfig);
    applyMall({ ...activeMall, mall_name: updatedMallName });

    if (supabase) {
      const [{ error: settingsErr }, { error: mallErr }] = await Promise.all([
        supabase.from("mall_settings").upsert(
          {
            mall_code: mallCode,
            mall_name: updatedConfig.mallName,
            floors: updatedConfig.floors,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "mall_code" }
        ),
        supabase.from("malls").update({ mall_name: updatedConfig.mallName }).eq("mall_code", mallCode),
      ]);

      const errMsg = settingsErr?.message || mallErr?.message;
      setNoticeMessage(
        errMsg
          ? `تم تحديث اسم المول محلياً لكن فشل حفظه بالكامل في قاعدة البيانات: ${errMsg}`
          : "تم حفظ إعدادات المول وتحديث اسم المول وأكواد وأسماء الأدوار بنجاح."
      );
      loadAvailableMalls();
    } else {
      setNoticeMessage("تم تحديث إعدادات المول وأكواد الأدوار.");
    }
  };

  const handleAddFloorRow = () => {
    const nextIndex = draftConfig.floors.length + 1;
    setDraftConfig((prev) => ({
      ...prev,
      floors: [
        ...prev.floors,
        {
          id: `floor-${Date.now()}`,
          code: `F${nextIndex}`,
          name: `دور جديد ${nextIndex}`,
          category: "إداري",
          unitsCount: 20,
          notes: "",
        },
      ],
    }));
  };

  const handleAddUnit = async (e) => {
    e.preventDefault();
    if (!newUnit.id.trim() || !newUnit.tenant.trim()) return;
    const isOwner = newUnit.ownershipType === "مالك";
    const isSubleased = isOwner ? Boolean(newUnit.isSubleased) : false;

    const unitRecord = {
      ...newUnit,
      id: newUnit.id.trim(),
      tenant: newUnit.tenant.trim(),
      ownershipType: isOwner ? "مالك" : "مستأجر",
      isSubleased,
      subtenantName: isSubleased ? newUnit.subtenantName.trim() : "",
      subleaseRent: isSubleased ? Number(newUnit.subleaseRent) || 0 : 0,
      subleaseExpireDate: isSubleased ? newUnit.subleaseExpireDate : "",
      rent: isOwner ? 0 : Number(newUnit.rent) || 0,
      expireDate: isOwner ? "" : newUnit.expireDate,
      status: isOwner ? (isSubleased ? "مؤجرة للغير" : "مملوكة للمالك") : "نشط",
      portalPassword: newUnit.portalPassword.trim() || "1234",
      contractHistory: [],
      maintenanceDeposit: Number(newUnit.maintenanceDeposit) || 0,
    };

    setUnits((prev) => [...prev, unitRecord]);
    if (supabase) {
      const { error } = await supabase.from("units").upsert(withMall(mapUnitToDb(unitRecord)));
      setNoticeMessage(
        error
          ? `تمت الإضافة محلياً لكن حدث خطأ في حفظ قاعدة البيانات: ${error.message}`
          : `تم حفظ الوحدة ${unitRecord.id} (${unitRecord.ownershipType}) بنجاح.`
      );
    }

    const firstFloor = mallConfig.floors[0];
    setNewUnit({
      id: firstFloor?.code ? `${firstFloor.code}-` : "",
      tenant: "",
      ownershipType: "مستأجر",
      isSubleased: false,
      subtenantName: "",
      subleaseRent: "",
      subleaseExpireDate: "",
      type: "تجاري",
      area: "",
      rent: "",
      expireDate: "",
      floor: firstFloor?.name || "الدور الأرضي",
      phone: "",
      portalPassword: "",
      maintenanceDeposit: "10000",
    });
    setShowAddUnitModal(false);
  };

  const openEditUnitModal = (unit) => {
    setEditingUnitOriginalId(unit.id);
    setEditUnitForm({
      id: unit.id,
      tenant: unit.tenant || "",
      ownershipType: unit.ownershipType || "مستأجر",
      isSubleased: Boolean(unit.isSubleased),
      subtenantName: unit.subtenantName || "",
      subleaseRent: unit.subleaseRent ? String(unit.subleaseRent) : "",
      subleaseExpireDate: unit.subleaseExpireDate || "",
      type: unit.type || "تجاري",
      area: unit.area || "",
      rent: unit.rent ? String(unit.rent) : "",
      expireDate: unit.expireDate || "",
      floor: unit.floor || mallConfig.floors[0]?.name || "الدور الأرضي",
      phone: unit.phone || "",
      portalPassword: unit.portalPassword || "1234",
      status: unit.status || "نشط",
      maintenanceDeposit:
        unit.maintenanceDeposit !== undefined ? String(unit.maintenanceDeposit) : "0",
      contractHistory: Array.isArray(unit.contractHistory) ? unit.contractHistory : [],
      archiveCurrentContract: false,
      archiveReason: "انتهاء العقد / تغيير المشغل",
    });
  };

  const handleSaveEditedUnit = async (e) => {
    e.preventDefault();
    if (!editUnitForm || !editingUnitOriginalId || !editUnitForm.id.trim() || !editUnitForm.tenant.trim())
      return;

    const newId = editUnitForm.id.trim();
    const isOwner = editUnitForm.ownershipType === "مالك";
    const isSubleased = isOwner ? Boolean(editUnitForm.isSubleased) : false;
    const previousUnit = units.find((u) => u.id === editingUnitOriginalId);

    let nextHistory = Array.isArray(editUnitForm.contractHistory)
      ? [...editUnitForm.contractHistory]
      : [];
    if (editUnitForm.archiveCurrentContract && previousUnit) {
      const today = new Date().toISOString().split("T")[0];
      const historyEntry = {
        id: `HIST-${Date.now()}`,
        partyName:
          previousUnit.ownershipType === "مالك" &&
          previousUnit.isSubleased &&
          previousUnit.subtenantName
            ? `${previousUnit.tenant} (مؤجر لـ: ${previousUnit.subtenantName})`
            : previousUnit.tenant,
        ownershipType: previousUnit.ownershipType,
        amount:
          previousUnit.ownershipType === "مالك"
            ? Number(previousUnit.subleaseRent || 0)
            : Number(previousUnit.rent || 0),
        endDate: previousUnit.expireDate || previousUnit.subleaseExpireDate || today,
        archivedAt: today,
        reason: editUnitForm.archiveReason || "إنهاء / أرشفة العقد السابق",
      };
      nextHistory = [historyEntry, ...nextHistory];
      if (supabase) {
        await supabase.from("unit_contract_history").upsert(
          withMall({
            id: historyEntry.id,
            unit_id: newId,
            party_name: historyEntry.partyName,
            ownership_type: historyEntry.ownershipType,
            amount: historyEntry.amount,
            start_date: "",
            end_date: historyEntry.endDate,
            archived_at: historyEntry.archivedAt,
            reason: historyEntry.reason,
          })
        );
      }
    }

    const nextStatus = isOwner
      ? isSubleased
        ? "مؤجرة للغير"
        : "مملوكة للمالك"
      : editUnitForm.status && !["مملوكة للمالك", "مؤجرة للغير"].includes(editUnitForm.status)
        ? editUnitForm.status
        : "نشط";

    const updatedRecord = {
      id: newId,
      tenant: editUnitForm.tenant.trim(),
      ownershipType: isOwner ? "مالك" : "مستأجر",
      isSubleased,
      subtenantName: isSubleased ? editUnitForm.subtenantName.trim() : "",
      subleaseRent: isSubleased ? Number(editUnitForm.subleaseRent) || 0 : 0,
      subleaseExpireDate: isSubleased ? editUnitForm.subleaseExpireDate : "",
      type: editUnitForm.type,
      area: editUnitForm.area.trim(),
      rent: isOwner ? 0 : Number(editUnitForm.rent) || 0,
      expireDate: isOwner ? "" : editUnitForm.expireDate,
      floor: editUnitForm.floor,
      phone: editUnitForm.phone.trim(),
      portalPassword: editUnitForm.portalPassword.trim() || "1234",
      status: nextStatus,
      maintenanceDeposit: Number(editUnitForm.maintenanceDeposit) || 0,
      contractHistory: nextHistory,
    };

    setUnits((prev) => prev.map((u) => (u.id === editingUnitOriginalId ? updatedRecord : u)));
    if (supabase) {
      const { error: upsertErr } = await supabase
        .from("units")
        .upsert(withMall(mapUnitToDb(updatedRecord)));
      if (upsertErr) {
        setNoticeMessage(`تم التعديل محلياً لكن فشل الحفظ في قاعدة البيانات: ${upsertErr.message}`);
      } else {
        if (newId !== editingUnitOriginalId) {
          await byMall(supabase.from("units").delete().eq("id", editingUnitOriginalId));
        }
        setNoticeMessage(`تم تحديث بيانات الوحدة ${updatedRecord.id} بنجاح.`);
      }
    }
    setEditingUnitOriginalId(null);
    setEditUnitForm(null);
  };

  const handleRequestDeleteUnit = (unit) => {
    const unpaidInvoices = invoices.filter(
      (inv) => inv.unitId === unit.id && getInvoiceBreakdown(inv).remaining > 0
    );
    const openOrUnpaidTickets = tickets.filter(
      (t) =>
        t.unitId === unit.id &&
        (t.status !== "resolved" || (t.billingType === "خارج العقد" && !t.invoiceIssued))
    );
    if (unpaidInvoices.length > 0 || openOrUnpaidTickets.length > 0) {
      setNoticeMessage(
        `لا يمكن حذف الوحدة ${unit.id} لوجود مطالبات غير محصلة أو بلاغات صيانة معلقة؛ يجب تسويتها أو إغلاقها أولاً.`
      );
      return;
    }
    setDeleteTarget({ kind: "unit", id: unit.id, label: `الوحدة ${unit.id} (${unit.tenant})` });
  };

  const handleAddInvoice = async (e) => {
    e.preventDefault();
    const amountNum = Number(newInvoice.amount);
    if (!newInvoice.unitId || !amountNum || amountNum <= 0) return;

    const matchedUnit = units.find((u) => u.id === newInvoice.unitId);
    const invoiceId = `INV-2026-${String(invoices.length + 1).padStart(3, "0")}-${Math.floor(
      10 + Math.random() * 89
    )}`;
    const today = new Date().toISOString().split("T")[0];

    const invoiceRecord = {
      id: invoiceId,
      unitId: newInvoice.unitId,
      tenant: matchedUnit ? matchedUnit.tenant : `وحدة ${newInvoice.unitId}`,
      amount: amountNum,
      paidAmount: newInvoice.status === "مدفوع" ? amountNum : 0,
      type: newInvoice.type.trim() || "إيجار شهري",
      dueDate: newInvoice.dueDate || today,
      status: newInvoice.status,
      paymentDate: newInvoice.status === "مدفوع" ? today : "-",
    };

    setInvoices((prev) => [invoiceRecord, ...prev]);
    if (supabase) {
      await supabase.from("invoices").upsert(withMall(mapInvoiceToDb(invoiceRecord)));
    }

    setNewInvoice({
      unitId: units[0]?.id || "",
      amount: "",
      type: "إيجار شهري",
      dueDate: "2026-12-05",
      status: "قيد الانتظار",
    });
    setShowAddInvoiceModal(false);
  };

  const handlePayInvoice = async (invoiceId, paymentAmount) => {
    const target = invoices.find((inv) => inv.id === invoiceId);
    if (!target) return;

    const info = getInvoiceBreakdown(target);
    const requested = Number(paymentAmount);
    const delta =
      Number.isFinite(requested) && requested > 0
        ? Math.min(info.remaining, requested)
        : info.remaining;
    if (delta <= 0) return;

    const nextPaid = info.paid + delta;
    const nextRemaining = Math.max(0, info.total - nextPaid);
    const nextStatus = nextRemaining === 0 ? "مدفوع" : "سداد جزئي";
    const today = new Date().toISOString().split("T")[0];
    const updatedInvoice = {
      ...target,
      paidAmount: nextPaid,
      status: nextStatus,
      paymentDate: today,
    };

    setInvoices((prev) => prev.map((inv) => (inv.id === invoiceId ? updatedInvoice : inv)));
    if (supabase) {
      const { error } = await byMall(
        supabase
          .from("invoices")
          .update({ paid_amount: nextPaid, status: nextStatus, payment_date: today })
          .eq("id", invoiceId)
      );
      if (error) {
        await byMall(
          supabase
            .from("invoices")
            .update({ status: nextStatus, payment_date: today })
            .eq("id", invoiceId)
        );
      }
    }
    setNoticeMessage(
      nextRemaining > 0
        ? `تم تحصيل ${delta.toLocaleString()} ج.م كسداد جزئي للمطالبة ${invoiceId}، ومتبقي مديونية ${nextRemaining.toLocaleString()} ج.م.`
        : `تم تحصيل ${delta.toLocaleString()} ج.م وتسوية المطالبة ${invoiceId} بالكامل في الخزينة.`
    );
  };

  const handleAddTicket = async (e) => {
    e.preventDefault();
    if (!newTicket.unitId || !newTicket.title.trim()) return;
    const ticketRecord = {
      id: `TCK-${Math.floor(200 + Math.random() * 799)}`,
      unitId: newTicket.unitId,
      title: newTicket.title.trim(),
      priority: newTicket.priority,
      status: "new",
      category: newTicket.category,
      date: "الآن",
      assignedTo: newTicket.assignedTo.trim() || "بانتظار توجيه مسؤول الصيانة",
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
      await supabase.from("tickets").upsert(withMall(mapTicketToDb(ticketRecord)));
    }
    setNewTicket({
      unitId: units[0]?.id || "",
      title: "",
      priority: "متوسط",
      category: "تكييف",
      assignedTo: "بانتظار توجيه مسؤول الصيانة",
    });
    setShowAddTicketModal(false);
  };

  const handleEvaluateTicket = async (ticketId, { billingType, serviceFee, assignedTo }) => {
    const isInside = billingType === "داخل العقد";
    const feeNum = Math.max(0, Number(serviceFee) || 0);
    if (!isInside && feeNum <= 0) {
      setNoticeMessage(`يرجى إدخال مبلغ الصيانة خارج العقد للبلاغ ${ticketId}.`);
      return;
    }
    const patch = {
      billingType,
      serviceFee: feeNum,
      assignedTo: assignedTo?.trim() || (isInside ? "فني الصيانة" : "بانتظار موافقة العميل"),
      depositCovered: isInside,
      approvalStatus: isInside ? "داخل العقد (تحصيل من جهة الوديعة)" : "بانتظار موافقة العميل",
      paymentStatus: isInside
        ? feeNum > 0
          ? `بانتظار تحصيل ${feeNum.toLocaleString()} ج.م من جهة الوديعة`
          : "داخل العقد (لا يُحصّل من العميل)"
        : "بانتظار الموافقة",
    };
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, ...patch } : t)));
    if (supabase) {
      await byMall(
        supabase
          .from("tickets")
          .update({
            billing_type: patch.billingType,
            service_fee: patch.serviceFee,
            assigned_to: patch.assignedTo,
            deposit_covered: patch.depositCovered,
            approval_status: patch.approvalStatus,
            payment_status: patch.paymentStatus,
          })
          .eq("id", ticketId)
      );
    }
  };

  const handleClientApproveTicket = async (ticketId) => {
    const target = tickets.find((t) => t.id === ticketId);
    if (!target) return;
    const patch = {
      approvalStatus: "موافق عليه",
      paymentStatus: "بانتظار إتمام الإصلاح وإصدار المطالبة",
      status: "in_progress",
      assignedTo:
        target.assignedTo && !target.assignedTo.includes("بانتظار")
          ? target.assignedTo
          : "فني الصيانة (تم التوجيه بعد الموافقة)",
    };
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, ...patch } : t)));
    if (supabase) {
      await byMall(
        supabase
          .from("tickets")
          .update({
            approval_status: patch.approvalStatus,
            payment_status: patch.paymentStatus,
            status: patch.status,
            assigned_to: patch.assignedTo,
          })
          .eq("id", ticketId)
      );
    }
  };

  const handleResolveAndIssueInvoice = async (ticketId) => {
    const ticket = tickets.find((t) => t.id === ticketId);
    if (!ticket || ticket.billingType === "غير محدد") {
      setNoticeMessage(`يجب أولاً تحديد هل البلاغ ${ticketId} داخل العقد أم خارجه.`);
      return;
    }
    if (ticket.billingType === "خارج العقد" && ticket.approvalStatus !== "موافق عليه") {
      setNoticeMessage(`يلزم موافقة العميل قبل إغلاق البلاغ ${ticketId} أو إصدار مطالبته.`);
      return;
    }

    let issuedInvoiceId = ticket.invoiceId || null;
    const feeNum = Number(ticket.serviceFee) || 0;
    const today = new Date().toISOString().split("T")[0];

    if (feeNum > 0 && !ticket.invoiceIssued) {
      const matchedUnit = units.find((u) => u.id === ticket.unitId);
      const isOut = ticket.billingType === "خارج العقد";
      issuedInvoiceId = `${isOut ? "INV-MNT" : "INV-DEP"}-${ticket.id}-${Math.floor(
        10 + Math.random() * 89
      )}`;
      const partyName = isOut
        ? matchedUnit?.ownershipType === "مالك" &&
          matchedUnit?.isSubleased &&
          matchedUnit?.subtenantName
          ? `${matchedUnit.subtenantName} (وحدة ${ticket.unitId} - مالك: ${matchedUnit.tenant})`
          : matchedUnit?.tenant || `وحدة ${ticket.unitId}`
        : `الجهة المسؤولة عن وديعة الصيانة (وحدة ${ticket.unitId})`;

      const newInv = {
        id: issuedInvoiceId,
        unitId: ticket.unitId,
        tenant: partyName,
        amount: feeNum,
        paidAmount: 0,
        type: isOut
          ? `صيانة خارج العقد (${ticket.title} - ${ticket.id})`
          : `صيانة داخل العقد - مصنعيات وقطع غيار (${ticket.title} - ${ticket.id})`,
        dueDate: today,
        status: "قيد الانتظار",
        paymentDate: "-",
      };
      setInvoices((prev) => [newInv, ...prev]);
      if (supabase) {
        await supabase.from("invoices").upsert(withMall(mapInvoiceToDb(newInv)));
      }
    }

    const updatedTicket = {
      ...ticket,
      status: "resolved",
      invoiceIssued: feeNum > 0 ? true : ticket.invoiceIssued,
      invoiceId: issuedInvoiceId,
      paymentStatus:
        ticket.billingType === "داخل العقد"
          ? feeNum > 0
            ? `مطالبة على جهة الوديعة (${issuedInvoiceId || ""})`
            : "داخل العقد (بدون تكلفة إضافية)"
          : "مطالبة قائمة بانتظار التحصيل",
    };

    setTickets((prev) => prev.map((t) => (t.id === ticketId ? updatedTicket : t)));
    if (supabase) {
      await byMall(
        supabase
          .from("tickets")
          .update({
            status: updatedTicket.status,
            invoice_issued: updatedTicket.invoiceIssued,
            invoice_id: updatedTicket.invoiceId,
            payment_status: updatedTicket.paymentStatus,
          })
          .eq("id", ticketId)
      );
    }
  };

  const handleAddAnnouncement = async (e) => {
    e.preventDefault();
    if (!newAnnouncement.title.trim() || !newAnnouncement.content.trim()) return;
    const record = {
      id: Date.now(),
      ...newAnnouncement,
      date: new Date().toISOString().split("T")[0],
    };
    setAnnouncements((prev) => [record, ...prev]);
    if (supabase) {
      await supabase.from("announcements").insert(withMall(record));
    }
    setNewAnnouncement({ title: "", content: "", priority: "عادي", target: "جميع المستأجرين" });
    setShowAnnouncementModal(false);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const { kind, id } = deleteTarget;
    setDeleteTarget(null);

    const setters = {
      unit: setUnits,
      invoice: setInvoices,
      ticket: setTickets,
      announcement: setAnnouncements,
      user: setUsers,
      expense: setExpenses,
    };
    setters[kind]?.((prev) => prev.filter((item) => item.id !== id));

    const tableMap = {
      unit: "units",
      invoice: "invoices",
      ticket: "tickets",
      announcement: "announcements",
      user: "portal_users",
      expense: "expenses",
    };
    if (supabase && tableMap[kind]) {
      await byMall(supabase.from(tableMap[kind]).delete().eq("id", id));
    }
  };

  const moveTicket = async (ticketId, newStatus) => {
    const target = tickets.find((t) => t.id === ticketId);
    if (!target) return;
    if (newStatus === "resolved") return handleResolveAndIssueInvoice(ticketId);
    if (
      newStatus === "in_progress" &&
      target.billingType === "خارج العقد" &&
      target.approvalStatus !== "موافق عليه"
    ) {
      setNoticeMessage(`يرجى تسجيل موافقة العميل أولاً قبل توجيه الفني للبلاغ ${ticketId}.`);
      return;
    }
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, status: newStatus } : t)));
    if (supabase) {
      await byMall(supabase.from("tickets").update({ status: newStatus }).eq("id", ticketId));
    }
  };

  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return units.filter((u) => {
      const matchesSearch =
        !q ||
        u.tenant.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        (u.subtenantName && u.subtenantName.toLowerCase().includes(q));
      if (unitFilter === "الكل") return matchesSearch;
      if (unitFilter === "ملاك") return matchesSearch && u.ownershipType === "مالك";
      if (unitFilter === "مستأجرون") return matchesSearch && u.ownershipType !== "مالك";
      if (unitFilter === "مؤجرة للغير")
        return matchesSearch && u.ownershipType === "مالك" && u.isSubleased;
      if (unitFilter === "تنبيهات") return matchesSearch && u.status.includes("تنبيه");
      return matchesSearch && u.floor === unitFilter;
    });
  }, [units, searchQuery, unitFilter]);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter((i) => {
      const matchesSearch =
        !q ||
        i.tenant.toLowerCase().includes(q) ||
        i.id.toLowerCase().includes(q) ||
        i.unitId.toLowerCase().includes(q);
      return invoiceFilter === "الكل"
        ? matchesSearch
        : matchesSearch && getInvoiceBreakdown(i).statusLabel === invoiceFilter;
    });
  }, [invoices, searchQuery, invoiceFilter]);

  const unitFilterOptions = useMemo(
    () => [
      "الكل",
      "ملاك",
      "مستأجرون",
      "مؤجرة للغير",
      ...mallConfig.floors.map((f) => f.name),
      "تنبيهات",
    ],
    [mallConfig]
  );

  if (!authReady) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#070F1B] text-slate-400 flex items-center justify-center p-4 text-xs font-sans"
      >
        جاري تحميل الجلسة...
      </div>
    );
  }

  if (!activeMall || !roleChoice || !currentUser) {
    const loginOptions = users.length > 0 ? users : INITIAL_USERS;
    const chosenUser = loginOptions.find((u) => u.id === selectedUserId) || loginOptions[0];

    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#070F1B] text-slate-100 flex items-center justify-center p-4 font-sans"
      >
        <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-5 shadow-2xl">
          <div className="flex flex-col items-center border-b border-slate-800 pb-4 gap-2 text-center">
            <BrandLogoBlock compact />
            {activeMall && (
              <div className="inline-flex items-center gap-2 text-xs text-[#00D8F6] font-bold bg-[#070F1B] px-3 py-1 rounded-full border border-slate-800">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{displayMallName}</span>
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#00D8F6]/10 border border-[#00D8F6]/20">
                  {activeMall.mall_code}
                </span>
              </div>
            )}
          </div>

          {!activeMall && (
            <div className="space-y-4 text-xs">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  verifyMall();
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-slate-300 mb-1.5 font-semibold">كود المول</label>
                  <input
                    required
                    type="text"
                    placeholder="مثال: MALL-01"
                    value={mallInput}
                    onChange={(e) => setMallInput(e.target.value)}
                    className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-3 text-slate-100 uppercase text-center font-bold focus:outline-none focus:border-[#00D8F6]"
                  />
                </div>
                {mallError && (
                  <p className="text-rose-400 text-[11px] font-semibold text-center">{mallError}</p>
                )}
                <button
                  type="submit"
                  disabled={checkingMall}
                  className="w-full bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold py-2.5 rounded-xl hover:brightness-110 transition"
                >
                  {checkingMall ? "جاري التحقق..." : "تأكيد المول"}
                </button>
              </form>

              {availableMalls.length > 0 && (
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <p className="text-[11px] text-slate-400 font-semibold">
                    أكواد المولات المتاحة (اضغط للاختيار السريع):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {availableMalls.map((m) => (
                      <button
                        key={m.mall_code}
                        type="button"
                        onClick={() => {
                          setMallInput(m.mall_code);
                          verifyMall(m.mall_code);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#070F1B] hover:bg-[#00D8F6]/10 border border-slate-700 hover:border-[#00D8F6]/50 text-slate-200 flex items-center gap-1.5 transition"
                      >
                        <span className="font-mono font-bold text-[#00D8F6]">{m.mall_code}</span>
                        <span className="text-[11px] text-slate-300">{m.mall_name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeMall && !roleChoice && (
            <div className="space-y-3 text-xs">
              <p className="text-slate-400 text-center font-semibold">
                اختر جهة الدخول (كود المول: <span className="font-mono text-[#00D8F6]">{activeMall.mall_code}</span>):
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRoleChoice("admin")}
                  className="bg-[#070F1B] hover:bg-[#00D8F6]/10 border border-slate-800 hover:border-[#00D8F6]/50 rounded-xl p-4 flex flex-col items-center gap-2 transition"
                >
                  <ShieldCheck className="w-6 h-6 text-[#00D8F6]" />
                  <span className="font-bold text-white">إدارة المول</span>
                </button>
                <Link
                  href={`/portal?mall=${encodeURIComponent(activeMall.mall_code)}`}
                  className="bg-[#070F1B] hover:bg-emerald-500/10 border border-slate-800 hover:border-emerald-500/40 rounded-xl p-4 flex flex-col items-center gap-2 transition"
                >
                  <UserCheck className="w-6 h-6 text-emerald-400" />
                  <span className="font-bold text-white">بوابة الوحدات</span>
                </Link>
              </div>
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={handleResetMall}
                  className="text-slate-400 hover:text-white inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> تغيير المول
                </button>
              </div>
            </div>
          )}

          {activeMall && roleChoice === "admin" && !currentUser && (
            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 mb-1.5 font-semibold">اختيار المستخدم</label>
                <select
                  value={selectedUserId}
                  onChange={(e) => {
                    setSelectedUserId(e.target.value);
                    setLoginError("");
                  }}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-[#00D8F6]"
                >
                  {loginOptions.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} — {u.roleTitle}
                    </option>
                  ))}
                </select>
              </div>

              {chosenUser && (
                <div className="bg-[#070F1B] border border-slate-800 rounded-xl p-3 space-y-1.5">
                  <p className="text-[10px] text-slate-400">صلاحيات الحساب المحدد:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_PERMISSION_KEYS.filter((p) => chosenUser.permissions[p.key]).map((p) => (
                      <span
                        key={p.key}
                        className="px-2 py-0.5 rounded bg-[#00D8F6]/10 text-[#00D8F6] border border-[#00D8F6]/20 text-[10px] font-semibold"
                      >
                        {p.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-slate-300 mb-1.5 font-semibold">كلمة المرور</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    type="password"
                    value={loginPasswordInput}
                    onChange={(e) => setLoginPasswordInput(e.target.value)}
                    className="w-full bg-[#070F1B] border border-slate-700 rounded-xl pr-10 pl-3 py-3 text-slate-100 focus:outline-none focus:border-[#00D8F6]"
                  />
                </div>
              </div>

              {loginError && <p className="text-rose-400 text-[11px] font-semibold">{loginError}</p>}

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold py-2.5 rounded-xl hover:brightness-110 transition"
              >
                دخول إلى لوحة التحكم
              </button>

              <div className="pt-1 flex items-center justify-between text-slate-400">
                <button
                  type="button"
                  onClick={() => setRoleChoice(null)}
                  className="hover:text-white inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> رجوع للاختيار
                </button>
                <button type="button" onClick={handleResetMall} className="hover:text-white">
                  تغيير المول
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  const perms = currentUser.permissions;
  const canOpenSettings = Boolean(perms.canManageSettings || perms.canManageUsers);

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#070F1B] text-slate-100 text-right flex flex-col md:flex-row selection:bg-[#00D8F6] selection:text-slate-950 font-sans"
    >
      <aside className="w-full md:w-72 bg-[#0B192C] border-b md:border-b-0 md:border-l border-slate-800 flex flex-col justify-between shrink-0">
        <div>
          <div className="p-5 border-b border-slate-800/80 bg-gradient-to-r from-[#0B192C] to-[#1E3E62]/30">
            <BrandLogoBlock />
            <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between gap-2 text-xs text-slate-400">
              <span className="flex items-center gap-1.5 text-slate-300 font-semibold truncate">
                <Building2 className="w-3.5 h-3.5 text-[#00D8F6] shrink-0" />
                <span className="truncate">{displayMallName}</span>
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#070F1B] text-[#00D8F6] border border-slate-700/70">
                  {mallCode}
                </span>
                <span
                  className={`w-2.5 h-2.5 rounded-full ${dbConnected ? "bg-emerald-400" : "bg-amber-400"}`}
                  title={dbConnected ? "متصل بقاعدة بيانات Supabase" : "وضع محلي"}
                />
              </div>
            </div>
          </div>

          <nav className="p-4 space-y-1.5">
            <NavItem
              icon={<LayoutDashboard className="w-5 h-5" />}
              label="لوحة التحكم الرئيسية"
              active={activeTab === "overview"}
              onClick={() => handleSelectTab("overview")}
            />
            <NavItem
              icon={<Building2 className="w-5 h-5" />}
              label="الوحدات والملاك والعقود"
              active={activeTab === "units"}
              onClick={() => handleSelectTab("units")}
              badge={units.length}
            />
            {perms.canViewBilling && (
              <NavItem
                icon={<Wallet className="w-5 h-5" />}
                label="الحسابات والخزينة"
                active={activeTab === "accounts"}
                onClick={() => handleSelectTab("accounts")}
                badge={invoices.filter((i) => getInvoiceBreakdown(i).remaining > 0).length}
                badgeColor="bg-amber-500/20 text-amber-400 border-amber-500/30"
              />
            )}
            <NavItem
              icon={<Wrench className="w-5 h-5" />}
              label="مركز الصيانة والخدمات"
              active={activeTab === "maintenance"}
              onClick={() => handleSelectTab("maintenance")}
              badge={dynamicKpis.openTicketsCount}
              badgeColor="bg-amber-500/20 text-amber-400 border-amber-500/30"
            />
            <NavItem
              icon={<BellRing className="w-5 h-5" />}
              label="التنبيهات والإعلانات"
              active={activeTab === "announcements"}
              onClick={() => handleSelectTab("announcements")}
            />
            {canOpenSettings && (
              <NavItem
                icon={<Settings className="w-5 h-5" />}
                label="الإعدادات"
                active={activeTab === "settings"}
                onClick={() => handleSelectTab("settings")}
              />
            )}
          </nav>

          <div className="px-4 pb-4 space-y-2">
            <Link
              href={`/portal?mall=${encodeURIComponent(mallCode)}`}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold bg-[#070F1B] hover:bg-slate-800 text-[#00D8F6] border border-[#00D8F6]/30 transition"
            >
              <span className="flex items-center gap-2">
                <UserCheck className="w-4 h-4" /> بوابة الوحدات
              </span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogoutUser}
              className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800/70 hover:bg-slate-800 text-rose-400 border border-slate-700/60 transition"
            >
              <span className="flex items-center gap-2">
                <LogOut className="w-3.5 h-3.5" /> تبديل المستخدم / خروج
              </span>
            </button>
          </div>
        </div>

        <div className="p-4 border-t border-slate-800/80 bg-[#070F1B]/50">
          <div className="bg-[#1E3E62]/30 rounded-xl p-3 border border-slate-700/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-7 h-7 text-[#00D8F6] shrink-0" />
              <div className="text-xs">
                <p className="font-semibold text-slate-200">{currentUser.name}</p>
                <p className="text-[10px] text-slate-400">{currentUser.roleTitle}</p>
              </div>
            </div>
            {canOpenSettings && (
              <button
                type="button"
                onClick={() => handleSelectTab("settings")}
                title="تغيير كلمة المرور والإعدادات"
                className="text-slate-400 hover:text-[#00D8F6] p-1.5 rounded-lg bg-slate-800/60"
              >
                <KeyRound className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="min-h-16 bg-[#0B192C]/90 backdrop-blur border-b border-slate-800 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
          <div className="relative w-full sm:max-w-md flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="ابحث عن وحدة، مالك، مستأجر، أو مطالبة/فاتورة..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#070F1B] border border-slate-700/80 rounded-xl pr-10 pl-8 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#00D8F6]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 mr-auto sm:mr-0">
            <button
              type="button"
              onClick={handleRefreshDashboard}
              disabled={isRefreshing}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#00D8F6] ${isRefreshing ? "animate-spin" : ""}`}
              />
              {isRefreshing ? "جاري التحديث..." : "تحديث البيانات"}
            </button>
            {perms.canManageUnits && (
              <button
                type="button"
                onClick={() => setShowAddUnitModal(true)}
                className="bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold px-3.5 py-2 rounded-lg text-xs flex items-center gap-1.5 hover:brightness-110 transition"
              >
                <Plus className="w-4 h-4" /> وحدة جديدة
              </button>
            )}
            {perms.canManageAnnouncements && (
              <button
                type="button"
                onClick={() => setShowAnnouncementModal(true)}
                className="bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700 px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition"
              >
                <Send className="w-3.5 h-3.5 text-[#00D8F6]" /> إرسال تنبيه
              </button>
            )}
          </div>
        </header>

        {noticeMessage && (
          <div className="mx-4 sm:mx-6 lg:mx-8 mt-4 bg-[#0B192C] border border-[#00D8F6]/40 text-slate-200 px-4 py-2.5 rounded-xl text-xs flex items-center justify-between gap-3">
            <span>{noticeMessage}</span>
            <button
              type="button"
              onClick={() => setNoticeMessage("")}
              className="text-slate-400 hover:text-white text-xs shrink-0"
            >
              إغلاق
            </button>
          </div>
        )}

        <div className="p-4 sm:p-6 lg:p-8 flex-1 space-y-6">
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-[#1E3E62] via-[#0B192C] to-[#070F1B] rounded-2xl p-6 border border-slate-700/60 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#00D8F6] bg-[#00D8F6]/10 px-2.5 py-0.5 rounded-full border border-[#00D8F6]/20 mb-2">
                    <Sparkles className="w-3 h-3" />
                    <span>MMS • Mall Management System</span>
                    <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-[#070F1B]/80 border border-[#00D8F6]/30">
                      كود: {mallCode}
                    </span>
                  </div>
                  <h2 className="text-2xl font-black text-white">لوحة تحكم {displayMallName}</h2>
                  <p className="text-slate-300 text-xs mt-1">
                    متابعة لحظية للوحدات والتحصيل والصيانة عبر نظام MMS.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs bg-[#070F1B]/70 p-3 rounded-xl border border-slate-700/50">
                  <Calendar className="w-4 h-4 text-[#00D8F6]" />
                  <div>
                    <p className="text-slate-400 text-[10px]">تاريخ التشغيل</p>
                    <p className="font-bold text-slate-200">نوفمبر 2026</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard
                  title="إجمالي الوحدات والإشغال"
                  value={`${dynamicKpis.occupancyRate}%`}
                  subtext={`${dynamicKpis.occupiedCount} مسجلة من أصل ${totalConfiguredUnits} وحدة`}
                  icon={<Building2 className="w-6 h-6 text-[#00D8F6]" />}
                  badge="تحديث لحظي"
                  badgeType="success"
                />
                {perms.canViewBilling ? (
                  <KpiCard
                    title="المحصّل في الخزينة"
                    value={`${dynamicKpis.totalCollected.toLocaleString()} ج.م`}
                    subtext={`من إجمالي ${dynamicKpis.totalBilled.toLocaleString()} ج.م`}
                    icon={<DollarSign className="w-6 h-6 text-emerald-400" />}
                    badge={`قائمة ${dynamicKpis.totalPending.toLocaleString()} ج.م`}
                    badgeType="warning"
                  />
                ) : (
                  <KpiCard
                    title="صلاحية الحساب الحالي"
                    value={currentUser.roleTitle}
                    subtext="العرض المالي مقيد حسب الصلاحيات"
                    icon={<KeyRound className="w-6 h-6 text-emerald-400" />}
                    badge={currentUser.badge}
                    badgeType="neutral"
                  />
                )}
                <KpiCard
                  title="طلبات الصيانة المفتوحة"
                  value={`${dynamicKpis.openTicketsCount} طلبات`}
                  subtext="متابعة الأعطال الفنية والبلاغات"
                  icon={<Wrench className="w-6 h-6 text-amber-400" />}
                  badge="تحديث الكانبان"
                  badgeType="neutral"
                />
                <KpiCard
                  title="عقود تنتهي قريباً"
                  value={`${dynamicKpis.expiringLeasesCount} عقود`}
                  subtext="تتطلب متابعة التجديد"
                  icon={<AlertTriangle className="w-6 h-6 text-rose-400" />}
                  badge="إجراء مطلوب"
                  badgeType="danger"
                />
              </div>
            </div>
          )}

          {activeTab === "units" && (
            <UnitsTab
              filteredUnits={filteredUnits}
              unitFilterOptions={unitFilterOptions}
              unitFilter={unitFilter}
              setUnitFilter={setUnitFilter}
              perms={perms}
              onOpenAddModal={() => setShowAddUnitModal(true)}
              onOpenEditModal={openEditUnitModal}
              onRequestDelete={handleRequestDeleteUnit}
            />
          )}

          {activeTab === "accounts" && perms.canViewBilling && (
            <AccountsTab
              invoices={invoices}
              tickets={tickets}
              units={units}
              expenses={expenses}
              dynamicKpis={dynamicKpis}
              filteredInvoices={filteredInvoices}
              invoiceFilter={invoiceFilter}
              setInvoiceFilter={setInvoiceFilter}
              perms={perms}
              onAddExpense={handleAddExpense}
              onUpdateExpense={handleUpdateExpense}
              onRequestDeleteExpense={(id, title) =>
                setDeleteTarget({ kind: "expense", id, label: `سند الصرف "${title}"` })
              }
              onOpenAddInvoiceModal={() => setShowAddInvoiceModal(true)}
              onPayInvoice={handlePayInvoice}
              onSelectInvoice={(inv) => {
                setSelectedInvoice(inv);
                setShowInvoiceModal(true);
              }}
              onRequestDeleteInvoice={(id) =>
                setDeleteTarget({ kind: "invoice", id, label: `السجل ${id}` })
              }
            />
          )}

          {activeTab === "maintenance" && (
            <MaintenanceTab
              tickets={tickets}
              perms={perms}
              onOpenAddModal={() => setShowAddTicketModal(true)}
              onMoveTicket={moveTicket}
              onEvaluateTicket={handleEvaluateTicket}
              onApproveClient={handleClientApproveTicket}
              onResolveAndInvoice={handleResolveAndIssueInvoice}
              onRequestDelete={(id) =>
                setDeleteTarget({ kind: "ticket", id, label: `البلاغ ${id}` })
              }
            />
          )}

          {activeTab === "announcements" && (
            <AnnouncementsTab
              announcements={announcements}
              perms={perms}
              onOpenAddModal={() => setShowAnnouncementModal(true)}
              onRequestDelete={(id, title) =>
                setDeleteTarget({ kind: "announcement", id, label: `التنبيه "${title}"` })
              }
            />
          )}

          {activeTab === "settings" && canOpenSettings && (
            <SettingsTab
              draftConfig={draftConfig}
              setDraftConfig={setDraftConfig}
              onSaveSettings={handleSaveSettings}
              onAddFloorRow={handleAddFloorRow}
              users={users}
              currentUser={currentUser}
              perms={perms}
              newUserForm={newUserForm}
              setNewUserForm={setNewUserForm}
              onCreateUser={handleCreateUser}
              onToggleUserPermission={handleToggleUserPermission}
              onRequestDeleteUser={(id, name) =>
                setDeleteTarget({ kind: "user", id, label: `المستخدم ${name}` })
              }
              onChangeOwnPassword={handleChangeOwnPassword}
              onChangeUserPassword={handleChangeUserPassword}
            />
          )}
        </div>
      </main>

      {deleteTarget && (
        <Modal title="تأكيد الحذف" onClose={() => setDeleteTarget(null)}>
          <div className="space-y-4 text-xs">
            <p className="text-slate-200">
              هل أنت متأكد من حذف <strong className="text-rose-400">{deleteTarget.label}</strong>؟
            </p>
            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-slate-400 hover:bg-slate-800"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="bg-rose-500 hover:bg-rose-600 text-white font-bold px-5 py-2 rounded-xl"
              >
                تأكيد الحذف
              </button>
            </div>
          </div>
        </Modal>
      )}

      {showAddUnitModal && (
        <Modal title="إضافة وحدة جديدة" onClose={() => setShowAddUnitModal(false)}>
          <form onSubmit={handleAddUnit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">الدور</label>
                <select
                  value={newUnit.floor}
                  onChange={(e) => handleFloorSelectionInAddUnit(e.target.value)}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200 focus:outline-none focus:border-[#00D8F6]"
                >
                  {mallConfig.floors.map((f) => (
                    <option key={f.id} value={f.name}>
                      {f.name} ({f.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">
                  رقم الوحدة (كود الدور + الرقم)
                </label>
                <input
                  required
                  type="text"
                  value={newUnit.id}
                  onChange={(e) => setNewUnit({ ...newUnit, id: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200 focus:outline-none focus:border-[#00D8F6]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">الصفة</label>
                <select
                  value={newUnit.ownershipType}
                  onChange={(e) =>
                    setNewUnit({ ...newUnit, ownershipType: e.target.value, isSubleased: false })
                  }
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                >
                  <option value="مستأجر">مستأجر</option>
                  <option value="مالك">مالك (بدون عقد إيجار)</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">
                  {newUnit.ownershipType === "مالك" ? "اسم المالك" : "اسم المستأجر / النشاط"}
                </label>
                <input
                  required
                  type="text"
                  value={newUnit.tenant}
                  onChange={(e) => setNewUnit({ ...newUnit, tenant: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">رقم التواصل</label>
                <input
                  type="text"
                  value={newUnit.phone}
                  onChange={(e) => setNewUnit({ ...newUnit, phone: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">باسورد البوابة</label>
                <input
                  required
                  type="text"
                  value={newUnit.portalPassword}
                  onChange={(e) => setNewUnit({ ...newUnit, portalPassword: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">
                  وديعة الصيانة (10% من الشراء)
                </label>
                <input
                  type="number"
                  value={newUnit.maintenanceDeposit}
                  onChange={(e) =>
                    setNewUnit({ ...newUnit, maintenanceDeposit: e.target.value })
                  }
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">القطاع</label>
                <select
                  value={newUnit.type}
                  onChange={(e) => setNewUnit({ ...newUnit, type: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                >
                  <option value="تجاري">تجاري</option>
                  <option value="إداري">إداري</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">المساحة</label>
                <input
                  type="text"
                  value={newUnit.area}
                  onChange={(e) => setNewUnit({ ...newUnit, area: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
            </div>

            {newUnit.ownershipType === "مستأجر" ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">
                    الإيجار الشهري (ج.م)
                  </label>
                  <input
                    type="number"
                    value={newUnit.rent}
                    onChange={(e) => setNewUnit({ ...newUnit, rent: e.target.value })}
                    className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">نهاية العقد</label>
                  <input
                    type="date"
                    value={newUnit.expireDate}
                    onChange={(e) => setNewUnit({ ...newUnit, expireDate: e.target.value })}
                    className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                  />
                </div>
              </div>
            ) : (
              <div className="bg-[#070F1B] border border-slate-800 rounded-xl p-3 space-y-3">
                <label className="flex items-center gap-2 text-slate-200 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newUnit.isSubleased}
                    onChange={(e) => setNewUnit({ ...newUnit, isSubleased: e.target.checked })}
                    className="rounded border-slate-600"
                  />
                  <span>المالك يقوم بتأجير الوحدة للغير</span>
                </label>

                {newUnit.isSubleased && (
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={newUnit.subtenantName}
                      onChange={(e) => setNewUnit({ ...newUnit, subtenantName: e.target.value })}
                      className="bg-[#0B192C] border border-slate-700 rounded-lg p-2 text-slate-200"
                    />
                    <input
                      type="number"
                      value={newUnit.subleaseRent}
                      onChange={(e) => setNewUnit({ ...newUnit, subleaseRent: e.target.value })}
                      className="bg-[#0B192C] border border-slate-700 rounded-lg p-2 text-slate-200"
                    />
                    <input
                      type="date"
                      value={newUnit.subleaseExpireDate}
                      onChange={(e) =>
                        setNewUnit({ ...newUnit, subleaseExpireDate: e.target.value })
                      }
                      className="bg-[#0B192C] border border-slate-700 rounded-lg p-2 text-slate-200"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddUnitModal(false)}
                className="px-4 py-2 rounded-xl text-slate-400 hover:bg-slate-800"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="bg-[#00D8F6] text-slate-950 font-bold px-5 py-2 rounded-xl hover:brightness-110"
              >
                حفظ الوحدة
              </button>
            </div>
          </form>
        </Modal>
      )}

      {editUnitForm && (
        <Modal
          title={`تعديل الوحدة (${editingUnitOriginalId})`}
          onClose={() => {
            setEditingUnitOriginalId(null);
            setEditUnitForm(null);
          }}
        >
          <form
            onSubmit={handleSaveEditedUnit}
            className="space-y-4 text-xs max-h-[75vh] overflow-y-auto pl-1"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">رقم الوحدة</label>
                <input
                  required
                  type="text"
                  value={editUnitForm.id}
                  onChange={(e) => setEditUnitForm({ ...editUnitForm, id: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">الدور</label>
                <select
                  value={editUnitForm.floor}
                  onChange={(e) => setEditUnitForm({ ...editUnitForm, floor: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                >
                  {mallConfig.floors.map((f) => (
                    <option key={f.id} value={f.name}>
                      {f.name} ({f.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">الاسم</label>
                <input
                  required
                  type="text"
                  value={editUnitForm.tenant}
                  onChange={(e) => setEditUnitForm({ ...editUnitForm, tenant: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">وديعة الصيانة</label>
                <input
                  type="number"
                  value={editUnitForm.maintenanceDeposit}
                  onChange={(e) =>
                    setEditUnitForm({ ...editUnitForm, maintenanceDeposit: e.target.value })
                  }
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
            </div>

            <div className="bg-[#070F1B] border border-slate-800 rounded-xl p-3 space-y-2">
              <label className="flex items-center gap-2 text-[#00D8F6] font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editUnitForm.archiveCurrentContract)}
                  onChange={(e) =>
                    setEditUnitForm({ ...editUnitForm, archiveCurrentContract: e.target.checked })
                  }
                />
                <Archive className="w-3.5 h-3.5" />
                <span>أرشفة العقد / التشغيل السابق في السجل التاريخي</span>
              </label>
              {Array.isArray(editUnitForm.contractHistory) &&
                editUnitForm.contractHistory.length > 0 && (
                  <div className="pt-2 border-t border-slate-800 space-y-1">
                    {editUnitForm.contractHistory.map((h) => (
                      <div key={h.id} className="text-[10px] text-slate-300 flex justify-between">
                        <span>
                          {h.partyName} ({h.archivedAt})
                        </span>
                        <span className="text-emerald-400">
                          {Number(h.amount || 0).toLocaleString()} ج.م
                        </span>
                      </div>
                    ))}
                  </div>
                )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingUnitOriginalId(null);
                  setEditUnitForm(null);
                }}
                className="px-4 py-2 rounded-xl text-slate-400 hover:bg-slate-800"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="bg-[#00D8F6] text-slate-950 font-bold px-5 py-2 rounded-xl"
              >
                حفظ التعديلات
              </button>
            </div>
          </form>
        </Modal>
      )}

      {showAddInvoiceModal && (
        <Modal title="إضافة مطالبة / فاتورة جديدة" onClose={() => setShowAddInvoiceModal(false)}>
          <form onSubmit={handleAddInvoice} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">الوحدة</label>
              <select
                value={newInvoice.unitId}
                onChange={(e) => setNewInvoice({ ...newInvoice, unitId: e.target.value })}
                className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
              >
                <option value="">اختر الوحدة...</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.id} - {u.tenant}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">المبلغ (ج.م)</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={newInvoice.amount}
                  onChange={(e) => setNewInvoice({ ...newInvoice, amount: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">البيان</label>
                <input
                  required
                  type="text"
                  value={newInvoice.type}
                  onChange={(e) => setNewInvoice({ ...newInvoice, type: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">الاستحقاق</label>
                <input
                  required
                  type="date"
                  value={newInvoice.dueDate}
                  onChange={(e) => setNewInvoice({ ...newInvoice, dueDate: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">الحالة</label>
                <select
                  value={newInvoice.status}
                  onChange={(e) => setNewInvoice({ ...newInvoice, status: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                >
                  <option value="قيد الانتظار">مطالبة (غير محصلة)</option>
                  <option value="متأخر">مطالبة متأخرة</option>
                  <option value="مدفوع">محصّل (في الخزينة)</option>
                </select>
              </div>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddInvoiceModal(false)}
                className="px-4 py-2 rounded-xl text-slate-400 hover:bg-slate-800"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="bg-[#00D8F6] text-slate-950 font-bold px-5 py-2 rounded-xl"
              >
                حفظ
              </button>
            </div>
          </form>
        </Modal>
      )}

      {showAddTicketModal && (
        <Modal title="تسجيل بلاغ صيانة" onClose={() => setShowAddTicketModal(false)}>
          <form onSubmit={handleAddTicket} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">الوحدة</label>
                <select
                  value={newTicket.unitId}
                  onChange={(e) => setNewTicket({ ...newTicket, unitId: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                >
                  <option value="">اختر الوحدة...</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.id} - {u.tenant}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">الأولوية</label>
                <select
                  value={newTicket.priority}
                  onChange={(e) => setNewTicket({ ...newTicket, priority: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                >
                  <option value="منخفض">منخفض</option>
                  <option value="متوسط">متوسط</option>
                  <option value="عاجل">عاجل</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">وصف العطل</label>
              <input
                required
                type="text"
                value={newTicket.title}
                onChange={(e) => setNewTicket({ ...newTicket, title: e.target.value })}
                className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
              />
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
                حفظ البلاغ
              </button>
            </div>
          </form>
        </Modal>
      )}

      {showInvoiceModal && selectedInvoice && (
        <Modal title="معاينة الإيصال / المطالبة" onClose={() => setShowInvoiceModal(false)}>
          {(() => {
            const info = getInvoiceBreakdown(selectedInvoice);
            return (
              <div className="bg-white text-slate-900 p-6 rounded-xl space-y-4 text-right font-sans text-xs">
                <div className="flex items-center justify-between border-b pb-3">
                  <div>
                    <h3 className="text-lg font-black text-[#0B192C]">
                      {info.remaining === 0 && info.total > 0 ? "إيصال سداد" : "بيان مطالبة"}
                    </h3>
                    <p className="text-slate-500">{displayMallName}</p>
                  </div>
                  <span className="font-mono font-bold">{selectedInvoice.id}</span>
                </div>
                <div className="space-y-1">
                  <p>
                    <strong>الوحدة / الجهة:</strong> {selectedInvoice.unitId} —{" "}
                    {selectedInvoice.tenant}
                  </p>
                  <p>
                    <strong>البيان:</strong> {selectedInvoice.type}
                  </p>
                  <p>
                    <strong>إجمالي المطالبة:</strong> {info.total.toLocaleString()} ج.م
                  </p>
                  <p>
                    <strong>المسدد:</strong> {info.paid.toLocaleString()} ج.م
                  </p>
                  <p>
                    <strong>المديونية المتبقية:</strong> {info.remaining.toLocaleString()} ج.م
                  </p>
                  <p>
                    <strong>الحالة:</strong> {info.statusLabel}
                  </p>
                </div>
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="bg-[#0B192C] text-white px-4 py-2 rounded-lg font-bold inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#00D8F6]" /> طباعة
                  </button>
                </div>
              </div>
            );
          })()}
        </Modal>
      )}

      {showAnnouncementModal && (
        <Modal title="إرسال تنبيه جديد" onClose={() => setShowAnnouncementModal(false)}>
          <form onSubmit={handleAddAnnouncement} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">العنوان</label>
              <input
                required
                type="text"
                value={newAnnouncement.title}
                onChange={(e) => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })}
                className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">النص</label>
              <textarea
                required
                rows={3}
                value={newAnnouncement.content}
                onChange={(e) => setNewAnnouncement({ ...newAnnouncement, content: e.target.value })}
                className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newAnnouncement.priority}
                onChange={(e) => setNewAnnouncement({ ...newAnnouncement, priority: e.target.value })}
                className="bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
              >
                <option value="عادي">عادي</option>
                <option value="هام">هام</option>
              </select>
              <select
                value={newAnnouncement.target}
                onChange={(e) => setNewAnnouncement({ ...newAnnouncement, target: e.target.value })}
                className="bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
              >
                <option value="جميع المستأجرين">جميع المستأجرين</option>
                <option value="القطاع التجاري">القطاع التجاري</option>
                <option value="القطاع الإداري">القطاع الإداري</option>
              </select>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAnnouncementModal(false)}
                className="px-4 py-2 rounded-xl text-slate-400 hover:bg-slate-800"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="bg-[#00D8F6] text-slate-950 font-bold px-5 py-2 rounded-xl"
              >
                إرسال
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function NavItem({ icon, label, active, onClick, badge, badgeColor }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
        active
          ? "bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold"
          : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
      }`}
    >
      <div className="flex items-center gap-3">
        {icon}
        <span>{label}</span>
      </div>
      {badge !== undefined && (
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
            badgeColor || "bg-slate-800 text-slate-200 border-slate-700"
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

function KpiCard({ title, value, subtext, icon, badge, badgeType }) {
  return (
    <div className="bg-[#0B192C] border border-slate-800 p-4 rounded-2xl space-y-3 shadow-lg">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400 font-medium">{title}</span>
        <div className="p-2 bg-[#070F1B] rounded-xl border border-slate-800">{icon}</div>
      </div>
      <div>
        <h3 className="text-2xl font-black text-white">{value}</h3>
        <p className="text-[11px] text-slate-400 mt-0.5">{subtext}</p>
      </div>
      <div className="pt-2 border-t border-slate-800/80">
        <span
          className={`text-[10px] px-2 py-0.5 rounded font-bold ${
            badgeType === "success"
              ? "bg-emerald-500/10 text-emerald-400"
              : badgeType === "warning"
                ? "bg-amber-500/10 text-amber-400"
                : badgeType === "danger"
                  ? "bg-rose-500/10 text-rose-400"
                  : "bg-slate-800 text-slate-300"
          }`}
        >
          {badge}
        </span>
      </div>
    </div>
  );
}
