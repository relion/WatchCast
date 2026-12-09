var tm_img = new Image();
tm_img.src = "/csm/images/time_mark.png";
var tm_img_half_width = 7.5;

function time_bar_video_durationchanged_handler(vid_el) {
  var currentTime_x = (vid_el.currentTime * vid_el.width) / vid_el.duration;
  //
  if (!vid_el.paused) {
    _draw_circle(vid_el.time_bar1, currentTime_x, 2, 4, "limegreen");
  }
  //
  _clear_canvas(vid_el.time_bar4);
  _draw_circle(vid_el.time_bar4, currentTime_x, 5, 3, "red");
  //
  _clear_canvas(vid_el.time_bar5);
  _handle_mark_comment(vid_el, currentTime_x, "pink", true);
}

function _handle_mark_comment(
  vid_el,
  time_x,
  color,
  is_video_durationchanged_event
) {
  var time_bar;
  if (color == "orange") time_bar = vid_el.time_bar3;
  else time_bar = vid_el.time_bar5; // pink
  //
  var tm = get_tm(
    vid_el.time_bar4,
    time_x,
    tm_img_half_width,
    is_video_durationchanged_event
  );
  for (i = 0; i < vid_el.time_mark_buttons_ar.length; i++) {
    if (tm == null || i != tm[0]) {
      vid_el.time_mark_buttons_ar[i].just_paused = 0;
    }
  }
  if (tm != null) {
    var dist = time_x - (tm[0] * vid_el.width) / vid_el.duration;
    var delta = Math.abs(dist);
    if (color == "pink") {
      if (
        vid_el.last_drawn_pink_tm_i != undefined &&
        vid_el.last_drawn_pink_tm_i != tm[0]
      ) {
        _unmark_comment1(vid_el, vid_el.last_drawn_pink_tm_i, "pink");
      }
      vid_el.last_drawn_pink_tm_i = tm[0];
    }

    var tm_x = tm[1];
    var r, w;
    switch (color) {
      case "pink":
        r = 3;
        w = 3;
        break;
      case "orange":
        r = 6;
        w = 4;
        break;
      default:
        throw "unexpected color";
    }
    _draw_circle(time_bar, tm_x, r, w, color);
    if (color == "pink") vid_el.pink_is_marked = true;
    if (
      color == "pink" ||
      (color == "orange" && is_video_durationchanged_event)
    )
      _mark_comment(vid_el.time_mark_buttons_ar[tm[0]], color);
    //
    if (is_video_durationchanged_event && vid_el.pause_cb.checked) {
      var vid_just_paused = vid_el.time_mark_buttons_ar[tm[0]].just_paused;
      if (vid_just_paused == -1) {
      } else if (vid_just_paused == 0) {
        vid_pause(vid_el, { autoPauseAtBookmark: true });
        vid_el.time_mark_buttons_ar[tm[0]].just_paused = 1;
      } else if (vid_just_paused == 1) {
      } else {
        alert("unexpected vid_just_paused value: " + vid_just_paused);
      }
      vid_el.comment_is_played;
    }
  } else {
    if (
      !is_video_durationchanged_event &&
      vid_el.last_drawn_pink_tm_i != undefined
    ) {
      vid_el.time_mark_buttons_ar[vid_el.last_drawn_pink_tm_i].just_paused = 0;
    }
    if (
      vid_el.last_drawn_pink_tm_i != undefined &&
      vid_el.mouse_over_is_marked == false
    ) {
      _unmark_comment1(vid_el, vid_el.last_drawn_pink_tm_i, color);
    }
    _clear_canvas(time_bar);
    if (color == "orange") {
      var debug = 1;
    }
    unmark_all(vid_el, color);
  }
}

function unmark_all(vid_el, color) {
  for (var i = 0; i < vid_el.json.time_marks.length; i++) {
    _unmark_comment1(vid_el, i, color);
  }
}

function _mark_comment(el, color) {
  if (el.style.backgroundColor == "pink") return;
  el.style.border = "2px black solid";
  el.style.backgroundColor = color;
}

function _unmark_comment1(vid_el, i, color) {
  var el = vid_el.time_mark_buttons_ar[i];
  _unmark_comment(el, color);
}

function _unmark_comment(button_el, color) {
  if (color == "pink") button_el.v.pink_is_marked = false;
  if (color != undefined && color != null) {
    if (button_el.style.backgroundColor != color) return;
  }
  if (button_el.readOnly) {
    button_el.style.backgroundColor = "lightskyblue";
  } else {
    return; // lilo
    button_el.style.backgroundColor = "white";
  }
  button_el.style.border = "2px gray solid";
}

