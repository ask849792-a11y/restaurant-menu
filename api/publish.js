var blob = require("@vercel/blob");

function bad(res, code, msg) {
  res.status(code).json({ ok: false, error: msg });
}

function validData(d) {
  if (!d || typeof d !== "object") return false;
  if (!Array.isArray(d.menu) || !Array.isArray(d.offers)) return false;
  for (var i = 0; i < d.menu.length; i++) {
    var c = d.menu[i];
    if (!c || typeof c.cat !== "string" || !Array.isArray(c.items)) return false;
    for (var j = 0; j < c.items.length; j++) {
      var it = c.items[j];
      if (!it || typeof it.n !== "string" || typeof it.p !== "number" || !isFinite(it.p)) return false;
    }
  }
  for (var k = 0; k < d.offers.length; k++) {
    var o = d.offers[k];
    if (!o || typeof o.title !== "string") return false;
  }
  return true;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return bad(res, 405, "Use POST.");
  if (!process.env.BLOB_READ_WRITE_TOKEN) return bad(res, 500, "Publishing is not configured on the server.");

  var data = req.body;
  if (typeof data === "string") {
    try { data = JSON.parse(data); } catch (e) { return bad(res, 400, "Invalid data."); }
  }
  if (!validData(data)) return bad(res, 400, "Invalid menu data.");

  try {
    await blob.put("data.json", JSON.stringify(data, null, 1), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json"
    });
    res.status(200).json({ ok: true });
  } catch (e) {
    bad(res, 500, "Publish failed: " + (e && e.message ? e.message : String(e)));
  }
};
