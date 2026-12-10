function video_durationchanged_handler() {
  var ct = this.currentTime.toHHMMSS();
  var dt = this.duration.toHHMMSS();
  var str = ct + "/" + dt;
  if (ct == dt) {
    str = "Ended: " + dt;
    this.play_pause_button.innerText = "Play";
    if (!this._cmsLoggedPlaybackEnded) {
      this._cmsLoggedPlaybackEnded = true;
      if (typeof cmsOperatorLog === "function") {
        cmsOperatorLog("song_playback_ended", cmsVideoContext(this));
      }
    }
  } else if (this._cmsLoggedPlaybackEnded) {
    this._cmsLoggedPlaybackEnded = false;
  }
  this.controls_line_div.getElementsByClassName("cms-video__clock")[0].innerText =
    str;
  //
  time_bar_video_durationchanged_handler(this);
}

Number.prototype.toHHMMSS = function (no_hsec) {
  var sec_num = parseInt(this, 10);
  var hours = Math.floor(sec_num / 3600);
  var minutes = Math.floor(sec_num / 60) % 60;
  var seconds = sec_num % 60;
  var hsec = parseInt((this - Math.floor(this)) * 100);

  var res = "";
  if (hours != 0) res = ("" + hours).padStart(2, "0") + ":";
  res += pad_2_digits("" + minutes) + ":" + pad_2_digits("" + seconds);
  if (!no_hsec) res += "," + pad_2_digits("" + hsec);
  return res;
};

function pad_2_digits(n) {
  if (n < 10) str = "0";
  else str = "";
  str += n;
  return str;
}

var vid_error_handler = function (e) {
  var err_msg;
  /*
  switch (e.eventPhase) {
    case 1:
      err_msg = "Video playback was aborted.";
      break;
    case 2:
      err_msg = "A network error caused the video download to fail part-way.";
      break;
    case 3:
      err_msg =
        "The video playback was aborted due to a corruption problem or because the video used features your browser did not support.";
      break;
    case 4:
      err_msg =
        "The video could not be loaded, either because the server or network failed or because the format is not supported.";
      break;
    default:
      err_msg = "An unknown error occurred.";
      break;
  }
  */
  err_msg =
    "error.code: " + this.error.code + " details: " + this.error.message;
  var d = document.createElement("div");
  d.setAttribute("class", "cms-video__error-wrap");
  var s = document.createElement("span");
  d.appendChild(s);
  s.setAttribute("class", "cms-video__error");
  s.innerHTML =
    "Error in " +
    this.id +
    ": <span class='cms-video__error-detail'>" +
    err_msg +
    "</span>";
  this.parentElement.parentElement.replaceChild(d, this.parentElement);
  available_videos--;
  update_available_videos();
};

function cmsVideoListEl() {
  return (
    document.getElementById("cms-video-list") || document.body
  );
}

function cmsVideoCountEl() {
  return (
    document.getElementById("cms-video-count") ||
    document.getElementById("videos_avalable_info")
  );
}

function update_available_videos() {
  var countEl = cmsVideoCountEl();
  if (!countEl) return;
  countEl.innerText =
    available_videos +
    (available_videos == total_videos ? "" : " / " + total_videos) +
    " videos available.";
}

var total_videos, available_videos;

function set_video_start_time(v, seconds) {
  if (seconds == null) return;
  v.already_set_start_time = false;
  v.oncanplay = function () {
    if (!this.already_set_start_time) {
      this.currentTime = seconds;
      this.already_set_start_time = true;
    }
  };
}

var global_vid_json;
var vid_width = 480;

function video_set_dim(v, rotation) {
  var r = v.json.width / v.json.height;
  if (rotation == "-90" || rotation == "90") {
    v.style.setProperty(
      "transform",
      "scale(" + (r > 1 ? r : 1 / r) + ")" + " " + "rotate(" + rotation + "deg)"
    );
    v.setAttribute("height", vid_width * r);
  } else {
    v.setAttribute("height", vid_width / r);
  }
  v.setAttribute("width", vid_width);
}

let options = {
  root: null,
  rootMargin: "300px",
  threshold: 1.0,
};

let observer = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) entry.target.setAttribute("preload", "metadata");
  });
}, options);

