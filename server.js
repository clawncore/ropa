const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const PRIVATE = path.join(ROOT, "private");
const MEDIA = path.join(PRIVATE, "media");
const COOKIE = "three_years_open";
const WORD = String(process.env.PAGE_WORD || "").trim().toLowerCase();
const sessions = new Map();
const guesses = new Map();
const MAX_WRONG = 3;
const LOCK_MS = 15 * 60 * 1000;
const WINDOW_MS = 60 * 60 * 1000;
const MAX_WINDOW = 6;
const SESSION_MS = 2 * 60 * 60 * 1000;
const MAX_SESSIONS = 200;
const WRONG_LINES = [
  "Nope. That guess stays outside.",
  "Not quite. Have another go.",
  "Hmm, the memories are still closed. Try again.",
  "Good try. That is not the word.",
];

const TYPES = {
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".ttf": "font/ttf",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".aac": "audio/aac",
};

const SONG_EXTS = new Set([".mp3", ".m4a", ".ogg", ".wav", ".aac"]);

function findSong() {
  const found = [];
  function walk(dir) {
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (SONG_EXTS.has(path.extname(entry.name).toLowerCase())) found.push(full);
    }
  }
  walk(MEDIA);
  found.sort();
  return found[0] || null;
}

function safeJoin(root, requestPath) {
  const decoded = decodeURIComponent(requestPath);
  const resolved = path.resolve(root, "." + decoded);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) return null;
  return resolved;
}

function isLocalPeer(address) {
  const value = String(address || "").replace(/^::ffff:/, "");
  return value === "127.0.0.1" || value === "::1" || value.startsWith("10.") || value.startsWith("192.168.") || value.startsWith("172.16.") || value.startsWith("172.17.") || value.startsWith("172.18.") || value.startsWith("172.19.") || value.startsWith("172.2") || value.startsWith("172.30.") || value.startsWith("172.31.");
}

function clientKey(req) {
  const peer = req.socket.remoteAddress || "";
  if (!isLocalPeer(peer)) return peer || "unknown";
  const forwarded = String(req.headers["x-forwarded-for"] || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const candidate = forwarded.length ? forwarded[forwarded.length - 1] : "";
  if (/^[0-9a-fA-F:.]+$/.test(candidate)) return candidate;
  return peer || "unknown";
}

function keptMediaPaths() {
  const allowed = new Set();
  const source = fs.readFileSync(path.join(PRIVATE, "gallery.js"), "utf8");
  for (const match of source.matchAll(/"src":\s*"([^"]+)"/g)) {
    const value = match[1];
    if (value.startsWith("/media/videos/")) allowed.add(value);
    else if (!value.includes("/")) allowed.add("/media/photos/" + value);
  }
  return allowed;
}

const KEPT_MEDIA = keptMediaPaths();

function pruneGuesses() {
  const now = Date.now();
  for (const [key, row] of guesses) {
    if (row.until <= now && now - row.windowStart > WINDOW_MS) guesses.delete(key);
  }
}

function locked(req) {
  pruneGuesses();
  const row = guesses.get(clientKey(req));
  return Boolean(row && row.until > Date.now());
}

function noteWrong(req) {
  const key = clientKey(req);
  const now = Date.now();
  const row = guesses.get(key) || { count: 0, until: 0, windowStart: now, windowCount: 0 };
  if (now - row.windowStart > WINDOW_MS) {
    row.windowStart = now;
    row.windowCount = 0;
  }
  row.count += 1;
  row.windowCount += 1;
  if (row.count >= MAX_WRONG || row.windowCount >= MAX_WINDOW) {
    row.until = now + LOCK_MS;
    row.count = 0;
  }
  guesses.set(key, row);
}

function clearGuesses(req) {
  guesses.delete(clientKey(req));
}

function pruneSessions() {
  const now = Date.now();
  for (const [token, expires] of sessions) {
    if (expires <= now) sessions.delete(token);
  }
  while (sessions.size > MAX_SESSIONS) {
    const oldest = sessions.keys().next().value;
    sessions.delete(oldest);
  }
}

function cookieValue(req) {
  const header = req.headers.cookie || "";
  const part = header.split(";").map((item) => item.trim()).find((item) => item.startsWith(COOKIE + "="));
  return part ? part.slice(COOKIE.length + 1) : "";
}

function cookieOpen(req) {
  pruneSessions();
  const value = cookieValue(req);
  const expires = sessions.get(value);
  if (!value || !expires || expires <= Date.now()) {
    if (value) sessions.delete(value);
    return false;
  }
  return true;
}

function isHttps(req) {
  const forwarded = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  return forwarded === "https" || Boolean(req.socket.encrypted);
}

function sessionCookie(req, token) {
  const parts = [
    `${COOKIE}=${token}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${Math.floor(SESSION_MS / 1000)}`,
  ];
  if (isHttps(req)) parts.push("Secure");
  return parts.join("; ");
}

function send(res, status, body, headers) {
  res.writeHead(status, headers);
  res.end(body);
}

