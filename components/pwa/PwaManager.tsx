"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { SFXMarkIcon } from "@/components/icons/SFSymbols";
import { triggerHaptic } from "@/lib/pwa/haptics";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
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

function isIosSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIosDevice =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === "MacIntel" &&
      window.navigator.maxTouchPoints > 1);
  const isOtherIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIosDevice && !isOtherIosBrowser && /Safari/.test(ua);
}

export function PwaManager() {
  const pathname = usePathname();
  const { theme } = useOxyain();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallSheet, setShowInstallSheet] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  // Register Service Worker safely and listen for updates
  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((reg) => {
          reg.addEventListener("updatefound", () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener("statechange", () => {
              if (installing.state === "installed" && navigator.serviceWorker.controller) {
                void reg.update();
              }
            });
          });
        })
        .catch(() => {
          // Ignore registration errors in restricted contexts
        });
    }
  }, []);

  // Keep mobile/tablet status bar theme-color and iOS status bar style synced with theme
  useEffect(() => {
    if (typeof document === "undefined") return;
    const color = theme === "light" ? "#e8e6e1" : "#000000";
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]:not([media])');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = color;

    let appleMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="apple-mobile-web-app-status-bar-style"]',
    );
    if (!appleMeta) {
      appleMeta = document.createElement("meta");
      appleMeta.name = "apple-mobile-web-app-status-bar-style";
      document.head.appendChild(appleMeta);
    }
    appleMeta.content = theme === "light" ? "default" : "black-translucent";
  }, [theme]);

  // Screen Wake Lock during active games so phones/tablets don't dim mid-round
  useEffect(() => {
    if (typeof window === "undefined" || typeof navigator === "undefined") return;
    const isGameRoute =
      pathname?.startsWith("/play") ||
      (pathname?.startsWith("/games/") &&
        pathname !== "/games/logic-memory" &&
        pathname !== "/games/subject");
    if (!isGameRoute) return;

    const wl = (navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<WakeLockSentinelLike> };
    }).wakeLock;
    if (!wl) return;

    let sentinel: WakeLockSentinelLike | null = null;
    let active = true;

    const requestLock = async () => {
      if (!active || document.hidden) return;
      try {
        sentinel = await wl.request("screen");
      } catch {
        // Wake lock denied or unsupported in this browser state
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void requestLock();
      }
    };

    void requestLock();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisibility);
      if (sentinel && !sentinel.released) {
        void sentinel.release().catch(() => {});
      }
    };
  }, [pathname]);

  // Capture Android/Desktop install prompt or show once-only iOS Safari install guide
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isStandaloneMode() || hasSeenInstallPrompt()) return;

    if (isIosSafari()) {
      markInstallPromptSeen();
      queueMicrotask(() => setShowIosGuide(true));
      return;
    }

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
    setShowIosGuide(false);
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

  if (showIosGuide) {
    return (
      <div
        role="dialog"
        aria-modal="false"
        aria-label="Add OXYAIN to Home Screen"
        className="fixed inset-x-0 bottom-[calc(86px+env(safe-area-inset-bottom))] md:bottom-6 z-50 flex justify-center pl-[max(8vw,env(safe-area-inset-left))] pr-[max(8vw,env(safe-area-inset-right))] md:px-5 pointer-events-none animate-[oxyain-pop-in_240ms_cubic-bezier(0.22,1,0.36,1)]"
      >
        <div className="pointer-events-auto w-full max-w-[420px] rounded-[24px] bg-[#121214]/95 backdrop-blur-md border border-white/[0.14] p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[15px] font-bold text-white leading-tight">
                Install OXYAIN
              </p>
              <p className="mt-1 text-[13px] text-white/75 leading-snug">
                Tap Share, then Add to Home Screen for full-screen play.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissPrompt}
              aria-label="Dismiss install guide"
              className="h-9 w-9 shrink-0 rounded-full bg-white/[0.08] text-white/70 hover:text-white inline-flex items-center justify-center cursor-pointer"
            >
              <SFXMarkIcon className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={dismissPrompt}
            className="oxyain-btn-primary ios-touch w-full min-h-[44px] text-[14px] cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    );
  }

  if (!showInstallSheet || !deferredPrompt) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Install OXYAIN app"
      className="fixed inset-x-0 bottom-[calc(86px+env(safe-area-inset-bottom))] md:bottom-6 z-50 flex justify-center pl-[max(8vw,env(safe-area-inset-left))] pr-[max(8vw,env(safe-area-inset-right))] md:px-5 pointer-events-none animate-[oxyain-pop-in_240ms_cubic-bezier(0.22,1,0.36,1)]"
    >
      <div className="pointer-events-auto w-full max-w-[420px] rounded-[24px] bg-[#121214]/95 backdrop-blur-md border border-white/[0.14] p-4 flex flex-col gap-3">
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
