"use client";

import React from "react";

export default function BrandLogoBlock({ compact = false, href = "https://valict.com" }) {
  const logoImage = (
    <img
      src="/valict-logo.png"
      alt="Valict Logo"
      className={`${compact ? "h-12" : "h-14"} w-auto max-w-[190px] object-contain transition duration-200 group-hover:brightness-0 group-hover:invert`}
    />
  );

  return (
    <div className="flex flex-col items-center text-center gap-1.5">
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          title="زيارة موقع Valict"
          className="group inline-flex items-center justify-center rounded-xl p-1 outline-none focus:outline-none focus:ring-0"
        >
          {logoImage}
        </a>
      ) : (
        logoImage
      )}
      <div>
        <div className="text-base font-black tracking-widest text-white leading-tight">MMS</div>
        <div className="text-[11px] text-slate-400 font-medium leading-tight">
          Mall Management System
        </div>
      </div>
    </div>
  );
}
