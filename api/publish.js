var REPO_OWNER = "ask849792-a11y";
var REPO_NAME = "restaurant-menu";
var BRANCH = "main";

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
  var token = process.env.GITHUB_TOKEN;
  if (!token) return bad(res, 500, "Publishing is not configured on the server.");

  var data = req.body;
  if (typeof data === "string") {
    try { data = JSON.parse(data); } catch (e) { return bad(res, 400, "Invalid data."); }
  }
  if (!validData(data)) return bad(res, 400, "Invalid menu data.");

  var api = "https://api.github.com/repos/" + REPO_OWNER + "/" + REPO_NAME + "/contents/data.json";
  var headers = {
    Authorization: "Bearer " + token,
    Accept: "application/vnd.github+json",
    "User-Agent": "swadishta-admin"
  };

  try {
    var cur = await fetch(api + "?ref=" + BRANCH, { headers: headers });
    if (!cur.ok) return bad(res, 502, "Could not read the live menu file from GitHub (" + cur.status + ").");
    var curJson = await cur.json();

    var body = JSON.stringify({
      message: "Update menu and offers",
      content: Buffer.from(JSON.stringify(data, null, 1)).toString("base64"),
      sha: curJson.sha,
      branch: BRANCH
    });
    var put = await fetch(api, {
      method: "PUT",
      headers: Object.assign({ "Content-Type": "application/json" }, headers),
      body: body
    });
    if (!put.ok) {
      var t = await put.text();
      return bad(res, 502, "GitHub save failed (" + put.status + "): " + t.slice(0, 200));
    }
    res.status(200).json({ ok: true });
  } catch (e) {
    bad(res, 500, "Publish failed: " + (e && e.message ? e.message : String(e)));
  }
};