function add_videos(parent) {
  parent.innerHTML = "";
  available_videos = total_videos = global_vid_json.length;
  var v_i;
  for (v_i = 0; v_i < global_vid_json.length; v_i++) {
    var v_json = global_vid_json[v_i];
    //
    var v_container = document.createElement("article");
    v_container.setAttribute("class", "cms-video");
    parent.appendChild(v_container);
    //
    var v_h1 = document.createElement("h1");
    v_h1.setAttribute("class", "cms-video__title");
    v_h1.setAttribute("dir", "auto");
    v_h1.innerHTML = v_json.h1;
    v_container.appendChild(v_h1);
    //
    var v_h2 = document.createElement("p");
    v_h2.setAttribute("class", "cms-video__date");
    v_h2.setAttribute("dir", "auto");
    v_h2.innerHTML = v_json.h2;
    v_container.appendChild(v_h2);
    //
    if (v_json.header_div != null) {
      var header_div = document.createElement("div");
      header_div.setAttribute("class", "cms-video__prologue");
      header_div.innerHTML = v_json.header_div;
      v_container.appendChild(header_div);
    }
    //
    var v = document.createElement("video");
    v.setAttribute("class", "cms-video__player");
    //v.setAttribute("z-index", -5);
    v.v_i = v_i;
    v.json = v_json;
    v.just_paused = 0;
    v.setAttribute("id", "v" + (v_i + 1));
    // v.setAttribute("width", vid_width);
    // v.setAttribute("height", (vid_width / v_json.width) * v_json.height);
    video_set_dim(v, 0);
    //v.setAttribute("controls", "");
    v.setAttribute("preload", "none"); // metadata"auto"
    observer.observe(v);
    var v_canvas_src = document.createElement("source");
    v_canvas_src.setAttribute(
      "src",
      v_json.GId.startsWith("/public/")
        ? "http://faithbit.s3.amazonaws" +
            (false ? "-local" : "") +
            ".com" +
            v_json.GId
        : v_json.GId.startsWith("/MM/")
        ? (location.hostname === "localhost" ||
          location.hostname === "127.0.0.1"
            ? "http://localhost:" + (window.location.port || "8089")
            : window.location.origin) + v_json.GId
        : "https://drive.google.com/uc?export=download&id=" + v_json.GId
    );
    v_canvas_src.setAttribute("type", v_json.mime_type);
    v.appendChild(v_canvas_src);
    //
    v.ontimeupdate = video_durationchanged_handler;
    v.addEventListener("canplay", function () {
      _update_time_bar_marks(this); // lilo: need to have this as first parameter.
    });
    // v_canvas_video.oncanplay = _update_time_bar_marks;
    v.ondurationchange = video_durationchanged_handler;
    v.onended = video_durationchanged_handler; // later.. do also something else..
    v.addEventListener("error", vid_error_handler, true);
    set_video_start_time(v, v_json.start_time);
    //
    v_container.appendChild(v);
    //
    var controls_line_container = create_controls_lines(v);
    v_container.appendChild(controls_line_container);
    //
    var d3 = document.createElement("div");
    d3.setAttribute("class", "cms-video__subtitle-overlay");
    d3.style.top = "-" + (v.height + 30) + "px";
    var c = document.createElement("canvas");
    c.setAttribute("id", "c" + (v_i + 1));
    c.setAttribute("width", vid_width);
    c.setAttribute("height", v.height - 60);
    c.innerText =
      "This text is displayed if your browser does not support HTML5 Canvas.";
    d3.appendChild(c);
    v.parentNode.appendChild(d3);
    //
    var fm = v_json.floating_msg;
    if (fm != null) {
      set_floating_text_on_video(c, fm.msg, fm.x, fm.y);
    }

    var canvases_container = document.createElement("div");
    canvases_container.setAttribute("class", "cms-video__timebars");
    //
    var tree_menue_div = document.createElement("div");
    tree_menue_div.setAttribute("class", "cms-video__timebar-layer");
    var ctb1 = _create_time_bar_canvas(0, "yellow");
    tree_menue_div.appendChild(ctb1);
    canvases_container.appendChild(tree_menue_div);
    //
    var timebar_marks_layer = document.createElement("div");
    timebar_marks_layer.setAttribute("class", "cms-video__timebar-layer");
    var ctb2 = _create_time_bar_canvas(1, null);
    timebar_marks_layer.appendChild(ctb2);
    canvases_container.appendChild(timebar_marks_layer);
    //
    var d10 = document.createElement("div");
    d10.setAttribute("class", "cms-video__timebar-layer");
    var ctb3 = _create_time_bar_canvas(2, null);
    ctb3.v = v;
    d10.appendChild(ctb3);
    canvases_container.appendChild(d10);
    //
    var d12 = document.createElement("div");
    d12.setAttribute("class", "cms-video__timebar-layer");
    var ctb4 = _create_time_bar_canvas(3, null);
    ctb4.v = v;
    d12.appendChild(ctb4);
    canvases_container.appendChild(d12);
    //
    var d11 = document.createElement("div");
    d11.setAttribute("class", "cms-video__timebar-layer");
    var topmost_time_bar_canvas = _create_time_bar_canvas(4, null);
    topmost_time_bar_canvas.style.cursor = "pointer";
    topmost_time_bar_canvas.v = v;
    topmost_time_bar_canvas.addEventListener("click", time_bar_click_handler);
    topmost_time_bar_canvas.onmousemove = time_bar_mousemove_handler;
    topmost_time_bar_canvas.onmouseout = time_bar_mouseout_handler;
    d11.appendChild(topmost_time_bar_canvas);
    canvases_container.appendChild(d11);
    //
    v.parentNode.appendChild(canvases_container);
    ctb1.i = 1;
    v.time_bar1 = ctb1; // 0 - green - leaves a mark on the parts we watched on the time bar.
    ctb2.i = 2;
    v.time_bar2 = ctb2; // 1 - time marks
    ctb3.i = 3;
    v.time_bar3 = ctb3; // 2 - orange
    ctb4.i = 4;
    v.time_bar4 = ctb4; // 3 - red - current playing position.
    topmost_time_bar_canvas.i = 5;
    v.time_bar5 = topmost_time_bar_canvas; // 4 - pink - when current position is a time-mark.

    var mark_container = document.createElement("div");
    mark_container.v = v;
    mark_container.setAttribute("class", "cms-video__marks-panel");
    v.parentNode.appendChild(mark_container);
    v.mark_container = mark_container;

    if (v_json.time_marks != null) {
      create_time_marks_buttons(v, null);
    }
    //
    if (false) {
      var recommend_container = create_recommend_div();
      v.parentNode.appendChild(recommend_container);
      //
      var cat_header_container = document.createElement("div");
      cat_header_container.setAttribute("class", "cms-video__category-line");
      var path_title = document.createElement("span");
      var path_container = document.createElement("span");
      if (v.json.cat_path_str != null) {
        path_container.innerHTML = v.json.cat_path_str;
      } else {
        path_container.innerHTML = "Choose Category";
      }
      path_title.innerHTML = "Category:";
      path_container.setAttribute("class", "cms-video__category-path");
      path_container.v = v;
      cat_header_container.appendChild(path_title);
      cat_header_container.appendChild(path_container);
      v.parentNode.appendChild(cat_header_container);
      //
      var tree_menue_div = document.createElement("div");
      v.parentNode.appendChild(tree_menue_div);
      //
      path_container.cat_sel_div = tree_menue_div;
      path_container.onclick = function () {
        if (cat_root_ul.parentElement == this.cat_sel_div) {
          cat_root_ul.remove();
        } else {
          this.cat_sel_div.appendChild(cat_root_ul);
        }
        cat_root_ul.pathContainer = this;
      };
    }
  }
  //
  update_available_videos();
}

