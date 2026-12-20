var fs = require("fs");
var path = require("path");
var blob = require("@vercel/blob");

async function readData() {
  try {
    var r = await blob.get("data.json", { access: "private", useCache: false });
    if (r && r.stream) return await new Response(r.stream).json();
  } catch (e) {}
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), "data.json"), "utf8"));
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Use GET." });
  try {
    var d = await readData();
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json(d);
  } catch (e) {
    res.status(500).json({ error: "Could not load menu." });
  }
};
