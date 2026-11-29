"use client";

import React, { useState } from "react";
import { Settings, Save, Plus, Users, Trash2, KeyRound, Check } from "lucide-react";
import { ALL_PERMISSION_KEYS } from "../../lib/mmsData";

export default function SettingsTab({
  draftConfig,
  setDraftConfig,
  onSaveSettings,
  onAddFloorRow,
  users,
  currentUser,
  perms,
  newUserForm,
  setNewUserForm,
  onCreateUser,
  onToggleUserPermission,
  onRequestDeleteUser,
  onChangeOwnPassword,
  onChangeUserPassword,
}) {
  const [section, setSection] = useState("all"); // all | my_profile | mall | users
  const [myOldPass, setMyOldPass] = useState("");
  const [myNewPass, setMyNewPass] = useState("");
  const [myConfirmPass, setMyConfirmPass] = useState("");
  const [myPassStatus, setMyPassStatus] = useState("");

  const [editingPassUserId, setEditingPassUserId] = useState(null);
  const [tempUserPass, setTempUserPass] = useState("");
  const [tempUserConfirmPass, setTempUserConfirmPass] = useState("");
  const [userPassError, setUserPassError] = useState("");

  const handleMyPasswordSubmit = async (e) => {
    e.preventDefault();
    const trimmedNew = myNewPass.trim();
    const trimmedConfirm = myConfirmPass.trim();

    if (trimmedNew.length < 4) {
      setMyPassStatus("كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل.");
      return;
    }
    if (trimmedNew !== trimmedConfirm) {
      setMyPassStatus("كلمة المرور الجديدة وتأكيدها غير متطابقين.");
      return;
    }

    const success = await onChangeOwnPassword(myOldPass, trimmedNew);
    if (success) {
      setMyPassStatus("تم تغيير كلمة المرور بنجاح.");
      setMyOldPass("");
      setMyNewPass("");
      setMyConfirmPass("");
      setTimeout(() => setMyPassStatus(""), 3000);
    } else {
      setMyPassStatus("كلمة المرور الحالية غير صحيحة.");
    }
  };

  const handleSaveUserPassword = async (userId) => {
    const trimmedNew = tempUserPass.trim();
    const trimmedConfirm = tempUserConfirmPass.trim();

    if (trimmedNew.length < 4) {
      setUserPassError("4 أحرف على الأقل");
      return;
    }
    if (trimmedNew !== trimmedConfirm) {
      setUserPassError("غير متطابقة");
      return;
    }

    await onChangeUserPassword(userId, trimmedNew);
    setEditingPassUserId(null);
    setTempUserPass("");
    setTempUserConfirmPass("");
    setUserPassError("");
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0B192C] p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#00D8F6]" /> الإعدادات وإدارة النظام
          </h2>
          <p className="text-xs text-slate-400">
            إعدادات المول والأدوار والمستخدمين، وتغيير كلمات المرور والأمان
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "all", label: "الكل" },
            { id: "my_profile", label: "حسابي والأمان" },
            { id: "mall", label: "إعدادات المول والأدوار" },
            ...(perms.canManageUsers ? [{ id: "users", label: "المستخدمون والصلاحيات" }] : []),
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setSection(btn.id)}
              className={`px-3 py-1.5 rounded-xl font-bold border transition ${
                section === btn.id
                  ? "bg-[#00D8F6] text-slate-950 border-[#00D8F6]"
                  : "bg-[#070F1B] text-slate-300 border-slate-800 hover:border-slate-700"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* قسم حسابي والأمان (تغيير كلمة المرور الشخصية) */}
      {(section === "all" || section === "my_profile") && (
        <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#00D8F6]" /> تغيير كلمة المرور الشخصية ({currentUser.name})
            </h3>
            <span className="text-slate-400 text-[11px]">المسمى: {currentUser.roleTitle}</span>
          </div>

          <form onSubmit={handleMyPasswordSubmit} className="max-w-md space-y-3">
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">كلمة المرور الحالية</label>
              <input
                required
                type="password"
                value={myOldPass}
                onChange={(e) => {
                  setMyOldPass(e.target.value);
                  setMyPassStatus("");
                }}
                className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">كلمة المرور الجديدة</label>
              <input
                required
                type="password"
                value={myNewPass}
                onChange={(e) => {
                  setMyNewPass(e.target.value);
                  setMyPassStatus("");
                }}
                className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">تأكيد كلمة المرور الجديدة</label>
              <input
                required
                type="password"
                value={myConfirmPass}
                onChange={(e) => {
                  setMyConfirmPass(e.target.value);
                  setMyPassStatus("");
                }}
                className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
              />
            </div>

            {myPassStatus && (
              <p
                className={`text-xs font-bold ${
                  myPassStatus.includes("بنجاح") ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {myPassStatus}
              </p>
            )}

            <button
              type="submit"
              className="bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold px-4 py-2 rounded-xl inline-flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> تحديث كلمة المرور
            </button>
          </form>
        </div>
      )}

      {/* قسم إعدادات المول والأدوار */}
      {(section === "all" || section === "mall") && (
        <form
          onSubmit={onSaveSettings}
          className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#00D8F6]" /> إعدادات المول وأكواد وأسماء الأدوار
              </h3>
              <p className="text-xs text-slate-400">عدّل كود واسم وعدد وحدات أي دور بسهولة</p>
            </div>
            <button
              type="submit"
              className="bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> حفظ الإعدادات
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">اسم المول</label>
              <input
                type="text"
                value={draftConfig.mallName}
                onChange={(e) => setDraftConfig({ ...draftConfig, mallName: e.target.value })}
                className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
              />
            </div>
            <div className="bg-[#070F1B] border border-slate-800 rounded-xl p-3 flex items-center justify-between">
              <span className="text-slate-400">إجمالي وحدات المول المحسوب:</span>
              <span className="text-base font-black text-[#00D8F6]">
                {draftConfig.floors.reduce((acc, f) => acc + (Number(f.unitsCount) || 0), 0)} وحدة
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-200">أدوار المول وكود كل دور</h4>
              <button
                type="button"
                onClick={onAddFloorRow}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg font-semibold border border-slate-700 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5 text-[#00D8F6]" /> إضافة دور
              </button>
            </div>

            {draftConfig.floors.map((floor, idx) => (
              <div
                key={floor.id}
                className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-[#070F1B] p-3.5 rounded-xl border border-slate-800"
              >
                <div>
                  <label className="block text-slate-400 mb-1 text-[10px]">كود الدور</label>
                  <input
                    type="text"
                    value={floor.code || ""}
                    onChange={(e) => {
                      const next = [...draftConfig.floors];
                      next[idx] = { ...next[idx], code: e.target.value };
                      setDraftConfig({ ...draftConfig, floors: next });
                    }}
                    placeholder="G / DX / F1"
                    className="w-full bg-[#0B192C] border border-slate-700 rounded-lg p-2 text-[#00D8F6] font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 text-[10px]">اسم الدور</label>
                  <input
                    type="text"
                    value={floor.name}
                    onChange={(e) => {
                      const next = [...draftConfig.floors];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setDraftConfig({ ...draftConfig, floors: next });
                    }}
                    className="w-full bg-[#0B192C] border border-slate-700 rounded-lg p-2 text-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 text-[10px]">نوع النشاط</label>
                  <select
                    value={floor.category}
                    onChange={(e) => {
                      const next = [...draftConfig.floors];
                      next[idx] = { ...next[idx], category: e.target.value };
                      setDraftConfig({ ...draftConfig, floors: next });
                    }}
                    className="w-full bg-[#0B192C] border border-slate-700 rounded-lg p-2 text-slate-200"
                  >
                    <option value="تجاري (محلات)">تجاري (محلات)</option>
                    <option value="دوبليكس تجاري">دوبليكس تجاري</option>
                    <option value="إداري">إداري</option>
                    <option value="مختلط">مختلط</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 text-[10px]">عدد الوحدات</label>
                  <input
                    type="number"
                    min="0"
                    value={floor.unitsCount}
                    onChange={(e) => {
                      const next = [...draftConfig.floors];
                      next[idx] = { ...next[idx], unitsCount: Number(e.target.value) || 0 };
                      setDraftConfig({ ...draftConfig, floors: next });
                    }}
                    className="w-full bg-[#0B192C] border border-slate-700 rounded-lg p-2 text-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 text-[10px]">ملاحظات</label>
                  <input
                    type="text"
                    value={floor.notes || ""}
                    onChange={(e) => {
                      const next = [...draftConfig.floors];
                      next[idx] = { ...next[idx], notes: e.target.value };
                      setDraftConfig({ ...draftConfig, floors: next });
                    }}
                    className="w-full bg-[#0B192C] border border-slate-700 rounded-lg p-2 text-slate-200"
                  />
                </div>
              </div>
            ))}
          </div>
        </form>
      )}

      {/* قسم إدارة المستخدمين وتغيير كلمات مرورهم */}
      {(section === "all" || section === "users") && perms.canManageUsers && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={onCreateUser}
            className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-4"
          >
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-[#00D8F6]" /> إنشاء مستخدم وتحديد صلاحياته
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">اسم المستخدم</label>
                <input
                  required
                  type="text"
                  value={newUserForm.name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">كلمة المرور الرئيسية</label>
                <input
                  required
                  type="text"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">المسمى الوظيفي</label>
                <input
                  type="text"
                  value={newUserForm.roleTitle}
                  onChange={(e) => setNewUserForm({ ...newUserForm, roleTitle: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">الشارة</label>
                <input
                  type="text"
                  value={newUserForm.badge}
                  onChange={(e) => setNewUserForm({ ...newUserForm, badge: e.target.value })}
                  className="w-full bg-[#070F1B] border border-slate-700 rounded-xl p-2.5 text-slate-200"
                />
              </div>
            </div>

            <div className="bg-[#070F1B] border border-slate-800 rounded-xl p-3.5 space-y-2.5">
              <p className="font-bold text-slate-200">تحديد الصلاحيات:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ALL_PERMISSION_KEYS.map((item) => (
                  <label key={item.key} className="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(newUserForm.permissions[item.key])}
                      onChange={(e) =>
                        setNewUserForm({
                          ...newUserForm,
                          permissions: { ...newUserForm.permissions, [item.key]: e.target.checked },
                        })
                      }
                      className="rounded border-slate-600"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> حفظ المستخدم بالصلاحيات
            </button>
          </form>

          <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">المستخدمون الحاليون، الصلاحيات، والباسورد</h3>
            </div>
            <div className="space-y-3">
              {users.map((u) => (
                <div key={u.id} className="bg-[#070F1B] border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-white text-sm">{u.name}</p>
                      <p className="text-[10px] text-slate-400">{u.roleTitle}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {editingPassUserId === u.id ? (
                        <div className="flex flex-wrap items-center gap-1">
                          <input
                            type="text"
                            value={tempUserPass}
                            onChange={(e) => {
                              setTempUserPass(e.target.value);
                              setUserPassError("");
                            }}
                            placeholder="كلمة جديدة"
                            className="w-24 bg-[#0B192C] border border-[#00D8F6] rounded px-2 py-0.5 text-[10px] text-white"
                          />
                          <input
                            type="text"
                            value={tempUserConfirmPass}
                            onChange={(e) => {
                              setTempUserConfirmPass(e.target.value);
                              setUserPassError("");
                            }}
                            placeholder="تأكيدها"
                            className="w-24 bg-[#0B192C] border border-slate-600 rounded px-2 py-0.5 text-[10px] text-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveUserPassword(u.id)}
                            className="bg-emerald-500 text-slate-950 px-2 py-0.5 rounded text-[10px] font-bold"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPassUserId(null);
                              setTempUserPass("");
                              setTempUserConfirmPass("");
                              setUserPassError("");
                            }}
                            className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-[10px]"
                          >
                            ✕
                          </button>
                          {userPassError && (
                            <span className="text-[10px] text-rose-400 font-bold">{userPassError}</span>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPassUserId(u.id);
                            setTempUserPass("");
                            setTempUserConfirmPass("");
                            setUserPassError("");
                          }}
                          className="bg-slate-800 hover:bg-slate-700 text-[#00D8F6] border border-slate-700 px-2 py-1 rounded text-[10px] font-bold inline-flex items-center gap-1"
                        >
                          <KeyRound className="w-3 h-3" /> تغيير كلمة المرور
                        </button>
                      )}

                      {u.id !== currentUser.id && perms.canDelete && (
                        <button
                          type="button"
                          onClick={() => onRequestDeleteUser(u.id, u.name)}
                          className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2 py-1 rounded text-[10px] font-bold inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" /> حذف
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {ALL_PERMISSION_KEYS.map((p) => {
                      const active = Boolean(u.permissions[p.key]);
                      return (
                        <button
                          key={p.key}
                          type="button"
                          onClick={() => onToggleUserPermission(u.id, p.key)}
                          className={`px-2 py-1 rounded text-[10px] font-semibold border transition ${
                            active
                              ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                              : "bg-slate-800/70 text-slate-500 border-slate-700"
                          }`}
                        >
                          {active ? "✓ " : "✕ "}
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
