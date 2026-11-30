"use client";

import React from "react";

export default function BrandLogoBlock({ compact = false, href = "https://valict.com" }) {
  const content = (
    <div className="group flex flex-col items-center text-center gap-1.5">
      <img
        src="/valict-logo.png"
        alt="MMS Logo"
        className={`${compact ? "h-12" : "h-14"} w-auto max-w-[190px] object-contain transition duration-200 group-hover:brightness-0 group-hover:invert`}
      />
      <div>
        <div className="text-base font-black tracking-widest text-white leading-tight">MMS</div>
        <div className="text-[11px] text-slate-400 group-hover:text-white transition duration-200 font-medium leading-tight">
          Mall Management System
        </div>
      </div>
    </div>
  );

  if (!href) {
    return content;
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title="زيارة موقع Valict"
      className="group inline-flex flex-col items-center rounded-xl p-1 transition focus:outline-none focus:ring-2 focus:ring-[#00D8F6]/50"
    >
      {content}
    </a>
  );
}