function sendFile(req, res, file) {
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) {
      send(res, 404, "Not found", {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "private, no-store",
      });
      return;
    }
    const type = TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
    const range = req.headers.range;
    if (range && type === "video/mp4") {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match) {
        send(res, 416, "Bad range", { "Content-Type": "text/plain; charset=utf-8" });
        return;
      }
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Number(match[2]) : stat.size - 1;
      if (start >= stat.size || end >= stat.size || start > end) {
        res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        "Content-Type": type,
        "Content-Length": end - start + 1,
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, no-store",
      });
      fs.createReadStream(file, { start, end }).pipe(res);
      return;
    }
    res.writeHead(200, {
      "Content-Type": type,
      "Content-Length": stat.size,
      "Accept-Ranges": type === "video/mp4" ? "bytes" : "none",
      "Cache-Control": "private, no-store",
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    fs.createReadStream(file).pipe(res);
  });
}

function gatePage(line) {
  const html = fs.readFileSync(path.join(PRIVATE, "gate.html"), "utf8");
  return html.replace("WRONG", line || "");
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 2000) {
        reject(new Error("too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function wordMatches(guess) {
  const givenText = String(guess || "").trim().toLowerCase();
  if (!WORD || !givenText) return false;
  const given = Buffer.from(givenText);
  const expected = Buffer.from(WORD);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  const pathname = url.pathname;

  if (req.method === "POST" && pathname === "/enter") {
    if (locked(req)) {
      res.writeHead(303, { Location: "/?wait=1", "Cache-Control": "no-store" });
      res.end();
      return;
    }
    let body = "";
    try {
      body = await readBody(req);
    } catch {
      send(res, 400, "Bad request", { "Content-Type": "text/plain; charset=utf-8" });
      return;
    }
    const word = new URLSearchParams(body).get("word") || "";
    if (!WORD || !String(word).trim()) {
      noteWrong(req);
      res.writeHead(303, { Location: locked(req) ? "/?wait=1" : "/?no=0", "Cache-Control": "no-store" });
      res.end();
      return;
    }
    if (wordMatches(word)) {
      clearGuesses(req);
      const token = crypto.randomBytes(32).toString("hex");
      pruneSessions();
      sessions.set(token, Date.now() + SESSION_MS);
      res.writeHead(303, {
        Location: "/memories",
        "Set-Cookie": sessionCookie(req, token),
        "Cache-Control": "no-store",
      });
      res.end();
      return;
    }
    noteWrong(req);
    if (locked(req)) {
      res.writeHead(303, { Location: "/?wait=1", "Cache-Control": "no-store" });
      res.end();
      return;
    }
    const line = Math.floor(Math.random() * WRONG_LINES.length);
    res.writeHead(303, { Location: `/?no=${line}`, "Cache-Control": "no-store" });
    res.end();
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    send(res, 405, "Method not allowed", { "Content-Type": "text/plain; charset=utf-8" });
    return;
  }

  const open = cookieOpen(req);

  if (pathname === "/" || pathname === "/index.html") {
    let line = "";
    if (url.searchParams.get("wait") === "1" || locked(req)) {
      line = "Too many guesses. Wait a while, then try again.";
    } else {
      const asked = url.searchParams.get("no");
      const index = asked === null ? -1 : Number(asked);
      if (Number.isInteger(index) && index >= 0 && index < WRONG_LINES.length) line = WRONG_LINES[index];
    }
    const html = gatePage(line);
    send(res, 200, html, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    });
    return;
  }

  if (pathname === "/memories") {
    if (!open) {
      res.writeHead(303, { Location: "/", "Cache-Control": "no-store" });
      res.end();
      return;
    }
    sendFile(req, res, path.join(PRIVATE, "memories.html"));
    return;
  }

  if (pathname === "/app.js" || pathname === "/gallery.js") {
    if (!open) {
      send(res, 403, "Closed", {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "private, no-store",
      });
      return;
    }
    sendFile(req, res, path.join(PRIVATE, pathname.slice(1)));
    return;
  }

  if (pathname === "/media/song") {
    if (!open) {
      send(res, 403, "Closed", { "Content-Type": "text/plain; charset=utf-8" });
      return;
    }
    const song = findSong();
    if (!song) {
      send(res, 404, "Not found", { "Content-Type": "text/plain; charset=utf-8" });
      return;
    }
    sendFile(req, res, song);
    return;
  }

  if (pathname.startsWith("/media/")) {
    if (!open) {
      send(res, 403, "Closed", {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "private, no-store",
      });
      return;
    }
    if (!KEPT_MEDIA.has(pathname)) {
      send(res, 404, "Not found", {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "private, no-store",
      });
      return;
    }
    const file = safeJoin(MEDIA, pathname.slice("/media".length));
    if (!file) {
      send(res, 403, "Closed", {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "private, no-store",
      });
      return;
    }
    sendFile(req, res, file);
    return;
  }

  if (pathname.startsWith("/__cursor/")) {
    if (!open) {
      send(res, 403, "Closed", { "Content-Type": "text/plain; charset=utf-8" });
      return;
    }
  }

  const publicFile = safeJoin(PUBLIC, pathname);
  if (!publicFile) {
    send(res, 403, "Closed", { "Content-Type": "text/plain; charset=utf-8" });
    return;
  }
  sendFile(req, res, publicFile);
});

const port = Number(process.env.PORT) || 4173;
const host = process.env.PORT ? "0.0.0.0" : "127.0.0.1";
server.listen(port, host, () => {
  console.log("preview on " + port);
});
