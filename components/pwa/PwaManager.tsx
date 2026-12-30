"use client";

import React, { useEffect, useState } from "react";
import { SFXMarkIcon } from "@/components/icons/SFSymbols";
import { triggerHaptic } from "@/lib/pwa/haptics";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const SEEN_INSTALL_KEY = "oxyain_pwa_install_seen_v1";

function hasSeenInstallPrompt(): boolean {
  try {
    return localStorage.getItem(SEEN_INSTALL_KEY) === "1";
  } catch {
    return true;
  }
}

function markInstallPromptSeen(): void {
  try {
    localStorage.setItem(SEEN_INSTALL_KEY, "1");
  } catch {
    // Ignore storage errors
  }
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

export function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallSheet, setShowInstallSheet] = useState(false);

  // Register Service Worker safely
  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => {
          // Ignore registration errors in restricted contexts
        });
    }
  }, []);

  // Capture Android/Desktop install prompt once only per device/browser
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isStandaloneMode() || hasSeenInstallPrompt()) return;

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      if (hasSeenInstallPrompt()) return;
      markInstallPromptSeen();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowInstallSheet(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const dismissPrompt = () => {
    triggerHaptic("light");
    markInstallPromptSeen();
    setShowInstallSheet(false);
    setDeferredPrompt(null);
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    triggerHaptic("medium");
    markInstallPromptSeen();
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        triggerHaptic("success");
      }
    } finally {
      setShowInstallSheet(false);
      setDeferredPrompt(null);
    }
  };

  if (!showInstallSheet || !deferredPrompt) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Install OXYAIN app"
      className="fixed inset-x-0 bottom-[calc(86px+env(safe-area-inset-bottom))] lg:bottom-6 z-50 flex justify-center px-[max(8vw,env(safe-area-inset-left))] sm:px-5 pointer-events-none animate-[oxyain-pop-in_240ms_cubic-bezier(0.22,1,0.36,1)]"
    >
      <div className="pointer-events-auto w-full max-w-[420px] rounded-[24px] bg-[#121214]/95 backdrop-blur-2xl border border-white/[0.14] p-4 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[15px] font-bold text-white leading-tight">
              Install OXYAIN
            </p>
            <p className="mt-1 text-[13px] text-white/70 leading-snug">
              Add to your home screen for full-screen play.
            </p>
          </div>
          <button
            type="button"
            onClick={dismissPrompt}
            aria-label="Dismiss install prompt"
            className="h-9 w-9 shrink-0 rounded-full bg-white/[0.08] text-white/70 hover:text-white inline-flex items-center justify-center cursor-pointer"
          >
            <SFXMarkIcon className="w-4 h-4" />
          </button>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleInstallClick()}
            className="oxyain-btn-primary ios-touch flex-1 min-h-[44px] text-[14px] cursor-pointer"
          >
            Install
          </button>
          <button
            type="button"
            onClick={dismissPrompt}
            className="oxyain-btn-secondary ios-touch flex-1 min-h-[44px] text-[14px] cursor-pointer"
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
