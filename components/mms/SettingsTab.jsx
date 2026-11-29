"use client";

import React from "react";
import { Settings, Save, Plus } from "lucide-react";

export default function SettingsTab({
  draftConfig,
  setDraftConfig,
  onSaveSettings,
  onAddFloorRow,
}) {
  return (
    <form onSubmit={onSaveSettings} className="bg-[#0B192C] border border-slate-800 rounded-2xl p-5 space-y-5 text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#00D8F6]" /> إعدادات المول وأكواد وأسماء الأدوار
          </h2>
          <p className="text-xs text-slate-400">عدّل كود واسم وعدد وحدات أي دور بسهولة</p>
        </div>
        <button type="submit" className="bg-gradient-to-r from-[#00D8F6] to-blue-600 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5">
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
          <h3 className="font-bold text-slate-200">أدوار المول وكود كل دور</h3>
          <button type="button" onClick={onAddFloorRow} className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg font-semibold border border-slate-700 inline-flex items-center gap-1">
            <Plus className="w-3.5 h-3.5 text-[#00D8F6]" /> إضافة دور
          </button>
        </div>

        {draftConfig.floors.map((floor, idx) => (
          <div key={floor.id} className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-[#070F1B] p-3.5 rounded-xl border border-slate-800">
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
  );
}