function create_controls_lines(v) {
  var controls_line_container = document.createElement("div");
  v.controls_line_div = controls_line_container;
  controls_line_container.setAttribute("class", "cms-video__controls");
  var currentTime_span = document.createElement("span");
  currentTime_span.setAttribute("class", "cms-video__clock");
  controls_line_container.appendChild(currentTime_span);
  //
  var play_pause_button = create_next_video_control_button(
    controls_line_container,
    "Play",
    v
  );
  play_pause_button.onclick = play_pause_button_handler;
  play_pause_button.classList.add("cms-video__control-btn--play");
  v.play_pause_button = play_pause_button;

  //
  create_next_video_control_button(
    controls_line_container,
    "Restart",
    v
  ).onclick = restart_click_handler;

  if (do_edit) {
    create_next_video_control_button(
      controls_line_container,
      "-3 sec.",
      v
    ).onclick = skip_back_click_handler;
    create_next_video_control_button(
      controls_line_container,
      "+2 sec.",
      v
    ).onclick = skip_forward_click_handler;
    //
    var add_mark_button = create_next_video_control_button(
      controls_line_container,
      "Mark",
      v
    );
    add_mark_button.setAttribute(
      "class",
      "cms-video__control-btn cms-video__control-btn--add-mark"
    );
    add_mark_button.onclick = add_mark_button_click_handler;
    //
    var rotate_select = document.createElement("select");
    rotate_select.setAttribute("class", "cms-video__rotation-select");
    rotate_select.style.setProperty("margin", "0 0 0 5px");
    controls_line_container.appendChild(rotate_select);
    rotate_select.v = v;
    var rotations = [0, 90, 180, -90];
    for (i in rotations) {
      var option = document.createElement("option");
      option.text = rotations[i];
      rotate_select.add(option);
    }

    rotate_select.value = "0"; //TODO from v.json
    video_set_dim(v, rotate_select.value);

    rotate_select.onchange = function () {
      this.v.style.setProperty("transform", "rotate(" + this.value + "deg)");
      video_set_dim(v, this.value);
      if (typeof cmsOperatorLog === "function") {
        cmsOperatorLog("video_rotation_changed", Object.assign(cmsVideoContext(this.v), {
          rotationDegrees: Number(this.value),
        }));
      }
    };
  }
  //
  return controls_line_container;
}

