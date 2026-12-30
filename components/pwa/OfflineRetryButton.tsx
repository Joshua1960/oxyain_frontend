"use client";

import React from "react";
import { triggerHaptic } from "@/lib/pwa/haptics";

export function OfflineRetryButton() {
  return (
    <button
      type="button"
      onClick={() => {
        triggerHaptic("medium");
        window.location.reload();
      }}
      className="oxyain-btn-primary ios-touch w-full min-h-[48px] text-[0.9375rem] cursor-pointer"
    >
      Try Again
    </button>
  );
}
