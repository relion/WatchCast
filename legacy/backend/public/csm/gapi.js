function init_gapi() {
    if (typeof gapi !== 'undefined' && gapi.load) {
        gapi.load('auth2', function () {
            auth2 = gapi.auth2.init({});
            auth2.currentUser.listen(onUserChanged);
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
    if (!googleUser.getId()) {
        update_not_signed_in();
    }
};

var gsi = undefined;
var gso = undefined;

function create_signin_top_el()
{
    var st = document.createElement("table");
    st.setAttribute("style", "border: 0; margin-bottom: 6px;");
    //
    var tr = document.createElement("tr");
    st.appendChild(tr);
    //
    var td = document.createElement("td");
    var d = document.createElement("div");
    d.setAttribute("class", "g-signin2");
    d.setAttribute("data-onsuccess", "onSignIn");
    td.appendChild(d);
    tr.appendChild(td);
    //
    td = document.createElement("td");
    gsi = document.createElement("div");
    gsi.setAttribute("id", "gsi");
    gsi.innerHTML = "&nbsp;Not signed-In.";
    td.appendChild(gsi);
    tr.appendChild(td);
    //
    td = document.createElement("td");
    gso = document.createElement("div");
    gso.setAttribute("id", "gso");
    var a = document.createElement("a");
    a.setAttribute("href", "#");
    a.innerHTML = "Sign out";
    a.setAttribute("onclick", "signOut();");
    gso.appendChild(a);
    td.appendChild(gso);
    tr.appendChild(td);
    //
    document.body.insertBefore(st, document.body.firstChild);
}

if (do_edit) create_signin_top_el();

function update_not_signed_in() {
    gsi.innerHTML = "<b>&nbsp;Please sign-In.</b>";
    gso.hidden = "hidden";
}

var google_user_profile;

function update_signed_in(googleUser) {
    google_user_profile = googleUser.getBasicProfile();
    gsi.innerHTML = "&nbsp;as <b>" + google_user_profile.getName() + "</b> (<span style='color:blue'>" + google_user_profile.getEmail() + "</span>)";
    gso.hidden = "";
    //
    read_or_save_vid_json(true);
    //
}
