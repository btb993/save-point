  // ================= Wrapped: share cards =================
  // Four picture cards of your year, drawn on a canvas, sized for socials: Story (1080×1920, Instagram/TikTok stories)
  // or Post (1080×1350, feed). Covers are drawn in when their server allows it; otherwise a generated tile stands in.
  // Everything on a card comes from your own library: counts, hours (~ marks typical playtimes), ratings and dates.
  const wrapYear = () => { const n = new Date(); return n.getMonth() === 0 ? n.getFullYear() - 1 : n.getFullYear(); }; // in January, last year is the one to wrap

  const wrapImgCache = new Map();
  function wrapLoad(url){
    if (!url) return Promise.resolve(null);
    if (wrapImgCache.has(url)) return wrapImgCache.get(url);
    const one = u => new Promise(res => { const i = new Image(); i.crossOrigin = "anonymous"; const t = setTimeout(() => res(null), 9000);
      i.onload = () => { clearTimeout(t); try { const c = document.createElement("canvas"); c.width = c.height = 2; c.getContext("2d").drawImage(i, 0, 0, 2, 2); c.toDataURL(); res(i); } catch { res(null); } };
      i.onerror = () => { clearTimeout(t); res(null); }; i.src = u; });
    // some image servers don't allow drawing their pictures; a public image relay (wsrv.nl) passes those on
    const p = one(url).then(i => i || one("https://wsrv.nl/?url=" + encodeURIComponent(url) + "&w=600"));
    wrapImgCache.set(url, p); return p;
  }
  const wrapCover = async g => { for (const u of coverChain(g).slice(0, 4)) { const i = await wrapLoad(u); if (i) return i; } return null; };

  function wrapTheme(){
    const cs = getComputedStyle(document.documentElement), rgb = v => (cs.getPropertyValue(v).trim() || "").replace(/\s+/g, "");
    const a = rgb("--lamp") || "122,150,255", b = rgb("--lamp2") || "255,140,90";
    return { a: `rgb(${a})`, b: `rgb(${b})`, aa: o => `rgba(${a},${o})`, bb: o => `rgba(${b},${o})`,
      font: (cs.getPropertyValue("--f-display").trim() || "system-ui").replace(/;$/, ""), body: (cs.getPropertyValue("--f-body").trim() || "system-ui").replace(/;$/, "") };
  }

  // drawing helpers
  function wrapCtx(W, H){ const cv = document.createElement("canvas"); cv.width = W; cv.height = H; return [cv, cv.getContext("2d")]; }
  function rr(x, X, Y, w, h, r){ x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  function fit(x, text, maxW, size, weight, font, min = 24){ let s = size; do { x.font = `${weight} ${s}px ${font}`; if (x.measureText(text).width <= maxW) break; s -= 4; } while (s > min); return s; }
  function lines(x, text, maxW, max){ const out = []; let cur = ""; for (const w of String(text).split(/\s+/)) { const t = cur ? cur + " " + w : w; if (x.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].replace(/\s*\S*$/, "") + "…"; } return out; }
  function hueOf(s){ let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
  function drawBox(x, img, g, X, Y, w, h, T){
    x.save(); x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = 30; x.shadowOffsetY = 14; rr(x, X, Y, w, h, 14); x.fillStyle = "#111"; x.fill(); x.restore();
    x.save(); rr(x, X, Y, w, h, 14); x.clip();
    if (img) { const r = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * r, ih = img.naturalHeight * r; x.drawImage(img, X + (w - iw) / 2, Y + (h - ih) / 2, iw, ih); }
    else { const hu = hueOf(g.title), gr = x.createLinearGradient(X, Y, X + w, Y + h); gr.addColorStop(0, `hsl(${hu},55%,42%)`); gr.addColorStop(1, `hsl(${(hu + 40) % 360},60%,22%)`); x.fillStyle = gr; x.fillRect(X, Y, w, h);
      x.fillStyle = "rgba(255,255,255,.92)"; const fs = Math.max(16, Math.round(w / 8)); x.font = `800 ${fs}px ${T.font}`; x.textAlign = "center"; lines(x, g.title, w - 24, 4).forEach((l, k) => x.fillText(l, X + w / 2, Y + h * .38 + k * fs * 1.15)); x.textAlign = "left"; }
    x.restore(); x.save(); rr(x, X, Y, w, h, 14); x.strokeStyle = "rgba(255,255,255,.18)"; x.lineWidth = 2; x.stroke(); x.restore();
  }
  function wrapBg(x, W, H, T, seed){
    const bg = x.createLinearGradient(0, 0, W * .4, H); bg.addColorStop(0, "#0A0B1A"); bg.addColorStop(1, "#160E2C"); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    const glow = (cx, cy, r, c) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, c); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H); };
    glow(W * (seed ? .85 : .15), H * .12, W * .75, T.aa(.42)); glow(W * (seed ? .1 : .9), H * .92, W * .8, T.bb(.36));
    // a fine dot grid and a few stars for texture
    x.fillStyle = "rgba(255,255,255,.05)"; for (let yy = 30; yy < H; yy += 36) for (let xx = 30; xx < W; xx += 36) x.fillRect(xx, yy, 2, 2);
    let r = 7 + seed; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(255,255,255,${(.25 + rnd() * .6).toFixed(2)})`; const s = rnd() < .85 ? 2 : 3; x.fillRect(rnd() * W, rnd() * H, s, s); }
  }
  function wrapHead(x, W, T, y, label){
    x.textAlign = "left"; x.fillStyle = "rgba(255,255,255,.78)"; x.font = `800 30px ${T.font}`; x.fillText("SAVE POINT", 80, 110);
    const w = x.measureText("SAVE POINT").width; x.fillStyle = T.b; x.fillRect(80 + w + 18, 98, 10, 10);
    x.fillStyle = "rgba(255,255,255,.6)"; x.font = `700 26px ${T.font}`; x.fillText(`WRAPPED ${y}${label ? " · " + label.toUpperCase() : ""}`, 80 + w + 42, 110);
  }
  function wrapFoot(x, W, H, T, handle, note){
    x.textAlign = "left"; x.fillStyle = "rgba(255,255,255,.5)"; x.font = `600 24px ${T.body}`;
    if (note) x.fillText(note, 80, H - 120);
    x.fillStyle = "rgba(255,255,255,.85)"; x.font = `800 30px ${T.font}`; x.fillText(handle ? "@" + handle : "My year in games", 80, H - 70);
    x.textAlign = "right"; x.fillStyle = "rgba(255,255,255,.5)"; x.font = `600 24px ${T.body}`; x.fillText("tracked with Save Point", W - 80, H - 70); x.textAlign = "left";
  }
  const H1 = h => Math.round(h).toLocaleString();
  const starRow = r => "★".repeat(Math.floor(r)) + (r % 1 >= .5 ? "½" : "");

  // card 1: the year in numbers, with your game of the year
  async function wrapCard1(d, fmt, handle){
    const W = 1080, H = fmt === "story" ? 1920 : 1350, [cv, x] = wrapCtx(W, H), T = wrapTheme(), tall = fmt === "story";
    wrapBg(x, W, H, T, 0); wrapHead(x, W, T, d.y);
    // the big year, outlined
    x.font = `900 ${tall ? 330 : 260}px ${T.font}`; x.lineWidth = 4; x.strokeStyle = "rgba(255,255,255,.9)"; x.strokeText(d.y, 70, tall ? 470 : 380);
    x.fillStyle = T.aa(.22); x.fillText(d.y, 70, tall ? 470 : 380);
    x.fillStyle = "#fff"; x.font = `800 ${tall ? 64 : 54}px ${T.font}`; x.fillText("my year in games", 82, tall ? 560 : 455);
    const stats = [[String(d.finishes), d.finishes === 1 ? "game cleared" : "games cleared"], [(d.est ? "~" : "") + H1(d.total), "hours played"], [String(d.touched.length), d.touched.length === 1 ? "game played" : "games played"]];
    if (d.replays) stats.push([String(d.replays), d.replays === 1 ? "replay" : "replays"]);
    let yy = tall ? 760 : 610; const step = tall ? 150 : 118;
    stats.slice(0, tall ? 4 : 3).forEach(([n, l], k) => { x.fillStyle = k % 2 ? T.b : T.a; x.fillRect(82, yy - (tall ? 92 : 74), 10, tall ? 96 : 78);
      x.fillStyle = "#fff"; x.font = `900 ${tall ? 120 : 96}px ${T.font}`; x.fillText(n, 112, yy); const w = x.measureText(n).width;
      x.fillStyle = "rgba(255,255,255,.75)"; x.font = `700 ${tall ? 42 : 36}px ${T.font}`; x.fillText(l, 112 + w + 22, yy - 12); yy += step; });
    if (d.top) {
      const img = await wrapCover(d.top), bw = tall ? 300 : 250, bh = Math.round(bw * 1.4), bx = W - bw - 90, by = tall ? Math.max(1290, yy - 40) : 560;
      x.save(); x.translate(bx + bw / 2, by + bh / 2); x.rotate(.05); drawBox(x, img, d.top, -bw / 2, -bh / 2, bw, bh, T); x.restore();
      const ty = tall ? by + 40 : by + bh + 90, tx = tall ? 82 : W - 90 - 420, tw = tall ? bx - 130 : 420;
      x.fillStyle = T.b; x.font = `800 ${tall ? 32 : 26}px ${T.font}`; x.fillText("GAME OF THE YEAR", tx, ty);
      x.fillStyle = "#fff"; const fs = fit(x, d.top.title, tw, tall ? 60 : 44, 800, T.font, 30); x.font = `800 ${fs}px ${T.font}`;
      lines(x, d.top.title, tw, 3).forEach((l, k) => x.fillText(l, tx, ty + 70 + k * fs * 1.12));
      if (d.top.rating) { x.fillStyle = "#FFC94A"; x.font = `700 ${tall ? 46 : 36}px ${T.body}`; x.fillText(starRow(d.top.rating), tx, ty + 70 + Math.min(3, lines(x, d.top.title, tw, 3).length) * fs * 1.12 + 10); }
    }
    wrapFoot(x, W, H, T, handle, d.est ? "~ includes typical playtimes for finished games with no hours logged" : "");
    return cv;
  }
  // card 2: your top games, as covers with their rank
  async function wrapCard2(d, fmt, handle){
    const W = 1080, H = fmt === "story" ? 1920 : 1350, [cv, x] = wrapCtx(W, H), T = wrapTheme(), tall = fmt === "story";
    wrapBg(x, W, H, T, 1); wrapHead(x, W, T, d.y);
    const mine = top10(), N = fmt === "story" ? 9 : 6, L = mine.length >= 3 ? mine.slice(0, N) : d.bestGames.slice(0, N);
    x.fillStyle = "#fff"; x.font = `900 ${tall ? 96 : 80}px ${T.font}`; x.fillText(mine.length >= 3 ? "My top games" : `Best of ${d.y}`, 80, tall ? 270 : 230);
    x.fillStyle = "rgba(255,255,255,.7)"; x.font = `700 ${tall ? 38 : 32}px ${T.font}`; x.fillText(mine.length >= 3 ? "my all-time favourites, in order" : `my highest rated games of ${d.y}`, 82, tall ? 340 : 290);
    // as big as the covers can be while every row fits above the footer
    const cols = 3, top0 = tall ? 420 : 340, rowGap = tall ? 96 : 64, rowsN = Math.max(1, Math.ceil(L.length / cols)), ratio = tall ? 1.42 : 1.3;
    const ch = Math.round(Math.min(((W - 160 - 34 * 2) / cols) * ratio, (H - 190 - top0 - (rowsN - 1) * rowGap) / rowsN)), cw = Math.round(ch / ratio), gap = Math.round((W - 160 - cw * cols) / (cols - 1));
    const imgs = await Promise.all(L.map(wrapCover));
    L.forEach((g, k) => { const c = k % cols, r = Math.floor(k / cols), X = 80 + c * (cw + gap), Y = top0 + r * (ch + rowGap);
      if (Y + ch > H - 160) return;
      drawBox(x, imgs[k], g, X, Y, cw, ch, T);
      // rank badge
      const medal = ["#FFD35A", "#D9DEE8", "#E39A5B"][k] || "rgba(20,20,40,.85)"; x.beginPath(); x.arc(X + 6, Y + 6, 34, 0, Math.PI * 2); x.fillStyle = medal; x.fill(); x.lineWidth = 4; x.strokeStyle = "rgba(255,255,255,.9)"; x.stroke();
      x.fillStyle = k < 3 ? "#2A1A08" : "#fff"; x.font = `900 34px ${T.font}`; x.textAlign = "center"; x.fillText(String(k + 1), X + 6, Y + 18); x.textAlign = "left";
      if (tall) { x.fillStyle = "#fff"; x.font = `700 24px ${T.body}`; const l = lines(x, g.title, cw, 2); l.forEach((s, q) => x.fillText(s, X, Y + ch + 36 + q * 28)); }
      else if (g.rating) { x.fillStyle = "#FFC94A"; x.font = `700 26px ${T.body}`; x.fillText(starRow(g.rating), X, Y + ch + 36); }
    });
    wrapFoot(x, W, H, T, handle, "");
    return cv;
  }
  // card 4: a wall of every game you played this year, in the order you played them
  async function wrapCard4(d, fmt, handle){
    const W = 1080, H = fmt === "story" ? 1920 : 1350, [cv, x] = wrapCtx(W, H), T = wrapTheme(), tall = fmt === "story", y = String(d.y);
    wrapBg(x, W, H, T, 0); wrapHead(x, W, T, d.y);
    const all = [...d.touched].sort((a, b) => inYear(a, y).localeCompare(inYear(b, y)));
    const finIds = new Set(d.fin.map(g => g.id)), nFin = all.filter(g => finIds.has(g.id)).length;
    x.fillStyle = "#fff"; x.font = `900 ${tall ? 96 : 80}px ${T.font}`; x.fillText("Every game I played", 80, tall ? 270 : 230);
    x.fillStyle = "rgba(255,255,255,.7)"; x.font = `700 ${tall ? 38 : 32}px ${T.font}`;
    x.fillText(`${all.length} game${all.length === 1 ? "" : "s"} in ${d.y}${nFin ? ` · ${nFin} finished` : ""}`, 82, tall ? 340 : 290);
    // pick the fewest columns that still fit every cover; past ~120 the last tile says how many more
    const aX = 80, aW = W - 160, top0 = tall ? 400 : 330, aH = H - 170 - top0, ratio = 1.4;
    let cols = 2, cw, ch, gap, rows, show = all;
    for (; cols <= 14; cols++) { gap = Math.max(8, Math.round(64 / cols) + 6); cw = (aW - gap * (cols - 1)) / cols; ch = cw * ratio; rows = Math.ceil(all.length / cols); if (rows * ch + (rows - 1) * gap <= aH) break; }
    if (cols > 14) { cols = 14; rows = Math.floor((aH + gap) / (ch + gap)); show = all.slice(0, cols * rows - 1); }
    const gridH = rows * ch + (rows - 1) * gap, oy = top0 + Math.max(0, (aH - gridH) / 2) * .35;
    const imgs = await Promise.all(show.map(wrapCover));
    show.forEach((g, k) => { const c = k % cols, r = Math.floor(k / cols), X = aX + c * (cw + gap), Y = oy + r * (ch + gap);
      drawBox(x, imgs[k], g, X, Y, cw, ch, T);
      if (finIds.has(g.id) && cw >= 56) { const rad = Math.max(12, Math.min(26, cw / 7)), cx = X + cw - rad * .55, cy = Y + rad * .55;
        x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.fillStyle = T.aa(1); x.fill(); x.lineWidth = Math.max(2, rad / 7); x.strokeStyle = "rgba(255,255,255,.95)"; x.stroke();
        x.fillStyle = "#0A0B1A"; x.font = `900 ${Math.round(rad * 1.2)}px ${T.body}`; x.textAlign = "center"; x.fillText("✓", cx, cy + rad * .42); x.textAlign = "left"; }
    });
    if (show.length < all.length) { const k = show.length, X = aX + (k % cols) * (cw + gap), Y = oy + Math.floor(k / cols) * (ch + gap);
      rr(x, X, Y, cw, ch, 12); x.fillStyle = "rgba(255,255,255,.12)"; x.fill(); x.fillStyle = "#fff"; x.font = `900 ${Math.round(cw / 3.2)}px ${T.font}`; x.textAlign = "center"; x.fillText(`+${all.length - k}`, X + cw / 2, Y + ch / 2 + cw / 9); x.textAlign = "left"; }
    wrapFoot(x, W, H, T, handle, nFin ? "✓ finished this year" : "");
    return cv;
  }
  // card 3: what kind of player you were
  async function wrapCard3(d, fmt, handle){
    const W = 1080, H = fmt === "story" ? 1920 : 1350, [cv, x] = wrapCtx(W, H), T = wrapTheme(), tall = fmt === "story";
    wrapBg(x, W, H, T, 2); wrapHead(x, W, T, d.y);
    x.fillStyle = "#fff"; x.font = `900 ${tall ? 96 : 80}px ${T.font}`; x.fillText("My gamer style", 80, tall ? 270 : 230);
    const rows = [];
    if (d.gen.length) rows.push(["Favourite genre", d.gen[0][0]]);
    if (d.plat.length) rows.push(["Most played on", d.plat[0][0]]);
    if (d.feels.length) rows.push(["It mostly felt", d.feels.slice(0, 2).map(f => f.n).join(" & "), d.feels[0].c]);
    if (d.marathon && d.marathon.h >= 1) rows.push(["Marathon", `${d.marathon.g.title} · ${d.marathon.g.__est ? "~" : ""}${fmtH(d.marathon.h)}`]);
    if (d.best >= 0) rows.push(["Busiest month", RV_MONTHS[d.best]]);
    if (d.streak >= 2) rows.push(["Longest streak", `${d.streak} days in a row`]);
    if (d.rated >= 3) rows.push(["Average rating", `${d.avg.toFixed(1)} ★${d.fives ? ` · ${d.fives} perfect five${d.fives === 1 ? "" : "s"}` : ""}`]);
    if (d.waited) rows.push(["Finally finished", d.waited.title]);
    let yy = tall ? 420 : 340; const gap = tall ? 168 : 118, maxRows = tall ? 8 : 7;
    rows.slice(0, maxRows).forEach(([k, v, c], i) => {
      x.fillStyle = c || (i % 2 ? T.b : T.a); x.font = `800 ${tall ? 30 : 26}px ${T.font}`; x.fillText(k.toUpperCase(), 82, yy);
      x.fillStyle = "#fff"; const fs = fit(x, v, W - 170, tall ? 62 : 52, 800, T.font, 30); x.font = `800 ${fs}px ${T.font}`; x.fillText(lines(x, v, W - 170, 1)[0], 80, yy + fs + 8);
      yy += gap; });
    if (!rows.length) { x.fillStyle = "rgba(255,255,255,.7)"; x.font = `700 40px ${T.font}`; x.fillText("Play and rate a few games to fill this in.", 80, 500); }
    wrapFoot(x, W, H, T, handle, "");
    return cv;
  }

  // the share sheet: pick a format, preview the cards, then share or save them
  async function openWrapShare(d){
    if (document.fonts?.ready) try { await document.fonts.ready; } catch {}
    let fmt = settings.wrapFmt === "post" ? "post" : "story", showHandle = settings.wrapHandle !== false && !!fr?.me?.handle, blobs = [], urls = [], busy = false;
    const names = ["year", "top-games", "all-games", "style"];
    const html = () => `<div class="modal wide wrapshare" role="dialog" aria-modal="true" aria-labelledby="ws-t"><div class="reshead"><div><span class="px">Wrapped ${d.y}</span><h2 id="ws-t">Share your year</h2></div><button class="btn small" type="button" data-mclose>Done</button></div>
      <div class="wsopts"><div class="seg" role="group" aria-label="Size"><button type="button" data-wsfmt="story" aria-pressed="${fmt === "story"}">Story <small>9:16</small></button><button type="button" data-wsfmt="post" aria-pressed="${fmt === "post"}">Post <small>4:5</small></button></div>
        ${fr?.me?.handle ? `<label class="check"><input type="checkbox" id="ws-handle" ${showHandle ? "checked" : ""}> Show @${esc(fr.me.handle)}</label>` : ""}</div>
      <div class="wsprev ws-${fmt}" id="ws-prev">${busy || !urls.length ? `<p class="note">Drawing your cards…</p>` : urls.map((u, k) => `<figure><img src="${u}" alt="Wrapped card ${k + 1}"><button class="btn small" type="button" data-wssave="${k}">Save</button></figure>`).join("")}</div>
      <div class="mfoot"><span class="note">Four cards: your year, your top games, every game you played, your style. Tap a card's Save, or get them all.</span><div class="r">${navigator.canShare ? `<button class="btn small" type="button" data-wsall="share">Share all</button>` : ""}<button class="btn small primary" type="button" data-wsall="save">Save all</button></div></div></div>`;
    const redraw = () => { const sc = $("#scrim"); if (sc) sc.innerHTML = html(); };
    const make = async () => {
      busy = true; urls.forEach(u => URL.revokeObjectURL(u)); urls = []; blobs = []; redraw();
      const h = showHandle ? fr.me.handle : "";
      for (const f of [wrapCard1, wrapCard2, wrapCard4, wrapCard3]) { const cv = await f(d, fmt, h); const b = await new Promise(r => cv.toBlob(r, "image/png")); blobs.push(b); urls.push(URL.createObjectURL(b)); }
      busy = false; redraw();
    };
    const file = k => new File([blobs[k]], `save-point-wrapped-${d.y}-${k + 1}-${names[k]}.png`, { type: "image/png" });
    // phones (iPhone home-screen apps especially) ignore download links, so hand the picture to the share sheet there: "Save image" lives in it
    const touch = matchMedia("(pointer: coarse)").matches;
    const saveOne = async k => { const files = [file(k)]; if (touch) try { if (navigator.canShare?.({ files })) { await navigator.share({ files }); return; } } catch (err) { if (err?.name === "AbortError") return; } save(k); };
    const save = k => { const a = document.createElement("a"); a.href = urls[k]; a.download = file(k).name; document.body.append(a); a.click(); a.remove(); };
    openModal(html(), async e => {
      const f = e.target.closest("[data-wsfmt]"); if (f && !busy) { fmt = f.dataset.wsfmt; settings.wrapFmt = fmt; applySettings(); make(); return; }
      const s = e.target.closest("[data-wssave]"); if (s && blobs.length) { saveOne(+s.dataset.wssave); return; }
      const a = e.target.closest("[data-wsall]"); if (a && blobs.length) {
        if (a.dataset.wsall === "share") { const files = blobs.map((_, k) => file(k)); try { if (navigator.canShare?.({ files })) { await navigator.share({ files, title: `My ${d.y} in games` }); return; } } catch (err) { if (err?.name === "AbortError") return; } }
        blobs.forEach((_, k) => setTimeout(() => save(k), k * 400)); toast(`Saving ${blobs.length} pictures`); }
    }, e => { if (e.target.id === "ws-handle") { showHandle = e.target.checked; settings.wrapHandle = showHandle; applySettings(); make(); } });
    modalClose = () => { urls.forEach(u => URL.revokeObjectURL(u)); };
    make();
  }

  // a little banner in December and January: your Wrapped is ready
  function renderWrapPromo(){
    const el = $("#wrap-promo"); if (!el) return;
    const m = new Date().getMonth(), y = wrapYear(), any = games.some(g => g.status !== "wishlist" && inYear(g, String(y)));
    const on = (m === 11 || m === 0) && any && settings.wrapHide !== y;
    el.hidden = !on; if (!on) return;
    el.innerHTML = `<button type="button" class="wpgo" data-review="${y}"><span class="wpsp" aria-hidden="true">✦</span><span><b>Your ${y} Wrapped is ready</b><small>Your year in games, story by story, with cards to share</small></span><i aria-hidden="true">▶</i></button><button type="button" class="wpx" data-wraphide aria-label="Hide">✕</button>`;
  }
  document.addEventListener("click", e => { if (e.target.closest("[data-wraphide]")) { settings.wrapHide = wrapYear(); applySettings(); renderWrapPromo(); } });
