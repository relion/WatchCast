function cmsRenderGoogleSignInButton() {
    var el = document.querySelector(".cms-auth-bar .g-signin2");
    if (!el || el.getAttribute("data-cms-rendered")) return;
    if (typeof gapi === "undefined" || !gapi.signin2 || !gapi.signin2.render) {
        return;
    }
    gapi.signin2.render(el, { onsuccess: onSignIn });
    el.setAttribute("data-cms-rendered", "1");
}

function init_gapi() {
    if (typeof gapi !== 'undefined' && gapi.load) {
        gapi.load('auth2:signin2', function () {
            auth2 = gapi.auth2.init({});
            cmsRenderGoogleSignInButton();
            auth2.currentUser.listen(onUserChanged);
            var current = auth2.currentUser.get();
            if (current.isSignedIn()) {
                update_signed_in(current);
            }
        });
    }
}

// Initialize Google API when platform.js loads (CSP-compliant, no inline onload)
(function() {
    function checkGapi() {
        if (typeof gapi !== 'undefined' && gapi.load) {
            init_gapi();
        } else {
            // Retry after a short delay if gapi not yet loaded
            setTimeout(checkGapi, 100);
        }
    }
    // Start checking when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', checkGapi);
    } else {
        checkGapi();
    }
})();

function onSignIn(googleUser) {
    update_signed_in(googleUser);
}

function signOut() {
    gapi.auth2.getAuthInstance().signOut().then(function () {
        update_not_signed_in();
    });
}

function onUserChanged(googleUser) {
    if (!googleUser.isSignedIn()) {
        update_not_signed_in();
    } else {
        update_signed_in(googleUser);
    }
};

var gsi = undefined;
var gso = undefined;

function create_signin_top_el()
{
    var st = document.createElement("table");
    st.setAttribute("class", "cms-auth-bar");
    //
    var tr = document.createElement("tr");
    st.appendChild(tr);
    //
    var td = document.createElement("td");
    td.setAttribute("class", "cms-auth-bar__label");
    td.textContent = "CMS editor:";
    tr.appendChild(td);
    //
    td = document.createElement("td");
    td.setAttribute("class", "cms-auth-bar__sign-in-cell");
    var d = document.createElement("div");
    d.setAttribute("class", "g-signin2");
    d.setAttribute("data-onsuccess", "onSignIn");
    td.appendChild(d);
    tr.appendChild(td);
    //
    td = document.createElement("td");
    gsi = document.createElement("div");
    gsi.setAttribute("id", "gsi");
    gsi.setAttribute("class", "cms-auth-bar__status");
    gsi.textContent = "Sign in with Google to edit and save time marks.";
    td.appendChild(gsi);
    tr.appendChild(td);
    //
    td = document.createElement("td");
    gso = document.createElement("div");
    gso.setAttribute("id", "gso");
    gso.setAttribute("class", "cms-auth-bar__sign-out");
    gso.hidden = "hidden";
    var a = document.createElement("a");
    a.setAttribute("href", "#");
    a.innerHTML = "Sign out";
    a.setAttribute("onclick", "signOut();");
    gso.appendChild(a);
    td.appendChild(gso);
    tr.appendChild(td);
    //
    var header = document.querySelector(".cms-page__header");
    if (header) {
      header.appendChild(st);
    } else {
      document.body.insertBefore(st, document.body.firstChild);
    }
    cmsRenderGoogleSignInButton();
}

if (
  (typeof cms_show_google_signin !== "undefined" && cms_show_google_signin) ||
  do_edit
) {
  create_signin_top_el();
}

function update_not_signed_in() {
    if (!gsi) return;
    gsi.textContent = "Sign in with Google to edit and save time marks.";
  if (gso) gso.hidden = "hidden";
    if (typeof cmsOnGoogleSignedOut === "function") {
      cmsOnGoogleSignedOut();
    }
}

var google_user_profile;

function update_signed_in(googleUser) {
    google_user_profile = googleUser.getBasicProfile();
    var email = google_user_profile.getEmail();
    gsi.innerHTML =
      "Signed in as <b>" +
      google_user_profile.getName() +
      "</b> (<span style='color:blue'>" +
      email +
      "</span>)";
    gso.hidden = "";
    if (typeof cmsOnGoogleSignedIn === "function") {
      cmsOnGoogleSignedIn(email);
    } else {
      read_or_save_vid_json(true);
    }
}