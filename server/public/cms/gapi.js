var gsi = undefined;
var gso = undefined;
var google_user_profile;
var cmsGoogleSignInBtnEl = undefined;
var cmsEditModeCheckboxEl = undefined;
var cmsAuthBarEl = undefined;

function cmsGetGoogleClientId() {
  var meta = document.querySelector('meta[name="google-signin-client_id"]');
  return meta ? (meta.getAttribute("content") || "").trim() : "";
}

function cmsParseGoogleJwt(token) {
  try {
    var payload = token.split(".")[1];
    if (!payload) return null;
    var base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    var pad = base64.length % 4;
    if (pad) base64 += "====".slice(0, 4 - pad);
    return JSON.parse(atob(base64));
  } catch (e) {
    console.error("[cms] Google JWT parse failed", e);
    return null;
  }
}

function cmsSetGoogleProfileFromJwt(data) {
  var email = data.email || "";
  var name = data.name || email;
  google_user_profile = {
    getEmail: function () {
      return email;
    },
    getName: function () {
      return name;
    },
  };
  return email;
}

function cmsSetSignInButtonVisible(show) {
  var cell = document.querySelector(".cms-auth-bar__sign-in-cell");
  if (cell) cell.hidden = !show;
}

function cmsRenderGoogleSignInButton() {
  if (!cmsGoogleSignInBtnEl || !window.google || !google.accounts || !google.accounts.id) {
    return;
  }
  var clientId = cmsGetGoogleClientId();
  if (!clientId) {
    console.error("[cms] Missing google-signin-client_id meta tag");
    return;
  }
  cmsGoogleSignInBtnEl.innerHTML = "";
  google.accounts.id.initialize({
    client_id: clientId,
    callback: cmsHandleGoogleCredential,
    auto_select: false,
  });
  google.accounts.id.renderButton(cmsGoogleSignInBtnEl, {
    theme: "outline",
    size: "medium",
    text: "signin_with",
  });
}

function cmsHasValidStoredCredential() {
  var token;
  try {
    token = sessionStorage.getItem("cms_google_credential");
  } catch (e) {
    return false;
  }
  if (!token) return false;
  var data = cmsParseGoogleJwt(token);
  if (!data || !data.email) return false;
  if (data.exp && data.exp * 1000 < Date.now()) {
    return false;
  }
  return true;
}

function cmsIsSignedIn() {
  return typeof google_user_profile !== "undefined" && !!google_user_profile;
}

function cmsShouldShowAuthBar() {
  if (typeof cmsUrlHasEditParam === "function" && cmsUrlHasEditParam()) {
    return true;
  }
  return cmsIsSignedIn() || cmsHasValidStoredCredential();
}

function cmsUpdateAuthBarVisibility() {
  if (cmsShouldShowAuthBar()) {
    if (!cmsAuthBarEl) {
      create_signin_top_el();
    } else {
      cmsAuthBarEl.hidden = false;
    }
  } else if (cmsAuthBarEl) {
    cmsAuthBarEl.hidden = true;
  }
}

function cmsShowSignedInUi(email, name) {
  cmsUpdateAuthBarVisibility();
  if (!gsi) return;
  gsi.innerHTML =
    "Signed in as <b>" +
    name +
    "</b> (<span style='color:blue'>" +
    email +
    "</span>)";
  if (gso) gso.hidden = "";
  cmsSetSignInButtonVisible(false);
}

function cmsHandleGoogleCredential(response) {
  if (!response || !response.credential) return;
  var data = cmsParseGoogleJwt(response.credential);
  if (!data || !data.email) {
    console.error("[cms] Google sign-in: no email in credential");
    return;
  }
  try {
    sessionStorage.setItem("cms_google_credential", response.credential);
  } catch (e) {}
  var email = cmsSetGoogleProfileFromJwt(data);
  cmsShowSignedInUi(email, data.name || email);
  if (typeof cmsOnGoogleSignedIn === "function") {
    cmsOnGoogleSignedIn(email);
  } else if (typeof read_or_save_vid_json === "function") {
    read_or_save_vid_json(true);
  }
}

function cmsTryRestoreGoogleSession() {
  var token;
  try {
    token = sessionStorage.getItem("cms_google_credential");
  } catch (e) {
    return;
  }
  if (!token) return;
  var data = cmsParseGoogleJwt(token);
  if (!data || !data.email) return;
  if (data.exp && data.exp * 1000 < Date.now()) {
    try {
      sessionStorage.removeItem("cms_google_credential");
    } catch (e2) {}
    return;
  }
  var email = cmsSetGoogleProfileFromJwt(data);
  cmsShowSignedInUi(email, data.name || email);
  if (typeof cmsOnGoogleSignedIn === "function") {
    cmsOnGoogleSignedIn(email);
  }
}

