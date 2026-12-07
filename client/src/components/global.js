// Simple query string parser using native URLSearchParams
function parseQueryString(search) {
  const params = new URLSearchParams(search);
  const result = {};
  for (const [key, value] of params.entries()) {
    result[key] = value;
  }
  return result;
}

const global = globalThis;

global.time_sec_jump = 10;
global.formatted_since_just_added = "just added";

global.host = window.location.hostname;

function nonStandardPortSuffix(port) {
  if (!port) return "";
  const isStandard =
    (window.location.protocol === "https:" && port === "443") ||
    (window.location.protocol === "http:" && port === "80");
  return isStandard ? "" : ":" + port;
}

const viteApiPort = import.meta.env.VITE_API_PORT;
let portSuffix = "";
if (viteApiPort) {
  portSuffix = nonStandardPortSuffix(String(viteApiPort));
} else if (global.host === "localhost" || global.host === "127.0.0.1") {
  // CRA-era default when API was on 8089 while the page had no port in the URL
  const pagePort = window.location.port || "8089";
  portSuffix = nonStandardPortSuffix(pagePort);
} else {
  portSuffix = nonStandardPortSuffix(window.location.port);
}

if (viteApiPort) {
  const proto =
    window.location.protocol === "https:" ? "https://" : "http://";
  global.server_url = proto + global.host + portSuffix + "/handle_comments/";
} else {
  global.server_url = `${window.location.origin}/handle_comments/`;
}

global.ws_path = import.meta.env.VITE_WS_PATH || "/ws";
// WebSocket URL must include port when not 80/443 (ws://localhost/ws fails; :8089 is required).
global.ws_host = viteApiPort
  ? global.host + portSuffix
  : window.location.host || global.host + portSuffix;
global.ws_port_suffix = portSuffix;

function handle_win_title() {
  var title_arg = window.location.search;
  if (title_arg !== "") title_arg = title_arg.substr(1) + "&";
  window.location.title_arg = title_arg;
  global.title = parseQueryString(window.location.search).title;
  if (global.title === undefined || global.title === "") {
    global.title = "Root";
  }
}

export default handle_win_title;