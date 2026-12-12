function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}

export function formatTimeSec(sec, noHsec = false) {
  const secNum = parseInt(String(sec), 10);
  const hours = Math.floor(secNum / 3600);
  const minutes = Math.floor(secNum / 60) % 60;
  const seconds = secNum % 60;
  const hsec = parseInt(String((sec - Math.floor(sec)) * 100), 10);

  let res = "";
  if (hours !== 0) res = `${pad2(hours)}:`;
  res += `${pad2(minutes)}:${pad2(seconds)}`;
  if (!noHsec) res += `,${pad2(hsec)}`;
  return res;
}

export function formatClock(current, duration) {
  const ct = formatTimeSec(current);
  const dt = formatTimeSec(duration);
  if (duration > 0 && ct === dt) {
    return `Ended: ${dt}`;
  }
  return `${ct}/${dt}`;
}