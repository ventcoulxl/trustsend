"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export default function PwaPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Check if already in standalone mode
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;

    if (isStandalone) {
      setIsInstalled(true);
      return;
    }

    // Register Service Worker
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker
          .register("/sw.js")
          .then((registration) => {
            console.log("PWA Service Worker registered with scope:", registration.scope);
          })
          .catch((error) => {
            console.warn("PWA Service Worker registration failed:", error);
          });
      });
    }

    // Check if user dismissed prompt recently
    const dismissed = sessionStorage.getItem("pwa_install_dismissed");

    // Check iOS device
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    const isSafari =
      /safari/.test(userAgent) &&
      !/chrome|crios|fxios|optios|edgios/.test(userAgent);

    if (isIosDevice && isSafari && !isStandalone && !dismissed) {
      setIsIos(true);
      setShowPrompt(true);
    }

    // Listen to native beforeinstallprompt (Android / Chrome / Edge)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (!dismissed) {
        setShowPrompt(true);
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    window.addEventListener("appinstalled", () => {
      setIsInstalled(true);
      setShowPrompt(false);
      setDeferredPrompt(null);
      console.log("PWA was successfully installed");
    });

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (isIos) {
      setShowIosGuide(true);
      return;
    }

    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShowPrompt(false);
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    setShowIosGuide(false);
    sessionStorage.setItem("pwa_install_dismissed", "true");
  };

  if (isInstalled || !showPrompt) {
    return null;
  }

  return (
    <>
      {/* Floating PWA Install Bar */}
      <aside
        aria-label="PWA Install Banner"
        style={{
          position: "fixed",
          bottom: "16px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "calc(100% - 32px)",
          maxWidth: "440px",
          backgroundColor: "#ffffff",
          borderRadius: "16px",
          padding: "12px 16px",
          boxShadow: "0 10px 25px -5px rgba(0, 51, 255, 0.2), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
          border: "1px solid #e2e8f0",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          zIndex: 9999,
          animation: "pwaSlideUp 0.3s ease-out forwards",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1, minWidth: 0 }}>
          <img
            src="/trustwallet.png"
            alt="Trust Wallet"
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "10px",
              objectFit: "contain",
              boxShadow: "0 2px 6px rgba(0, 51, 255, 0.2)",
              flexShrink: 0,
            }}
          />
          <div style={{ overflow: "hidden" }}>
            <div
              style={{
                fontSize: "0.88rem",
                fontWeight: 700,
                color: "#0f172a",
                lineHeight: "1.2",
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
                overflow: "hidden",
              }}
            >
              Trust Wallet
            </div>
            <div
              style={{
                fontSize: "0.75rem",
                color: "#64748b",
                lineHeight: "1.2",
                marginTop: "2px",
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
                overflow: "hidden",
              }}
            >
              {"Installer sur l'écran d'accueil"}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
          <button
            onClick={handleInstallClick}
            type="button"
            style={{
              backgroundColor: "#0033ff",
              color: "#ffffff",
              border: "none",
              borderRadius: "9999px",
              padding: "7px 15px",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: "pointer",
              transition: "transform 0.1s ease, background-color 0.15s ease",
            }}
          >
            Installer
          </button>
          <button
            onClick={handleDismiss}
            type="button"
            title="Fermer"
            aria-label="Fermer"
            style={{
              background: "transparent",
              border: "none",
              color: "#94a3b8",
              fontSize: "1.1rem",
              padding: "4px 8px",
              cursor: "pointer",
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>
      </aside>

      {/* iOS Safari Step-by-Step Modal */}
      {showIosGuide && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowIosGuide(false)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 10000,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "20px",
              padding: "24px 20px 20px 20px",
              maxWidth: "420px",
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              textAlign: "center",
            }}
          >
            <img
              src="/trustwallet.png"
              alt="Trust Wallet"
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "14px",
                margin: "0 auto 12px auto",
                display: "block",
              }}
            />
            <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#0f172a", margin: "0 0 6px 0" }}>
              Installer sur votre iPhone
            </h2>
            <p style={{ fontSize: "0.83rem", color: "#64748b", margin: "0 0 16px 0" }}>
              {"Pour installer cette application sur votre écran d'accueil :"}
            </p>

            <div
              style={{
                backgroundColor: "#f8fafc",
                borderRadius: "12px",
                padding: "12px 14px",
                textAlign: "left",
                fontSize: "0.85rem",
                color: "#1e293b",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                marginBottom: "18px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span
                  style={{
                    backgroundColor: "#e0e7ff",
                    color: "#0033ff",
                    width: "24px",
                    height: "24px",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 700,
                    fontSize: "0.8rem",
                    flexShrink: 0,
                  }}
                >
                  1
                </span>
                <span>
                  Appuyez sur le bouton <strong>Partager</strong>{" "}
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#0033ff"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ display: "inline-block", verticalAlign: "-2px", marginLeft: "2px" }}
                  >
                    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                    <polyline points="16 6 12 2 8 6" />
                    <line x1="12" y1="2" x2="12" y2="15" />
                  </svg>{" "}
                  en bas de Safari
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span
                  style={{
                    backgroundColor: "#e0e7ff",
                    color: "#0033ff",
                    width: "24px",
                    height: "24px",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 700,
                    fontSize: "0.8rem",
                    flexShrink: 0,
                  }}
                >
                  2
                </span>
                <span>
                  {"Faites défiler et appuyez sur "}
                  <strong>{"« Sur l'écran d'accueil » ➕"}</strong>
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowIosGuide(false)}
              type="button"
              style={{
                width: "100%",
                backgroundColor: "#0033ff",
                color: "#ffffff",
                border: "none",
                borderRadius: "12px",
                padding: "10px",
                fontSize: "0.9rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Compris !
            </button>
          </div>
        </div>
      )}
    </>
  );
}