function create_recommend_div() {
  var rec_div = document.createElement("div");
  rec_div.setAttribute("class", "cms-video__rating");
  rec_div.innerHTML = "Recommend: ";
  var span_el = document.createElement("span");
  span_el.setAttribute("class", "cms-video__rating-scores");
  var i;
  for (i = -5; i <= 5; i++) {
    var number_el = document.createElement("span");
    number_el.setAttribute("class", "cms-video__rating-score");
    number_el.innerHTML = i;
    span_el.appendChild(number_el);
    var input_radio_el = document.createElement("input");
    input_radio_el.setAttribute("type", "radio");
    input_radio_el.setAttribute("name", "grade");
    input_radio_el.setAttribute("value", i);
    input_radio_el.innerHTML = i;
    span_el.appendChild(input_radio_el);
  }
  rec_div.appendChild(span_el);
  return rec_div;
}

function play_pause_button_handler() {
  if (this.innerText == "Play") {
    vid_play(this.v);
  } else {
    vid_pause(this.v);
  }
}

function restart_click_handler() {
  this.v.currentTime = 0;
  vid_play(this.v, { action: "video_restart" });
}

function skip_back_click_handler() {
  this.v.currentTime -= 3;
  if (typeof cmsOperatorLog === "function") {
    cmsOperatorLog("video_seek_relative", Object.assign(cmsVideoContext(this.v), {
      deltaSeconds: -3,
      timeSec: this.v.currentTime,
      timeLabel: cmsFormatTimeSec(this.v.currentTime),
    }));
  }
}

function skip_forward_click_handler() {
  this.v.currentTime += 10;
  if (typeof cmsOperatorLog === "function") {
    cmsOperatorLog("video_seek_relative", Object.assign(cmsVideoContext(this.v), {
      deltaSeconds: 10,
      timeSec: this.v.currentTime,
      timeLabel: cmsFormatTimeSec(this.v.currentTime),
    }));
  }
}

function add_mark_button_click_handler() {
  var extra_radius = 0; // 5
  if (
    get_tm(
      this.v.time_bar3,
      (this.v.currentTime * this.v.time_bar3.width) / this.v.duration,
      tm_img.width,
      extra_radius
    ) != null
  ) {
    alert("too close to an existing time mark.");
    //return;
  }
  if (typeof cmsOperatorLog === "function") {
    cmsOperatorLog("bookmark_create", Object.assign(cmsVideoContext(this.v), {
      timeSec: this.v.currentTime,
      timeLabel: cmsFormatTimeSec(this.v.currentTime),
    }));
  }
  add_mark(this);
}

