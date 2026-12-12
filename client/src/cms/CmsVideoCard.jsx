import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CMS_VID_WIDTH } from "./config";
import { formatClock, formatTimeSec } from "./formatTime";
import {
  cmsOperatorLog,
  cmsVideoContext,
  playMeta,
} from "./operatorLog";
import {
  clearCanvas,
  drawCircle,
  getTm,
  seekTimeFromBarClick,
  TM_IMG_HALF_WIDTH,
  updateTimeBarMarks,
} from "./timeBarUtils";
import { resolveVideoSrc } from "./videoSource";

const TIMEBAR_TOOLTIP_MAX_W = 260;
const TIMEBAR_TOOLTIP_EDGE_PAD = 6;

function timebarTooltipPlacement(anchorX, barWidth) {
  const half = TIMEBAR_TOOLTIP_MAX_W / 2;
  if (anchorX < half + TIMEBAR_TOOLTIP_EDGE_PAD) {
    return {
      left: TIMEBAR_TOOLTIP_EDGE_PAD,
      transform: "translateX(0)",
    };
  }
  if (anchorX > barWidth - half - TIMEBAR_TOOLTIP_EDGE_PAD) {
    return {
      left: barWidth - TIMEBAR_TOOLTIP_EDGE_PAD,
      transform: "translateX(-100%)",
    };
  }
  return { left: anchorX, transform: "translateX(-50%)" };
}

const DELETE_CONFIRM_COPY = {
  he: {
    message: "האם אתה בטוח?",
    cancel: "בטל",
    confirm: "מחק",
  },
  en: {
    message: "Are you sure?",
    cancel: "Cancel",
    confirm: "Delete",
  },
};

