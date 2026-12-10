import React, { useState } from "react";
import umpLogo from "../ump-logo.png";

export default function Footer() {
  const [logoError, setLogoError] = useState(false);

  return (
    <footer className="gsp-institutional-footer">
      <div className="gsp-footer-inner">
        <div className="gsp-footer-signature">
          {!logoError ? (
            <img
              src={umpLogo}
              alt="UMP - ENIAD"
              className="gsp-footer-watermark-logo"
              onError={() => setLogoError(true)}
            />
          ) : (
            <span className="gsp-footer-monogram">UMP • ENIAD</span>
          )}

          <div className="gsp-footer-identity">
            <span className="gsp-footer-univ">
              Université Mohammed Premier — Oujda
            </span>
            <span className="gsp-footer-school">
              École Nationale de l&apos;Intelligence Artificielle et du Digital • Berkane
            </span>
          </div>
        </div>

        <div className="gsp-footer-meta">
          <span>GoStudyPortfolio • Hybrid AES-256-GCM &amp; zkSync Era Sepolia Protocol</span>
          <span className="gsp-footer-motto">
            Savoir • Innovation • Souveraineté Numérique
          </span>
        </div>
      </div>
    </footer>
  );
}