function create_time_marks_buttons(v, edit_time) {
  var v_i = v.v_i;
  //var v = mb_el.v; // vid_json[i];

  v.mark_container.innerHTML = "";
  v.time_mark_buttons_ar = [];

  var pause_cb_el = document.createElement("input");
  pause_cb_el.setAttribute("type", "checkbox");
  pause_cb_el.checked = false;
  v.pause_cb = pause_cb_el;

  var play_cb_el = document.createElement("input");
  play_cb_el.setAttribute("type", "checkbox");
  play_cb_el.checked = true;
  v.play_cb = play_cb_el;

  if (do_edit) {
    var d5 = document.createElement("span");
    v.mark_container.appendChild(d5);
    d5.setAttribute("class", "cms-video__marks-heading");
    d5.innerHTML = "Goto: ";
    //
    v.mark_container.appendChild(play_cb_el);
    play_cb_el.setAttribute("class", "cms-video__marks-checkbox");
    v.mark_container.appendChild(document.createTextNode("and play "));

    v.mark_container.appendChild(pause_cb_el);
    pause_cb_el.setAttribute("class", "cms-video__marks-checkbox");
    v.mark_container.appendChild(
      document.createTextNode("pause at next timemark")
    );
    play_cb_el.onchange = function () {
      if (typeof cmsOperatorLog === "function") {
        cmsOperatorLog("playback_preference_changed", Object.assign(cmsVideoContext(v), {
          playAfterBookmark: play_cb_el.checked,
        }));
      }
    };
    pause_cb_el.onchange = function () {
      if (typeof cmsOperatorLog === "function") {
        cmsOperatorLog("playback_preference_changed", Object.assign(cmsVideoContext(v), {
          pauseAtNextBookmark: pause_cb_el.checked,
        }));
      }
    };
  }

  var v_json = global_vid_json[v_i];
  for (var m_i = 0; m_i < v_json.time_marks.length; m_i++) {
    var m_o = v_json.time_marks[m_i];
    var mark_container_div = document.createElement("div");
    mark_container_div.setAttribute("class", "cms-video__mark-row");
    var mark_button_el = document.createElement("input");
    mark_button_el.just_paused = 0;
    mark_button_el.setAttribute("class", "cms-video__mark-label");
    mark_button_el.value = m_o.text;
    mark_button_el.v = v;
    mark_button_el.m_o = m_o;
    mark_button_el.v_json = v_json;
    mark_button_el.readOnly = true;
    mark_button_el.onclick = mark_button_click_handler;
    mark_button_el.onmouseenter = mark_button_mouseenter_handler;
    mark_button_el.onmouseleave = mark_button_mouseleave_handler;
    //
    if (do_edit) {
      //
      var delete_button_el = document.createElement("span");
      delete_button_el.setAttribute(
        "class",
        "cms-icon-btn cms-video__icon-btn--delete"
      );
      delete_button_el.v = v;
      delete_button_el.m_o = m_o;
      delete_button_el.mark_container_div = mark_container_div;
      delete_button_el.onclick = mark_delete_button_click_handler;
      //
      var edit_button_el = document.createElement("span");
      edit_button_el.setAttribute(
        "class",
        "cms-icon-btn cms-video__icon-btn--edit"
      );
      edit_button_el.mark_button_el = mark_button_el;
      edit_button_el.onclick = mark_edit_button_click_handler;
      //
      mark_container_div.appendChild(delete_button_el);
      mark_container_div.appendChild(edit_button_el);
    } else {
      //d5.style.display = "none";
      //play_cb_el.style.display = "none";
      //pause_cb_el.style.display = "none";
    }
    //
    var mark_time_el = document.createElement("span");
    mark_time_el.setAttribute("class", "cms-video__mark-time");
    mark_time_el.innerHTML = m_o.time.toHHMMSS(true);
    //
    mark_container_div.appendChild(mark_button_el);
    mark_container_div.appendChild(mark_time_el);
    //
    mark_button_el.onkeydown = function (e) {
      var dismiss = false;
      if (e.key == "Enter" || e.key == "Escape") {
        var m_i = get_m_i(this.v, this.m_o);
        if (e.key == "Enter") {
          global_vid_json[this.v.v_i].time_marks[m_i].text = this.value;
          if (typeof cmsOperatorLog === "function") {
            cmsOperatorLog("bookmark_renamed", Object.assign(cmsVideoContext(this.v), {
              bookmarkTimeSec: this.m_o.time,
              bookmarkLabel: this.value,
            }));
          }
          save_videos_json("server");
        } else {
          this.value = global_vid_json[this.v.v_i].time_marks[m_i].text; // recover the original value.
        }
        this.readOnly = true;
        this.style.backgroundColor = "lightskyblue";
        this.blur();
      }
    };
    //
    v.mark_container.appendChild(mark_container_div);

    if (edit_time != null && Math.abs(m_o.time - edit_time) < 0.05) {
      mark_button_el.readOnly = false;
      mark_button_el.style.backgroundColor = "white";
      mark_button_el.focus();
      mark_button_el.select();
    }
    //
    v.time_mark_buttons_ar.push(mark_button_el);
  }
}