function cmsInitGoogleSignIn() {
  cmsUpdateAuthBarVisibility();
  cmsRenderGoogleSignInButton();
  cmsTryRestoreGoogleSession();
  cmsUpdateAuthBarVisibility();
}

function signOut() {
  try {
    sessionStorage.removeItem("cms_google_credential");
  } catch (e) {}
  if (window.google && google.accounts && google.accounts.id) {
    google.accounts.id.disableAutoSelect();
  }
  google_user_profile = undefined;
  cmsSetSignInButtonVisible(true);
  cmsRenderGoogleSignInButton();
  update_not_signed_in();
  cmsUpdateAuthBarVisibility();
}

function create_signin_top_el() {
  if (cmsAuthBarEl) return;
  var st = document.createElement("table");
  st.setAttribute("class", "cms-auth-bar");
  cmsAuthBarEl = st;
  var tr = document.createElement("tr");
  st.appendChild(tr);

  var td = document.createElement("td");
  td.setAttribute("class", "cms-auth-bar__label");
  td.textContent = "CMS editor:";
  tr.appendChild(td);

  td = document.createElement("td");
  td.setAttribute("class", "cms-auth-bar__edit-toggle");
  var editLabel = document.createElement("label");
  editLabel.setAttribute("class", "cms-auth-bar__edit-toggle-label");
  cmsEditModeCheckboxEl = document.createElement("input");
  cmsEditModeCheckboxEl.setAttribute("type", "checkbox");
  cmsEditModeCheckboxEl.setAttribute("class", "cms-auth-bar__edit-checkbox");
  cmsEditModeCheckboxEl.disabled = true;
  cmsEditModeCheckboxEl.addEventListener("change", function () {
    if (typeof cmsOnEditModeCheckboxChanged === "function") {
      cmsOnEditModeCheckboxChanged();
    }
  });
  editLabel.appendChild(cmsEditModeCheckboxEl);
  editLabel.appendChild(document.createTextNode(" Enable editing"));
  td.appendChild(editLabel);
  tr.appendChild(td);

  td = document.createElement("td");
  td.setAttribute("class", "cms-auth-bar__sign-in-cell");
  cmsGoogleSignInBtnEl = document.createElement("div");
  cmsGoogleSignInBtnEl.setAttribute("id", "cms-google-signin-btn");
  cmsGoogleSignInBtnEl.setAttribute("class", "cms-auth-bar__google-btn");
  td.appendChild(cmsGoogleSignInBtnEl);
  tr.appendChild(td);

  td = document.createElement("td");
  gsi = document.createElement("div");
  gsi.setAttribute("id", "gsi");
  gsi.setAttribute("class", "cms-auth-bar__status");
  gsi.textContent = "Sign in with Google to edit and save time marks.";
  td.appendChild(gsi);
  tr.appendChild(td);

  td = document.createElement("td");
  gso = document.createElement("div");
  gso.setAttribute("id", "gso");
  gso.setAttribute("class", "cms-auth-bar__sign-out");
  gso.hidden = "hidden";
  var a = document.createElement("a");
  a.setAttribute("href", "#");
  a.innerHTML = "Sign out";
  a.addEventListener("click", function (ev) {
    ev.preventDefault();
    signOut();
  });
  gso.appendChild(a);
  td.appendChild(gso);
  tr.appendChild(td);

  var header = document.querySelector(".cms-page__header");
  if (header) {
    header.appendChild(st);
  } else {
    document.body.insertBefore(st, document.body.firstChild);
  }
  cmsRenderGoogleSignInButton();
}

function update_not_signed_in() {
  if (!gsi) return;
  gsi.textContent = "Sign in with Google to edit and save time marks.";
  if (gso) gso.hidden = "hidden";
  cmsSetSignInButtonVisible(true);
  if (typeof cmsOnGoogleSignedOut === "function") {
    cmsOnGoogleSignedOut();
  }
}

(function waitForGoogleIdentity() {
  if (window.google && google.accounts && google.accounts.id) {
    cmsInitGoogleSignIn();
  } else {
    setTimeout(waitForGoogleIdentity, 100);
  }
})();