function add_mark(mark_button_el) {
  var v = mark_button_el.v;
  var time = v.currentTime;
  //
  var v_json = global_vid_json[v.v_i];
  if (v_json.time_marks == undefined) v_json.time_marks = [];
  var tm_json = v_json.time_marks;
  tm_json.push({ time: time, text: "Marker " + time }); // TODO Ofek.
  tm_json.sort(function (x, y) {
    return x.time - y.time;
  });
  //
  update_time_mark_buttons_ar(v);
  //
  _update_time_bar_marks(v);
  //
  create_time_marks_buttons(v, time);
}

function update_time_mark_buttons_ar(vid_el) {
  vid_el.time_mark_buttons_ar = [];
  var time_mark_button_ar_el =
    vid_el.parentNode.getElementsByClassName("cms-video__mark-label");
  for (var i = 0; i < time_mark_button_ar_el.length; i++) {
    var time_mark_button_el = time_mark_button_ar_el[i];
    vid_el.time_mark_buttons_ar.push(time_mark_button_el);
  }
}

function time_bar_mousemove_handler(e) {
  var vid_el = this.v;
  //
  if (vid_el.comment_is_played == true) {
    vid_el.mouse_over_is_marked = false;
    //return;
  }
  //
  var tm = get_tm(this, e.layerX + 0.5, tm_img_half_width);
  _clear_canvas(vid_el.time_bar3);
  unmark_all(vid_el, "orange");
  if (tm != null) {
    _draw_circle(vid_el.time_bar3, tm[1], 6, 4, "orange");
    _mark_comment(vid_el.time_mark_buttons_ar[tm[0]], "orange");
    vid_el.last_drawn_orange_tm_i = tm[0];
  } else if (vid_el.last_drawn_orange_tm_i != undefined) {
    vid_el.mouse_over_is_marked = false;
  }
}

function time_bar_click_handler(e) {
  var tm = get_tm(this, e.layerX, tm_img_half_width);
  var currentTime =
    (this.v.duration * (tm == null ? e.layerX : tm[1])) / this.width;
  if (tm != null) {
    if (!this.v.paused) this.v.time_mark_buttons_ar[tm[0]].just_paused = -1;
    else {
      this.v.time_mark_buttons_ar[tm[0]].just_paused = 0;
    }
  }
  this.v.currentTime = currentTime;
  if (typeof cmsOperatorLog === "function") {
    cmsOperatorLog("timeline_seek", Object.assign(cmsVideoContext(this.v), {
      timeSec: currentTime,
      timeLabel: cmsFormatTimeSec(currentTime),
      snappedToBookmark: tm !== null,
      bookmarkIndex: tm !== null ? tm[0] : null,
    }));
  }
}

function time_bar_mouseout_handler() {
  var vid_el = this.v;
  _clear_canvas(vid_el.time_bar3);
  unmark_all(vid_el, "orange");
}

/* */

function get_tm(cnv, mouse_x, extra_radius, only_ahead) {
  var vid_el = cnv.v;
  var tm_ar = vid_el.json.time_marks;
  if (tm_ar == undefined) return null;
  var res = null;
  var min_dist = null;
  for (var i = 0; i < tm_ar.length; i++) {
    var tm = tm_ar[i];
    var tm_x = (tm.time * cnv.width) / vid_el.duration;
    if (only_ahead && tm_x > mouse_x) continue;
    var dist = Math.abs(tm_x - mouse_x);
    if ((min_dist == null || dist < min_dist) && dist <= extra_radius) {
      min_dist = dist;
      res = [i, tm_x];
    }
  }
  return res;
}

/* */

function _update_time_bar_marks(vid_el) {
  _clear_canvas(vid_el.time_bar2);
  //
  var tm_json = vid_el.json.time_marks;
  if (tm_json == undefined) return;
  //
  for (i = 0; i < tm_json.length; i++) {
    var m_json = tm_json[i];
    var x = (vid_el.width * m_json.time) / vid_el.duration;
    //_draw_circle(vid_el.time_bar2, x, 6, 8, "blue");
    _draw_bm(vid_el.time_bar2, x);
  }
}

/* */

function _clear_canvas(cnv) {
  var ctx = cnv.getContext("2d");
  ctx.clearRect(0, 0, cnv.width, cnv.height);
}

function _draw_circle(cnv, x, r, w, c) {
  var ctx = cnv.getContext("2d");
  ctx.beginPath();
  ctx.arc(x, 10, r, 0, 2 * Math.PI);
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.stroke();
}

function _draw_bm(cnv, x_center) {
  var ctx = cnv.getContext("2d");
  ctx.drawImage(tm_img, x_center - tm_img_half_width, 0);
}