function get_m_i(v, m_o) {
  var m_ar = v.json.time_marks;
  for (i = 0; i < m_ar.length; i++) {
    if (m_ar[i].time == m_o.time) {
      return i;
    }
  }
  alert("Error: get_m_i() not found.");
  return -1;
}

function mark_edit_button_click_handler() {
  var el = this.mark_button_el;
  el.focus();
  el.select();
  el.readOnly = false;
  el.style.backgroundColor = "white";
  if (typeof cmsOperatorLog === "function") {
    cmsOperatorLog("bookmark_edit_started", Object.assign(cmsVideoContext(el.v), {
      bookmarkTimeSec: el.m_o.time,
      bookmarkLabel: el.value,
    }));
  }
}

function cmsConfirmBeforeDelete(itemLabel) {
  var label = itemLabel || "this item";
  return window.confirm("Are you sure you want to delete " + label + "?");
}

function mark_delete_button_click_handler() {
  if (!cmsConfirmBeforeDelete("this time mark")) {
    return;
  }
  if (typeof cmsOperatorLog === "function") {
    cmsOperatorLog("bookmark_deleted", Object.assign(cmsVideoContext(this.v), {
      bookmarkTimeSec: this.m_o.time,
      bookmarkLabel: this.m_o.text,
    }));
  }
  this.mark_container_div.style.display = "none";
  var v = this.v;
  var m_i = get_m_i(v, this.m_o);
  v.time_mark_buttons_ar.splice(m_i, 1);
  global_vid_json[this.v.v_i].time_marks.splice(m_i, 1);
  save_videos_json("server");
  _update_time_bar_marks(v);
  update_time_mark_buttons_ar(v);
}

function mark_button_click_handler() {
  this.readOnly = true;
  var v = this.v;
  v.currentTime = this.m_o.time;
  if (typeof cmsOperatorLog === "function") {
    cmsOperatorLog("bookmark_jump", Object.assign(cmsVideoContext(v), {
      bookmarkTimeSec: this.m_o.time,
      timeLabel: cmsFormatTimeSec(this.m_o.time),
      bookmarkLabel: this.m_o.text,
      playAfterJump: !!v.play_cb.checked,
    }));
  }
  if (v.play_cb.checked) {
    var m_i = get_m_i(v, this.m_o);
    v.time_mark_buttons_ar[m_i].just_paused = -1;
    vid_play(v, { skipLog: true });
  } else {
    vid_pause(v, { skipLog: true });
  }
  smooth_scroll(v);
}
//
function mark_button_mouseenter_handler() {
  _mark_comment(this, "orange");
  this.v.mouse_over_is_marked = true;
  var x = (this.m_o.time * this.v.width) / this.v.duration;
  _draw_circle(this.v.time_bar3, x, 6, 4, "orange");
}
//
function mark_button_mouseleave_handler() {
  _unmark_comment(this, "orange");
  this.v.mouse_over_is_marked = false;
  _clear_canvas(this.v.time_bar3);
}

function create_next_video_control_button(parent, txt, v) {
  var b = document.createElement("button");
  b.setAttribute("type", "button");
  b.setAttribute("class", "cms-video__control-btn");
  b.v = v;
  b.innerText = txt;
  parent.appendChild(b);
  return b;
}

