export const TM_IMG_HALF_WIDTH = 7.5;

const tmImg = new Image();
tmImg.src = "/cms/images/time_mark.png";

export function getTm(
  duration,
  barWidth,
  timeMarks,
  mouseX,
  extraRadius,
  onlyAhead,
) {
  if (!timeMarks?.length || !duration) return null;
  let res = null;
  let minDist = null;
  for (let i = 0; i < timeMarks.length; i++) {
    const tm = timeMarks[i];
    const tmX = (tm.time * barWidth) / duration;
    if (onlyAhead && tmX > mouseX) continue;
    const dist = Math.abs(tmX - mouseX);
    if ((minDist === null || dist < minDist) && dist <= extraRadius) {
      minDist = dist;
      res = [i, tmX];
    }
  }
  return res;
}

export function clearCanvas(cnv) {
  if (!cnv) return;
  const ctx = cnv.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, cnv.width, cnv.height);
}

export function drawCircle(cnv, x, r, w, color) {
  if (!cnv) return;
  const ctx = cnv.getContext("2d");
  if (!ctx) return;
  ctx.beginPath();
  ctx.arc(x, 10, r, 0, 2 * Math.PI);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke();
}

export function drawBookmarkImage(cnv, xCenter) {
  if (!cnv) return;
  const ctx = cnv.getContext("2d");
  if (!ctx) return;
  if (tmImg.complete) {
    ctx.drawImage(tmImg, xCenter - TM_IMG_HALF_WIDTH, 0);
  } else {
    tmImg.onload = () => drawBookmarkImage(cnv, xCenter);
  }
}

export function updateTimeBarMarks(cnv, duration, barWidth, timeMarks) {
  clearCanvas(cnv);
  if (!timeMarks?.length || !duration) return;
  for (const m of timeMarks) {
    const x = (barWidth * m.time) / duration;
    drawBookmarkImage(cnv, x);
  }
}

export function seekTimeFromBarClick(layerX, barWidth, duration, snapX) {
  const x = snapX === null ? layerX : snapX;
  return (duration * x) / barWidth;
}