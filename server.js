var http = require("http");
var fs = require("fs");
var path = require("path");

var ROOT = __dirname;
var PORT = process.env.PORT || 3000;
var TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8"
};
var BLOCKED = ["node_modules", ".git", ".vercel", ".mlai", "api", "server.js", "package.json", "package-lock.json"];

function shim(res) {
  res.status = function (c) { res.statusCode = c; return res; };
  res.json = function (o) { res.setHeader("Content-Type", "application/json; charset=utf-8"); res.end(JSON.stringify(o)); return res; };
  return res;
}

function readBody(req, cb) {
  var chunks = [];
  req.on("data", function (c) { chunks.push(c); });
  req.on("end", function () {
    var raw = Buffer.concat(chunks).toString("utf8");
    try { cb(JSON.parse(raw)); } catch (e) { cb(raw); }
  });
}

http.createServer(function (req, res) {
  var u = new URL(req.url, "http://localhost");
  var p = decodeURIComponent(u.pathname);
  if (p === "/api/data" || p === "/api/publish") {
    var file = p === "/api/data" ? "./api/data.js" : "./api/publish.js";
    var handler = require(file);
    res = shim(res);
    if (req.method === "POST") {
      readBody(req, function (body) { req.body = body; handler(req, res); });
    } else {
      handler(req, res);
    }
    return;
  }
  if (p === "/") p = "/index.html";
  var rel = p.replace(/^\/+/, "");
  if (BLOCKED.some(function (b) { return rel === b || rel.indexOf(b + "/") === 0; })) {
    res.statusCode = 404; res.end("Not found"); return;
  }
  var fp = path.join(ROOT, rel);
  if (fp.indexOf(ROOT) !== 0) { res.statusCode = 403; res.end("Forbidden"); return; }
  fs.readFile(fp, function (err, buf) {
    if (err) { res.statusCode = 404; res.end("Not found"); return; }
    res.setHeader("Content-Type", TYPES[path.extname(fp)] || "application/octet-stream");
    res.end(buf);
  });
}).listen(PORT, "127.0.0.1", function () { console.log("Local preview on http://127.0.0.1:" + PORT); });