function _create_time_bar_canvas(z_index, bg_color) {
  var cnv = document.createElement("canvas");
  cnv.setAttribute("width", vid_width);
  cnv.setAttribute("height", "20");
  cnv.style.position = "absolute";
  cnv.setAttribute("z-index", z_index);
  if (bg_color != null) {
    cnv.style.background = bg_color;
  }
  cnv.innerText =
    "This text is displayed if your browser does not support HTML5 Canvas.";
  return cnv;
}

function set_floating_text_on_video(canvas, text, x, y) {
  if (canvas == null) return;
  var ctx = canvas.getContext("2d");
  ctx.font = "26px Arial";
  ctx.fillStyle = "yellow";
  ctx.fillText(text, x, y);
  ctx.strokeStyle = "Stroke";
  ctx.strokeStyle = "red";
  ctx.lineWidth = 1;
  ctx.strokeText(text, x, y);
}

function _getCookie(cname) {
  var name = cname + "=";
  var decodedCookie = decodeURIComponent(document.cookie);
  var ca = decodedCookie.split(";");
  for (var i = 0; i < ca.length; i++) {
    var c = ca[i];
    while (c.charAt(0) == " ") {
      c = c.substring(1);
    }
    if (c.indexOf(name) == 0) {
      return c.substring(name.length, c.length);
    }
  }
  return "";
}

function _setCookie(cname, cvalue) {
  document.cookie = cname + "=" + cvalue;
  if (document.cookie.indexOf(cname + "=" + cvalue) == -1) {
    alert("cookie not set. but is: " + document.cookie);
  }
}

function save_videos_json(where) {
  if (where == "cookie") {
    var json_str = JSON.stringify(global_vid_json);
    setCookie("videos_json_str", json_str);
  } else if (where == "server") {
    read_or_save_vid_json(false);
  } else {
    alert("in save_videos_json, undetected: where = " + where);
  }
}

function cmStudioJsonUrl(pageId) {
  return (
    window.location.origin + "/DATA/CMStudio/" + encodeURIComponent(pageId) + ".json"
  );
}

var CMS_EDITOR_EMAILS = ["aryeh.tuchfeld@gmail.com"];

function cmsNormalizeEmail(email) {
  return (email || "").trim().toLowerCase();
}

function cmsIsEditorEmail(email) {
  return CMS_EDITOR_EMAILS.indexOf(cmsNormalizeEmail(email)) >= 0;
}

