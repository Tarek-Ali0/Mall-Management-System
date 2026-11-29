"use client";

import React from "react";
import { Users, Plus, Trash2 } from "lucide-react";
import { ALL_PERMISSION_KEYS } from "../../lib/mmsData";

export default function UsersTab({
  users,
  currentUser,
  perms,
  newUserForm,
  setNewUserForm,
  onCreateUser,
  onToggleUserPermission,
  onRequestDelete,
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
      <form onSubmit={onCreateUser} className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="border-b border-slate-800 pb-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-[#00D8F6]" /> إنشاء مستخدم وتحديد صلاحياته
          </h2>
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
            <label className="block text-slate-400 mb-1 font-semibold">كلمة المرور</label>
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

        <button type="submit" className="bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> حفظ المستخدم بالصلاحيات
        </button>
      </form>

      <div className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="border-b border-slate-800 pb-3">
          <h2 className="text-base font-bold text-white">المستخدمون الحاليون وتعديل صلاحياتهم</h2>
        </div>
        <div className="space-y-3">
          {users.map((u) => (
            <div key={u.id} className="bg-[#070F1B] border border-slate-800 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-white text-sm">{u.name}</p>
                  <p className="text-[10px] text-slate-400">
                    {u.roleTitle} • باسورد: <span className="font-mono text-[#00D8F6]">{u.password}</span>
                  </p>
                </div>
                {u.id !== currentUser.id && perms.canDelete && (
                  <button
                    type="button"
                    onClick={() => onRequestDelete(u.id, u.name)}
                    className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2 py-1 rounded text-[10px] font-bold inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> حذف
                  </button>
                )}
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
                        active ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" : "bg-slate-800/70 text-slate-500 border-slate-700"
                      }`}
                    >
                      {active ? "✓ " : "✕ "}{p.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