function CmsVideoCard({
  item,
  videoIndex,
  editMode,
  pageId,
  editorEmail,
  videos,
  setVideos,
  onSave,
  onFatalError,
  pageLang = "he",
  cmsUrlSlug,
}) {
  const videoId = `v${videoIndex + 1}`;
  const videoRef = useRef(null);
  const bar1 = useRef(null);
  const bar2 = useRef(null);
  const bar3 = useRef(null);
  const bar4 = useRef(null);
  const bar5 = useRef(null);
  const overlayRef = useRef(null);
  const loggedEndRef = useRef(false);
  const justPausedRef = useRef([]);
  const pinkIndexRef = useRef(undefined);
  const markEditInputRef = useRef(null);

  const [fatalError, setFatalError] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [clock, setClock] = useState("00:00/00:00");
  const [rotation, setRotation] = useState("0");
  const [playAfterBookmark, setPlayAfterBookmark] = useState(true);
  const [pauseAtNextBookmark, setPauseAtNextBookmark] = useState(false);
  const [markHighlights, setMarkHighlights] = useState({});
  const [editingMark, setEditingMark] = useState(null);
  const [timebarTooltip, setTimebarTooltip] = useState(null);
  const [pendingDeleteMark, setPendingDeleteMark] = useState(null);

  const timeMarks = item.time_marks ?? [];
  const videoSrc = useMemo(() => resolveVideoSrc(item), [item.GId]);
  const deleteConfirmCopy =
    DELETE_CONFIRM_COPY[pageLang === "en" ? "en" : "he"];

  const audit = useCallback(
    (action, meta) => {
      cmsOperatorLog(pageId, action, meta, editorEmail, cmsUrlSlug);
    },
    [pageId, editorEmail, cmsUrlSlug],
  );

  const vidContext = useCallback(
    () => cmsVideoContext(videoIndex, videoId, item),
    [videoIndex, videoId, item],
  );

  const play = useCallback(
    (opts) => {
      const v = videoRef.current;
      if (!v) return;
      setPlaying(true);
      v.scrollIntoView({ behavior: "smooth", block: "start" });
      if (!opts?.skipLog) {
        const meta = playMeta(videoIndex, videoId, item, v.currentTime);
        let action = opts?.action;
        if (!action) {
          action = v.currentTime < 1 ? "song_playback_started" : "video_play";
        }
        audit(action, meta);
      }
      void v.play();
    },
    [audit, item, videoId, videoIndex],
  );

  const pause = useCallback(
    (opts) => {
      const v = videoRef.current;
      if (!v) return;
      setPlaying(false);
      v.pause();
      if (!opts?.skipLog) {
        const meta = playMeta(videoIndex, videoId, item, v.currentTime);
        if (opts?.autoPauseAtBookmark) {
          meta.autoPauseAtBookmark = true;
        }
        audit(opts?.action || "video_pause", meta);
      }
    },
    [audit, item, videoId, videoIndex],
  );

  const applyRotationDim = useCallback(
    (rot) => {
      const v = videoRef.current;
      if (!v || !item.width || !item.height) return;
      const r = item.width / item.height;
      const rotN = Number(rot);
      if (rotN === -90 || rotN === 90) {
        v.style.setProperty(
          "transform",
          `scale(${r > 1 ? r : 1 / r}) rotate(${rotN}deg)`,
        );
        v.height = CMS_VID_WIDTH * r;
      } else {
        v.style.setProperty("transform", `rotate(${rotN}deg)`);
        v.height = CMS_VID_WIDTH / r;
      }
      v.width = CMS_VID_WIDTH;
    },
    [item.height, item.width],
  );

  useEffect(() => {
    applyRotationDim(rotation);
  }, [applyRotationDim, rotation]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || item.start_time == null) return;
    let set = false;
    const onCanPlay = () => {
      if (!set) {
        v.currentTime = item.start_time;
        set = true;
      }
    };
    v.addEventListener("canplay", onCanPlay);
    return () => v.removeEventListener("canplay", onCanPlay);
  }, [item.start_time]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.setAttribute("preload", "metadata");
        });
      },
      { root: null, rootMargin: "300px", threshold: 1 },
    );
    obs.observe(v);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const c = overlayRef.current;
    if (!c || !item.floating_msg) return;
    const fm = item.floating_msg;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.font = "26px Arial";
    ctx.fillStyle = "yellow";
    ctx.fillText(fm.msg, fm.x, fm.y);
    ctx.strokeStyle = "red";
    ctx.lineWidth = 1;
    ctx.strokeText(fm.msg, fm.x, fm.y);
  }, [item.floating_msg]);

  const setMarkHighlight = (i, color) => {
    setMarkHighlights((prev) => {
      const next = { ...prev };
      if (color === null) delete next[i];
      else next[i] = color;
      return next;
    });
  };

  const clearOrangeTimelineHover = useCallback(() => {
    clearCanvas(bar3.current);
    setMarkHighlights((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (next[Number(k)] === "orange") delete next[Number(k)];
      });
      return next;
    });
    setTimebarTooltip(null);
  }, []);

  const showOrangeAtMark = useCallback((markIndex, mark, { showTooltip = true } = {}) => {
    const v = videoRef.current;
    if (!v || !Number.isFinite(v.duration)) return;
    const x = (mark.time * CMS_VID_WIDTH) / v.duration;
    clearCanvas(bar3.current);
    drawCircle(bar3.current, x, 6, 4, "orange");
    setMarkHighlights((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (next[Number(k)] === "orange") delete next[Number(k)];
      });
      next[markIndex] = "orange";
      return next;
    });
    if (showTooltip && mark?.text) {
      const place = timebarTooltipPlacement(x, CMS_VID_WIDTH);
      setTimebarTooltip({ text: mark.text, ...place });
    } else {
      setTimebarTooltip(null);
    }
  }, []);

  const handleTimeUpdate = useCallback(() => {
    const v = videoRef.current;
    if (!v || !Number.isFinite(v.duration)) return;
    const ct = formatTimeSec(v.currentTime);
    const dt = formatTimeSec(v.duration);
    if (ct === dt) {
      setPlaying(false);
      if (!loggedEndRef.current) {
        loggedEndRef.current = true;
        audit("song_playback_ended", vidContext());
      }
    } else {
      loggedEndRef.current = false;
    }
    setClock(formatClock(v.currentTime, v.duration));

    const barW = CMS_VID_WIDTH;
    const currentX = (v.currentTime * barW) / v.duration;
    if (!v.paused) {
      drawCircle(bar1.current, currentX, 2, 4, "limegreen");
    }
    clearCanvas(bar4.current);
    drawCircle(bar4.current, currentX, 5, 3, "red");
    clearCanvas(bar5.current);

    const tm = getTm(
      v.duration,
      barW,
      timeMarks,
      currentX,
      TM_IMG_HALF_WIDTH,
      true,
    );
    if (tm) {
      const idx = tm[0];
      if (pinkIndexRef.current !== undefined && pinkIndexRef.current !== idx) {
        setMarkHighlight(pinkIndexRef.current, null);
      }
      pinkIndexRef.current = idx;
      drawCircle(bar5.current, tm[1], 3, 3, "pink");
      setMarkHighlight(idx, "pink");
      if (pauseAtNextBookmark) {
        const jp = justPausedRef.current[idx] ?? 0;
        if (jp === 0) {
          pause({ autoPauseAtBookmark: true });
          justPausedRef.current[idx] = 1;
        }
      }
    } else {
      clearCanvas(bar5.current);
      if (pinkIndexRef.current !== undefined) {
        setMarkHighlight(pinkIndexRef.current, null);
        pinkIndexRef.current = undefined;
      }
    }
  }, [audit, pause, pauseAtNextBookmark, timeMarks, vidContext]);

  const onCanPlayMarks = () => {
    const v = videoRef.current;
    if (!v) return;
    updateTimeBarMarks(bar2.current, v.duration, CMS_VID_WIDTH, timeMarks);
  };

  const updateMarksOnBar = () => {
    const v = videoRef.current;
    if (!v) return;
    updateTimeBarMarks(bar2.current, v.duration, CMS_VID_WIDTH, timeMarks);
  };

  useEffect(() => {
    updateMarksOnBar();
  }, [timeMarks]);

  useEffect(() => {
    if (editingMark === null) return;
    const el = markEditInputRef.current;
    if (!el) return;
    el.focus();
    el.select();
  }, [editingMark]);

  useEffect(() => {
    if (!pendingDeleteMark) return;
    const onKey = (e) => {
      if (e.key === "Escape") setPendingDeleteMark(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pendingDeleteMark]);

  const commitMarks = (next) => {
    setVideos((prev) => {
      const copy = [...prev];
      copy[videoIndex] = { ...copy[videoIndex], time_marks: next };
      return copy;
    });
  };

  const onTimelineClick = (e) => {
    const v = videoRef.current;
    const cnv = bar5.current;
    if (!v || !cnv || !v.duration) return;
    const rect = cnv.getBoundingClientRect();
    const layerX = e.clientX - rect.left;
    const tm = getTm(v.duration, cnv.width, timeMarks, layerX, TM_IMG_HALF_WIDTH);
    if (tm) {
      justPausedRef.current[tm[0]] = v.paused ? 0 : -1;
    }
    const t = seekTimeFromBarClick(layerX, cnv.width, v.duration, tm ? tm[1] : null);
    v.currentTime = t;
    audit(
      "timeline_seek",
      Object.assign(vidContext(), {
        timeSec: t,
        timeLabel: formatTimeSec(t),
        snappedToBookmark: tm !== null,
        bookmarkIndex: tm !== null ? tm[0] : null,
      }),
    );
  };

  const onTimelineMove = (e) => {
    const v = videoRef.current;
    const cnv = bar5.current;
    if (!v || !cnv || !v.duration) return;
    const rect = cnv.getBoundingClientRect();
    const layerX = e.clientX - rect.left + 0.5;
    const tm = getTm(v.duration, cnv.width, timeMarks, layerX, TM_IMG_HALF_WIDTH);
    if (tm) {
      showOrangeAtMark(tm[0], timeMarks[tm[0]]);
    } else {
      clearOrangeTimelineHover();
    }
  };

  const onTimelineOut = () => {
    clearOrangeTimelineHover();
  };

  const jumpBookmark = (m, idx) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = m.time;
    audit("bookmark_jump", {
      ...vidContext(),
      bookmarkTimeSec: m.time,
      timeLabel: formatTimeSec(m.time),
      bookmarkLabel: m.text,
      playAfterJump: playAfterBookmark,
    });
    if (playAfterBookmark) {
      justPausedRef.current[idx] = -1;
      play({ skipLog: true });
    } else {
      pause({ skipLog: true });
    }
    v.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const addMark = () => {
    const v = videoRef.current;
    if (!v) return;
    const time = v.currentTime;
    audit("bookmark_create", {
      ...vidContext(),
      timeSec: time,
      timeLabel: formatTimeSec(time),
    });
    const marks = [...(item.time_marks ?? []), { time, text: `Marker ${time}` }];
    marks.sort((a, b) => a.time - b.time);
    commitMarks(marks);
    const newIdx = marks.findIndex((x) => x.time === time);
    if (newIdx >= 0) setEditingMark(newIdx);
    setTimeout(updateMarksOnBar, 0);
  };

  const confirmDeleteMark = () => {
    if (!pendingDeleteMark) return;
    const { mark, index } = pendingDeleteMark;
    audit("bookmark_deleted", {
      ...vidContext(),
      bookmarkTimeSec: mark.time,
      bookmarkLabel: mark.text,
    });
    const marks = [...(item.time_marks ?? [])];
    marks.splice(index, 1);
    commitMarks(marks);
    setPendingDeleteMark(null);
    if (editingMark === index) setEditingMark(null);
    void onSave();
    setTimeout(updateMarksOnBar, 0);
  };

  const markInputStyle = (i, isEditing) => {
    const hl = markHighlights[i];
    if (hl === "pink" || hl === "orange") {
      return { backgroundColor: hl, border: "2px black solid" };
    }
    if (isEditing) return { backgroundColor: "white" };
    return { backgroundColor: "lightskyblue", border: "2px gray solid" };
  };

  const playerHeight = useMemo(() => {
    if (!item.width || !item.height) return CMS_VID_WIDTH * 0.75;
    return CMS_VID_WIDTH / (item.width / item.height);
  }, [item.width, item.height]);

  if (fatalError) {
    return (
      <article className="cms-video">
        <div className="cms-video__error-wrap">
          <span className="cms-video__error">
            Error in {videoId}:{" "}
            <span className="cms-video__error-detail">{fatalError}</span>
          </span>
        </div>
      </article>
    );
  }

  return (
    <article className="cms-video">
      <h1 className="cms-video__title" dir="auto" dangerouslySetInnerHTML={{ __html: item.h1 }} />
      {item.h2 && (
        <p className="cms-video__date" dir="auto" dangerouslySetInnerHTML={{ __html: item.h2 }} />
      )}
      {item.header_div && (
        <div
          className="cms-video__prologue"
          dangerouslySetInnerHTML={{ __html: item.header_div }}
        />
      )}
      <video
        ref={videoRef}
        id={videoId}
        className="cms-video__player"
        width={CMS_VID_WIDTH}
        height={playerHeight}
        preload="none"
        onTimeUpdate={handleTimeUpdate}
        onDurationChange={handleTimeUpdate}
        onEnded={handleTimeUpdate}
        onCanPlay={onCanPlayMarks}
        onError={() => {
          const v = videoRef.current;
          const msg = v?.error
            ? `error.code: ${v.error.code} details: ${v.error?.message}`
            : "unknown error";
          setFatalError(msg);
          onFatalError();
        }}
      >
        <source src={videoSrc} type={item.mime_type} />
      </video>

      <div className="cms-video__controls">
        <span className="cms-video__clock">{clock}</span>
        <button
          type="button"
          className="cms-video__control-btn cms-video__control-btn--play"
          onClick={() => (playing ? pause() : play())}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          className="cms-video__control-btn"
          onClick={() => {
            const v = videoRef.current;
            if (!v) return;
            v.currentTime = 0;
            play({ action: "video_restart" });
          }}
        >
          Restart
        </button>
        {editMode && (
          <>
            <button
              type="button"
              className="cms-video__control-btn"
              onClick={() => {
                const v = videoRef.current;
                if (!v) return;
                v.currentTime -= 3;
                audit("video_seek_relative", {
                  ...vidContext(),
                  deltaSeconds: -3,
                  timeSec: v.currentTime,
                  timeLabel: formatTimeSec(v.currentTime),
                });
              }}
            >
              -3 sec.
            </button>
            <button
              type="button"
              className="cms-video__control-btn"
              onClick={() => {
                const v = videoRef.current;
                if (!v) return;
                v.currentTime += 10;
                audit("video_seek_relative", {
                  ...vidContext(),
                  deltaSeconds: 10,
                  timeSec: v.currentTime,
                  timeLabel: formatTimeSec(v.currentTime),
                });
              }}
            >
              +2 sec.
            </button>
            <button
              type="button"
              className="cms-video__control-btn cms-video__control-btn--add-mark"
              onClick={addMark}
            >
              Mark
            </button>
            <select
              className="cms-video__rotation-select"
              style={{ margin: "0 0 0 5px" }}
              value={rotation}
              onChange={(e) => {
                setRotation(e.target.value);
                audit("video_rotation_changed", {
                  ...vidContext(),
                  rotationDegrees: Number(e.target.value),
                });
              }}
            >
              {[0, 90, 180, -90].map((r) => (
                <option key={r} value={String(r)}>
                  {r}
                </option>
              ))}
            </select>
          </>
        )}
      </div>

      <div className="cms-video__subtitle-overlay" style={{ top: -(playerHeight + 30) }}>
        <canvas ref={overlayRef} width={CMS_VID_WIDTH} height={playerHeight - 60} />
      </div>

      <div className="cms-video__timebars">
        {timebarTooltip && (
          <div
            className="cms-video__timebar-tooltip"
            style={{
              left: timebarTooltip.left,
              transform: timebarTooltip.transform,
            }}
            dir="auto"
            role="tooltip"
          >
            {timebarTooltip.text}
          </div>
        )}
        <div className="cms-video__timebar-layer">
          <canvas ref={bar1} width={CMS_VID_WIDTH} height={20} style={{ position: "absolute", zIndex: 0, background: "yellow" }} />
        </div>
        <div className="cms-video__timebar-layer">
          <canvas ref={bar2} width={CMS_VID_WIDTH} height={20} style={{ position: "absolute", zIndex: 1 }} />
        </div>
        <div className="cms-video__timebar-layer">
          <canvas ref={bar3} width={CMS_VID_WIDTH} height={20} style={{ position: "absolute", zIndex: 2 }} />
        </div>
        <div className="cms-video__timebar-layer">
          <canvas ref={bar4} width={CMS_VID_WIDTH} height={20} style={{ position: "absolute", zIndex: 3 }} />
        </div>
        <div className="cms-video__timebar-layer">
          <canvas
            ref={bar5}
            width={CMS_VID_WIDTH}
            height={20}
            style={{ position: "absolute", zIndex: 4, cursor: "pointer" }}
            onClick={onTimelineClick}
            onMouseMove={onTimelineMove}
            onMouseLeave={onTimelineOut}
          />
        </div>
      </div>

      <div className="cms-video__marks-panel">
        {editMode && (
          <span className="cms-video__marks-heading">
            Goto:{" "}
            <input
              type="checkbox"
              className="cms-video__marks-checkbox"
              checked={playAfterBookmark}
              onChange={(e) => {
                setPlayAfterBookmark(e.target.checked);
                audit("playback_preference_changed", {
                  ...vidContext(),
                  playAfterBookmark: e.target.checked,
                });
              }}
            />
            and play{" "}
            <input
              type="checkbox"
              className="cms-video__marks-checkbox"
              checked={pauseAtNextBookmark}
              onChange={(e) => {
                setPauseAtNextBookmark(e.target.checked);
                audit("playback_preference_changed", {
                  ...vidContext(),
                  pauseAtNextBookmark: e.target.checked,
                });
              }}
            />
            pause at next timemark
          </span>
        )}
        {timeMarks.map((m, i) => (
          <div key={`${m.time}-${i}`} className="cms-video__mark-row">
            {editMode && (
              <>
                <span
                  className="cms-icon-btn cms-video__icon-btn--delete"
                  role="button"
                  tabIndex={0}
                  onClick={() => setPendingDeleteMark({ mark: m, index: i })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setPendingDeleteMark({ mark: m, index: i });
                    }
                  }}
                />
                <span
                  className="cms-icon-btn cms-video__icon-btn--edit"
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setEditingMark(i);
                    audit("bookmark_edit_started", {
                      ...vidContext(),
                      bookmarkTimeSec: m.time,
                      bookmarkLabel: m.text,
                    });
                  }}
                  onKeyDown={() => {}}
                />
              </>
            )}
            {editingMark === i ? (
              <input
                ref={markEditInputRef}
                className="cms-video__mark-label cms-video__mark-label--edit"
                dir="auto"
                value={m.text}
                style={markInputStyle(i, true)}
                onMouseEnter={() => showOrangeAtMark(i, m, { showTooltip: false })}
                onMouseLeave={() => clearOrangeTimelineHover()}
                onChange={(e) => {
                  const marks = [...(item.time_marks ?? [])];
                  marks[i] = { ...marks[i], text: e.target.value };
                  commitMarks(marks);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    audit("bookmark_renamed", {
                      ...vidContext(),
                      bookmarkTimeSec: m.time,
                      bookmarkLabel: e.target.value,
                    });
                    setEditingMark(null);
                    void onSave();
                  }
                  if (e.key === "Escape") {
                    setVideos(videos);
                    setEditingMark(null);
                  }
                }}
              />
            ) : (
              <button
                type="button"
                className="cms-video__mark-label cms-video__mark-label--view"
                dir="auto"
                style={markInputStyle(i, false)}
                onMouseEnter={() => showOrangeAtMark(i, m, { showTooltip: false })}
                onMouseLeave={() => clearOrangeTimelineHover()}
                onClick={() => {
                  setEditingMark(null);
                  jumpBookmark(m, i);
                }}
              >
                {m.text}
              </button>
            )}
            <span className="cms-video__mark-time">{formatTimeSec(m.time, true)}</span>
          </div>
        ))}
      </div>

      {pendingDeleteMark && (
        <div
          className="cms-confirm-backdrop"
          role="presentation"
          onClick={() => setPendingDeleteMark(null)}
        >
          <div
            className="cms-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`cms-delete-confirm-${videoId}`}
            dir={pageLang === "en" ? "ltr" : "rtl"}
            onClick={(e) => e.stopPropagation()}
          >
            <p id={`cms-delete-confirm-${videoId}`} className="cms-confirm-dialog__message">
              {deleteConfirmCopy.message}
            </p>
            <div className="cms-confirm-dialog__actions">
              <button
                type="button"
                className="cms-confirm-dialog__btn cms-confirm-dialog__btn--cancel"
                onClick={() => setPendingDeleteMark(null)}
              >
                {deleteConfirmCopy.cancel}
              </button>
              <button
                type="button"
                className="cms-confirm-dialog__btn cms-confirm-dialog__btn--confirm"
                onClick={confirmDeleteMark}
              >
                {deleteConfirmCopy.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export default memo(CmsVideoCard);