function cmsIsLocalhost() {
  var host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

function cmsUrlHasEditParam() {
  try {
    return new URLSearchParams(window.location.search).get("edit") === "1";
  } catch (e) {
    return false;
  }
}

function cmsLocalhostEditQuery() {
  return cmsIsLocalhost() && cmsUrlHasEditParam();
}

function cmsMayEditWithAccount(email) {
  if (cmsIsEditorEmail(email)) {
    return true;
  }
  if (cmsIsLocalhost() && cmsLocalhostEditQuery()) {
    return true;
  }
  return false;
}

function cmsRefreshEditModeAfterAuth() {
  var signedIn =
    typeof google_user_profile !== "undefined" && google_user_profile;
  var email = signedIn ? google_user_profile.getEmail() : "";
  var mayUseEditToggle = signedIn && cmsMayEditWithAccount(email);
  var cb =
    typeof cmsEditModeCheckboxEl !== "undefined" && cmsEditModeCheckboxEl;

  if (cb) {
    cb.disabled = !mayUseEditToggle;
    if (!signedIn) {
      cb.checked = false;
    }
  }

  do_edit = mayUseEditToggle && cb && cb.checked;
}

function cmsOnEditModeCheckboxChanged() {
  cmsRefreshEditModeAfterAuth();
  if (typeof cmsOperatorLog === "function" && typeof cmsEditModeCheckboxEl !== "undefined") {
    cmsOperatorLog("cms_edit_mode_toggled", {
      enabled: !!(cmsEditModeCheckboxEl && cmsEditModeCheckboxEl.checked),
    });
  }
  read_or_save_vid_json(true);
}

function cmsOnGoogleSignedIn(email) {
  cmsRefreshEditModeAfterAuth();
  if (!cmsMayEditWithAccount(email)) {
    if (typeof gsi !== "undefined" && gsi) {
      var displayName = email;
      if (
        typeof google_user_profile !== "undefined" &&
        google_user_profile &&
        google_user_profile.getName
      ) {
        displayName = google_user_profile.getName() || email;
      }
      gsi.innerHTML =
        "Signed in as <b>" +
        displayName +
        "</b> (<span style='color:blue'>" +
        email +
        "</span>). This Google account does not have CMS edit access.";
    }
  }
  read_or_save_vid_json(true);
}

function cmsOnGoogleSignedOut() {
  google_user_profile = undefined;
  cmsRefreshEditModeAfterAuth();
  read_or_save_vid_json(true);
}

function read_or_save_vid_json(do_read) {
  var xhttp = new XMLHttpRequest();

  xhttp.onreadystatechange = function () {
    if (this.readyState == XMLHttpRequest.DONE) {
      if (this.status == 200) {
        if (this.op == "read") {
          var resp = this.responseText;
          if (resp == "does_not_exists") {
            global_vid_json = JSON.parse(default_videos_json_str);
          } else {
            global_vid_json = JSON.parse(resp);
          }
          add_videos(cmsVideoListEl());
        } else if (this.op == "write") {
          read_or_save_vid_json(true);
        }
      } else {
        alert("Http Response for: " + this.op + " - failed.");
      }
    }
  };

  var url = cmStudioJsonUrl(page_id);
  if (do_read) {
    xhttp.op = "read";
    xhttp.open("GET", url + "?_=" + Date.now(), true);
    xhttp.send();
  } else {
    xhttp.op = "write";
    xhttp.open("POST", url, true);
    xhttp.setRequestHeader("Content-Type", "application/json");
    if (
      typeof google_user_profile !== "undefined" &&
      google_user_profile &&
      google_user_profile.getEmail
    ) {
      xhttp.setRequestHeader(
        "X-CMS-Editor-Email",
        google_user_profile.getEmail()
      );
    }
    var json_str = JSON.stringify(global_vid_json);
    xhttp.send(json_str);
  }
}

function vid_pause(v, auditOpts) {
  auditOpts = auditOpts || {};
  v.play_pause_button.innerText = "Play";
  v.pause();
  if (typeof cmsOperatorLog === "function" && !auditOpts.skipLog) {
    var pauseMeta = Object.assign(cmsVideoContext(v), {
      timeSec: v.currentTime,
      timeLabel: cmsFormatTimeSec(v.currentTime),
    });
    if (auditOpts.autoPauseAtBookmark) {
      pauseMeta.autoPauseAtBookmark = true;
    }
    cmsOperatorLog(auditOpts.action || "video_pause", pauseMeta);
  }
}
//
function vid_play(v, auditOpts) {
  auditOpts = auditOpts || {};
  v.play_pause_button.innerText = "Pause";
  smooth_scroll(v);
  if (typeof cmsOperatorLog === "function" && !auditOpts.skipLog) {
    var playMeta = Object.assign(cmsVideoContext(v), {
      timeSec: v.currentTime,
      timeLabel: cmsFormatTimeSec(v.currentTime),
    });
    var playAction = auditOpts.action;
    if (!playAction) {
      playAction = v.currentTime < 1 ? "song_playback_started" : "video_play";
    }
    cmsOperatorLog(playAction, playMeta);
  }
  v.play();
}

function smooth_scroll(v) {
  v.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

// Initialize page-specific settings
// View-only until localhost ?edit=1 or allowed Google sign-in (production).
do_edit = false;
cms_show_google_signin = false;
cmsRefreshEditModeAfterAuth();
if (do_edit && cmsIsLocalhost()) {
  console.log("[cms] edit mode enabled (?edit=1 on localhost)");
}

// Set page_id for this page (global variable)
page_id =
  (document.body && document.body.getAttribute("data-cms-page-id")) ||
  "AryehFLKaraokeVideo";

// Initialize videos after page_id is set
if (typeof page_id !== 'undefined' && typeof read_or_save_vid_json === 'function') {
  // Wait for DOM to be ready before calling read_or_save_vid_json
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      read_or_save_vid_json(true);
    });
  } else {
    read_or_save_vid_json(true);
  }
}
