import { useCallback, useEffect, useRef, useState } from "react";
import { CMS_GOOGLE_CLIENT_ID } from "./config";
import {
  cmsCanUseEditToggle,
  cmsLocalhostEditQuery,
  cmsMayEditWithAccount,
  cmsParseGoogleJwt,
  cmsUrlHasEditParam,
} from "./authUtils";
const CREDENTIAL_KEY = "cms_google_credential";

export default function CmsAuthBar({
  editModeEnabled,
  onEditModeChange,
  onAuthChange,
  onEditToggleAudit,
}) {
  const [profile, setProfile] = useState(null);
  const [statusHtml, setStatusHtml] = useState(
    "Sign in with Google to edit and save time marks.",
  );
  const [showBar, setShowBar] = useState(false);
  const [showSignOut, setShowSignOut] = useState(false);
  const btnRef = useRef(null);
  const editCheckboxRef = useRef(null);

  const refreshEditGate = useCallback(
    (p, checkboxChecked) => {
      const mayToggle = cmsCanUseEditToggle(p);
      if (editCheckboxRef.current) {
        editCheckboxRef.current.disabled = !mayToggle;
        if (!p && !cmsLocalhostEditQuery()) {
          editCheckboxRef.current.checked = false;
        }
      }
      const editMode = mayToggle && checkboxChecked;
      onAuthChange(p, editMode);
    },
    [onAuthChange],
  );

  const showSignedIn = useCallback(
    (p, accessDenied) => {
      setShowBar(true);
      setShowSignOut(true);
      if (accessDenied) {
        setStatusHtml(
          `Signed in as <b>${p.name}</b> (<span style="color:blue">${p.email}</span>). This Google account does not have CMS edit access.`,
        );
      } else {
        setStatusHtml(
          `Signed in as <b>${p.name}</b> (<span style="color:blue">${p.email}</span>)`,
        );
      }
    },
    [],
  );

  const handleCredential = useCallback(
    (credential) => {
      const data = cmsParseGoogleJwt(credential);
      if (!data?.email) return;
      try {
        sessionStorage.setItem(CREDENTIAL_KEY, credential);
      } catch {
        /* ignore */
      }
      const p = { email: data.email, name: data.name || data.email };
      setProfile(p);
      showSignedIn(p, !cmsMayEditWithAccount(p.email));
      refreshEditGate(p, editCheckboxRef.current?.checked ?? false);
    },
    [refreshEditGate, showSignedIn],
  );

  const renderGoogleButton = useCallback(() => {
    const g = window.google;
    if (!btnRef.current || !g?.accounts?.id) return;
    g.accounts.id.initialize({
      client_id: CMS_GOOGLE_CLIENT_ID,
      callback: (response) => {
        if (response.credential) handleCredential(response.credential);
      },
      auto_select: false,
    });
    btnRef.current.innerHTML = "";
    g.accounts.id.renderButton(btnRef.current, {
      theme: "outline",
      size: "medium",
      text: "signin_with",
    });
  }, [handleCredential]);

  useEffect(() => {
    if (cmsLocalhostEditQuery()) {
      setShowBar(true);
      setStatusHtml(
        "<b>Localhost edit</b> (<code>?edit=1</code>) — no Google sign-in required.",
      );
      setShowSignOut(false);
      onEditModeChange(true);
      refreshEditGate(null, true);
    }
  }, []);

  useEffect(() => {
    const shouldShow =
      cmsLocalhostEditQuery() ||
      cmsUrlHasEditParam() ||
      !!profile ||
      (() => {
        try {
          return !!sessionStorage.getItem(CREDENTIAL_KEY);
        } catch {
          return false;
        }
      })();
    setShowBar(shouldShow);
  }, [profile]);

  useEffect(() => {
    const scriptId = "google-gsi-client";
    if (!document.getElementById(scriptId)) {
      const s = document.createElement("script");
      s.id = scriptId;
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.defer = true;
      document.head.appendChild(s);
    }
    const t = window.setInterval(() => {
      if (window.google?.accounts?.id) {
        window.clearInterval(t);
        renderGoogleButton();
        try {
          const token = sessionStorage.getItem(CREDENTIAL_KEY);
          if (token) {
            const data = cmsParseGoogleJwt(token);
            if (data?.email && (!data.exp || data.exp * 1000 >= Date.now())) {
              const p = {
                email: data.email,
                name: data.name || data.email,
              };
              setProfile(p);
              showSignedIn(p);
              refreshEditGate(p, editCheckboxRef.current?.checked ?? false);
            }
          }
        } catch {
          /* ignore */
        }
      }
    }, 100);
    return () => window.clearInterval(t);
  }, [renderGoogleButton, refreshEditGate, showSignedIn]);

  const signOut = () => {
    try {
      sessionStorage.removeItem(CREDENTIAL_KEY);
    } catch {
      /* ignore */
    }
    window.google?.accounts?.id?.disableAutoSelect();
    setProfile(null);
    setStatusHtml("Sign in with Google to edit and save time marks.");
    setShowSignOut(false);
    renderGoogleButton();
    refreshEditGate(null, false);
    onEditModeChange(false);
    setShowBar(cmsUrlHasEditParam());
  };

  if (!showBar) return null;

  return (
    <table className="cms-auth-bar">
      <tbody>
        <tr>
          <td className="cms-auth-bar__label">CMS editor:</td>
          <td className="cms-auth-bar__edit-toggle">
            <label className="cms-auth-bar__edit-toggle-label">
              <input
                ref={editCheckboxRef}
                type="checkbox"
                className="cms-auth-bar__edit-checkbox"
                checked={editModeEnabled}
                disabled={!cmsCanUseEditToggle(profile)}
                onChange={(e) => {
                  const checked = e.target.checked;
                  onEditModeChange(checked);
                  onEditToggleAudit(checked);
                  refreshEditGate(profile, checked);
                }}
              />{" "}
              Enable editing
            </label>
          </td>
          <td className="cms-auth-bar__sign-in-cell">
            <div ref={btnRef} id="cms-google-signin-btn" className="cms-auth-bar__google-btn" />
          </td>
          <td className="cms-auth-bar__status">
            <div id="gsi" dangerouslySetInnerHTML={{ __html: statusHtml }} />
          </td>
          <td className="cms-auth-bar__sign-out" hidden={!showSignOut}>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                signOut();
              }}
            >
              Sign out
            </a>
          </td>
        </tr>
      </tbody>
    </table>
  );
}