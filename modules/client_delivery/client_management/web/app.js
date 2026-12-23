"use strict";
{
const $ = i => document.getElementById(i), E = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const nf = (v, d = 0) => (+v || 0).toLocaleString("vi-VN", { maximumFractionDigits: d, minimumFractionDigits: d });
const kn = v => v >= 1e6 ? nf(v / 1e6, 2) + " tr" : nf(v / 1e3, 1) + "k";
const vnd = v => v >= 1e9 ? nf(v / 1e9, 2) + " tỷ" : v >= 1e6 ? nf(v / 1e6, v < 1e8 ? 1 : 0) + " tr" : nf(Math.round(v / 1e3)) + "k";
const pct = v => nf(v * 100, 1) + "%", hm = t => new Date(t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }), hms = t => new Date(t).toLocaleTimeString("vi-VN");
const ago = t => { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? "vừa xong" : m < 60 ? m + " phút" : Math.floor(m / 60) + " giờ" };
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const S = { user: "admin", scope: "viet-nam", tab: "live", per: "30", from: T - 29, to: T, ch: "all", ist: "all", ich: "all", th: null, run: true };
const me = () => USERS.find(u => u.id === S.user);

// ---------- one scope model: every screen and filter reads from here ----------
const NODE = {};
const put = (id, type, name, up, hotels) => NODE[id] = { id, type, name, up, hotels };
put("viet-nam", "vn", "Việt Nam", null, HOTEL.map(h => h.id));
REG.forEach(([id, n]) => put("mien-" + id, "reg", n, "viet-nam", HOTEL.filter(h => C[h.city].region === id).map(h => h.id)));
CITY.forEach(c => put(c.id, "city", c.name, "mien-" + c.region, HOTEL.filter(h => h.city === c.id).map(h => h.id)));
ORG.forEach(o => put(o.id, "org", o.name, H[o.hotels[0]].city, o.hotels));
HOTEL.forEach(h => put(h.id, "hotel", h.name, h.org, [h.id]));
put("cua-toi", "mine", "Danh mục của tôi", null, []);
const KINDN = { vn: "Toàn thị trường", reg: "Miền", city: "Điểm đến", org: "Khách hàng", hotel: "Khách sạn", mine: "Danh mục phụ trách" };
const hotels = id => { const u = me().hotels, n = NODE[id]; return n.type === "mine" ? u : n.hotels.filter(h => u.includes(h)) };
const allowed = id => { const n = NODE[id]; if (!n) return false; const u = me(); if (u.root !== "viet-nam" && ["vn", "reg"].includes(n.type)) return false; if (n.type === "mine") return u.root === "cua-toi"; if (u.root.startsWith("ks-") && n.type !== "hotel") return false; return hotels(id).length > 0 };
const cities = id => [...new Set(hotels(id).map(h => H[h].city))];
const kids = id => { const t = NODE[id].type; if (t === "vn") return REG.map(r => "mien-" + r[0]).filter(allowed); if (t === "reg" || t === "mine") return cities(id); if (t === "city") return [...new Set(hotels(id).map(h => H[h].org))]; if (t === "org") return hotels(id); return [] };
const TABS = { vn: ["live", "market", "perf"], reg: ["live", "market", "perf"], mine: ["live", "market", "perf"], city: ["live", "market", "perf"], org: ["live", "perf"], hotel: ["live", "inbox", "ads", "perf"] };
const TABN = { live: "Trực tiếp", market: "Thị trường", perf: "Hiệu quả", inbox: "Tin nhắn", ads: "Quảng cáo" };
const range = () => S.per === "tuy-chon" ? [S.from, S.to] : [T - +S.per + 1, T];

// ---------- measures ----------
function M(hs, [a, b], ch = "all") {
  const m = { imp: 0, clk: 0, cost: 0, lead: 0, book: 0, rev: 0, budget: 0, rn: 0, av: 0, room: 0, reply: 0 }, n = b - a + 1;
  for (const id of hs) { const h = H[id]; for (const c of h.camp) { if (ch !== "all" && c.ch !== ch) continue; const x = h.ad[c.ch]; m.budget += c.cap * n; for (let i = a; i <= b; i++) for (const k in x) m[k] += x[k][i] }
    for (let i = a; i <= b; i++) { m.rn += h.occ[i] * h.rooms; m.av += h.rooms; m.room += h.occ[i] * h.rooms * h.adr[i] } m.reply += h.reply / hs.length }
  m.roas = m.cost ? m.rev / m.cost : 0; m.cpa = m.book ? m.cost / m.book : 0; m.occ = m.av ? m.rn / m.av : 0; m.adr = m.rn ? m.room / m.rn : 0; m.revpar = m.av ? m.room / m.av : 0; return m }
// the comparison period has the same length; if today is still running, its last day is cut at the same hour
const prevR = ([a, b]) => { const n = b - a + 1; return [Math.max(0, a - n), Math.max(0, a - 1)] };
function cmp(hs, r, ch) { const m = M(hs, r, ch), p = prevR(r), q = M(hs, p, ch); if (r[1] === T) { const l = M(hs, [p[1], p[1]], ch); for (const k of ["imp", "clk", "cost", "lead", "book", "rev"]) q[k] -= l[k] * (1 - dayFrac()); q.roas = q.cost ? q.rev / q.cost : 0; q.cpa = q.book ? q.cost / q.book : 0 } return [m, q] }
const sSum = (cs, [a, b]) => { let s = 0; for (const c of cs) for (let i = a; i <= b; i++) s += C[c].search[i]; return s };
const sPrev = (cs, r) => { const p = prevR(r); let s = sSum(cs, p); if (r[1] === T) s -= sSum(cs, [p[1], p[1]]) * (1 - dayFrac()); return s };
function mix(cs, k, [a, b]) { const o = MIX[k].map(() => 0); let t = 0; for (const c of cs) for (let i = a; i <= b; i++) { const w = C[c].search[i], s = share(C[c], k, i); t += w; s.forEach((v, j) => o[j] += v * w) } return o.map((v, j) => [MIX[k][j], v / t]) }
const delta = (a, b, good = 1) => { if (!b) return ""; const d = a / b - 1; return `<span class="d ${d * good >= 0 ? "g" : "r"}">${d >= 0 ? "tăng" : "giảm"} ${nf(Math.abs(d) * 100, 1)}%</span>` };

// ---------- pieces ----------
const kpi = L => `<div class="k">${L.map(([n, v, d], i) => `<div class="${i ? "" : "first"}"><small>${n}</small><b data-k="${i}">${v}</b>${d || ""}</div>`).join("")}</div>`;
const bars = (L, go) => { const m = Math.max(...L.map(x => x[1]), 1e-9); return `<div class="bars">${L.map(([n, v, t, id], i) => { const g = go && id && allowed(id), tag = g ? "button" : "div"; return `<${tag} class="br ${v === m ? "top" : ""}" ${g ? `data-go="${id}" type="button"` : ""}><span>${E(n)}</span><b>${t}</b><u style="--w:${v / m * 100}%"></u></${tag}>` }).join("")}</div>` };
let charts = [], ro = null;
const chart = (series, fmt, label) => { charts.push([series, fmt]); return `<svg class="chart" data-c="${charts.length - 1}" role="img" aria-label="${E(label)}"></svg>` };
function drawC(el) { const [S2, fmt] = charts[+el.dataset.c] || []; if (!S2) return; const w = el.clientWidth, h = el.clientHeight, mx = Math.max(...S2.flatMap(s => s.v)) * 1.12 || 1, n = S2[0].v.length, X = i => 4 + i / Math.max(1, n - 1) * (w - 8), Y = v => h - 24 - v / mx * (h - 48), P = v => v.map((y, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(y).toFixed(1)).join("");
  const a = S2[0]; let o = [.5, 1].map(k => `<line x1="0" x2="${w}" y1="${Y(mx / 1.12 * k)}" y2="${Y(mx / 1.12 * k)}" stroke="var(--line)"/><text x="0" y="${Y(mx / 1.12 * k) - 5}">${fmt(mx / 1.12 * k)}</text>`).join("");
  o += `<path d="${P(a.v)}L${X(n - 1)} ${h - 24}L4 ${h - 24}Z" fill="var(--aqua)" opacity=".16"/>`; if (S2[1]) o += `<path d="${P(S2[1].v)}" fill="none" stroke="var(--mut)" stroke-dasharray="3 5" stroke-width="1.5"/>`;
  o += `<path d="${P(a.v)}" fill="none" stroke="var(--aqua)" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${X(n - 1)}" cy="${Y(a.v[n - 1])}" r="4.5" fill="var(--sand)"/><text x="0" y="${h - 5}">${a.x[0]}</text><text x="${w}" y="${h - 5}" text-anchor="end">${a.x[1]}</text>`; el.innerHTML = o }
const dd = i => { const d = dayDate(i); return d.getDate() + "/" + (d.getMonth() + 1) };
function trend(get, fmt, label) { let [a, b] = range(); if (b - a < 6) a = Math.max(0, b - 6); const last = b === T ? b - 1 : b, v = [], q = [], n = last - a + 1; for (let i = a; i <= last; i++) { v.push(get(i)); q.push(get(Math.max(0, i - n))) } return chart([{ v, x: [dd(a), dd(last)] }, { v: q }], fmt, label) + `<p class="s">Nét liền là kỳ này${b === T ? ", tính đến hết hôm qua" : ""}. Nét đứt là kỳ trước.</p>` }
const cityXY = c => [(c.lon - 102) * 19.22, (23.6 - c.lat) * 20];
function map(id) {
  const cs = NODE[id].type === "vn" ? CITY : CITY.filter(c => cities(id).includes(c.id)), P = cs.map(cityXY), full = NODE[id].type === "vn"; let vb = [0, 0, 270, 310];
  if (!full) { let x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1])), s = Math.max(y1 - y0 + 60, (x1 - x0 + 100), 100); vb = [(x0 + x1) / 2 - s / 2, (y0 + y1) / 2 - s / 2, s, s] }
  const k = full ? 1 : vb[2] / 270 * 1.05, mx = Math.max(...cs.map(c => c.search[T - 1])), hub = [C["ha-noi"], C["sai-gon"]].map(cityXY);
  const arcs = cs.flatMap(c => hub.map(h => { const p = cityXY(c); if (Math.hypot(h[0] - p[0], h[1] - p[1]) < 6) return ""; return `<path class="arc" d="M${h[0]} ${h[1]}Q${Math.max(h[0], p[0]) + 34} ${(h[1] + p[1]) / 2} ${p[0]} ${p[1]}" vector-effect="${full ? "none" : "non-scaling-stroke"}"/>` })).join("");
  return `<svg class="map" viewBox="${vb.join(" ")}" role="group" aria-label="Bản đồ nhu cầu tìm phòng. Chọn một điểm đến để xem."><use href="#vn" class="land" width="270" height="310"/>${full ? `<g fill="var(--mut)"><circle cx="190" cy="141" r="1.3"/><circle cx="196" cy="144" r="1"/><circle cx="188" cy="147" r="1"/><circle cx="232" cy="262" r="1.2"/><circle cx="240" cy="270" r="1"/><circle cx="228" cy="276" r="1"/><circle cx="246" cy="256" r="1"/></g><text class="isl" x="193" y="157" text-anchor="middle">QĐ. Hoàng Sa</text><text class="isl" x="236" y="289" text-anchor="middle">QĐ. Trường Sa</text>` : ""}${arcs}${cs.map((c, i) => { const [x, y] = P[i], r = (2.2 + 3.6 * Math.sqrt(c.search[T - 1] / mx)) * k, hs = hotels(c.id), hot = actionsFor(hs).some(a => a.kind === "help"), g = allowed(c.id); const tx = c.side === "r" ? [x + r + 3 * k, "start"] : c.side === "l" ? [x - r - 3 * k, "end"] : [x + 2, "middle"]; return `<g ${g ? `data-go="${c.id}" tabindex="0" role="button" aria-label="${E(c.name)}"` : ""}><circle cx="${x}" cy="${y}" r="${9 * k}" fill="transparent"/><circle class="ring" style="animation-delay:${-i * .37}s" cx="${x}" cy="${y}" r="${r}"/><circle class="${hot ? "hot" : "dot"}" data-dot="${c.id}" cx="${x}" cy="${y}" r="${r}"/><text style="font-size:${8.6 * k}px;stroke-width:${2.4 * k}px" x="${tx[0]}" y="${c.side === "b" ? y + r + 10 * k : y + c.dy * k + 3 * k}" text-anchor="${tx[1]}">${E(c.name)}</text></g>` }).join("")}</svg>` }
const actHtml = (a, hotel) => `<article class="act ${a.kind}" data-a="${a.id}"><h3>${E(a.title)}</h3><div class="b"><button class="go" type="button" data-ok="${a.id}">${E(a.ok)}</button>${a.kind === "help" ? "" : `<button type="button" data-no="${a.id}">Bỏ qua</button>`}</div><p>${hotel ? "" : `<button class="lk" type="button" data-go="${a.hotel}">${E(H[a.hotel].name)}</button>, ${E(C[H[a.hotel].city].name)}. `}${E(a.why)} ${a.gain ? `<span class="g">${E(a.gain)}.</span>` : ""} <small>${AGENT[a.agent]}, ${ago(a.at)}</small></p></article>`;
const feedLi = (f, one, n) => `<li class="${n ? "new" : ""}"><time>${hm(f.at)}</time><span>${E(f.text)}<br><small>${AGENT[f.agent]}${one ? "" : ", " + E(H[f.hotel].name)}</small></span></li>`;
let more = 6;

// ---------- screens ----------
const V = {
  live() {
    const hs = hotels(S.scope), t = NODE[S.scope].type, one = t === "hotel", A = actionsFor(hs), h = one && H[hs[0]];
    const hero = `<section class="hero"><div><h1 id="hh"></h1><p class="s" id="hs" style="margin-top:8px"></p><div class="big">${[["Chi quảng cáo hôm nay", "cost"], ["Đặt phòng từ quảng cáo", "book"], ["Lượt nhấp hôm nay", "clk"], [one ? "Hội thoại đang mở" : "Hội thoại AI đang xử lý", "msg"]].map(([n, k]) => `<div data-l="${k}"><b></b><small>${n}</small></div>`).join("")}</div></div>${one ? `<div><p class="s">Lượt nhấp quảng cáo, từng nhịp</p><svg class="chart" id="pulse" role="img" aria-label="Lượt nhấp trực tiếp"></svg><p class="s">Công suất hôm nay <b>${pct(h.occ[T])}</b>, giá trung bình <b>${vnd(h.adr[T])}</b></p></div>` : map(S.scope)}</section>`;
    return hero + `<div class="grid" style="margin-top:14px"><section class="card c7"><h2>Cần bạn xử lý</h2><div id="acts"></div></section><section class="card c5"><h2>Agent đang làm</h2><div class="ag" id="ag"></div><ul id="feed"></ul></section></div>` },
  market() {
    const r = range(), n = NODE[S.scope], cs = n.type === "vn" ? CITY.map(c => c.id) : n.type === "reg" ? CITY.filter(c => "mien-" + c.region === n.id).map(c => c.id) : n.type === "city" ? [n.id] : cities(S.scope), tot = sSum(cs, r), pr = sPrev(cs, r), hs = hotels(S.scope), m = M(hs, r);
    const L = cs.map(c => { const v = sSum([c], r); return [C[c].name, v, `${nf(v / 1e3, 1)}k ${delta(v, sPrev([c], r))}`, c] }).sort((a, b) => b[1] - a[1]);
    const mk = (k, rr) => { const l = mix(cs, k, rr || r).map(([a, v]) => [a, v, pct(v)]); return k === "age" || k === "lead" ? l : l.sort((a, b) => b[1] - a[1]) };
    const gap = cs.map(c => { const x = hs.filter(h => H[h].city === c), cost = M(x, r).cost; return [c, sSum([c], r) / tot, m.cost ? cost / m.cost : 0, x] }).filter(g => g[3].length).sort((a, b) => (b[1] - b[2]) - (a[1] - a[2]))[0], nd = mk("need"), old = Object.fromEntries(mix(cs, "need", prevR(r))), rise = nd.map(x => [x[0], x[1] / old[x[0]] - 1]).sort((a, b) => b[1] - a[1])[0], og = mk("origin");
    const intl = og.filter(o => ["Hàn Quốc", "Trung Quốc", "Âu, Úc, Mỹ", "Đông Nam Á"].includes(o[0])).reduce((a, o) => a + o[1], 0);
    const areas = n.type === "vn" ? REG.map(([id, nm]) => { const c = CITY.filter(x => x.region === id).map(x => x.id), v = sSum(c, r); return [nm, v, pct(v / tot), "mien-" + id] }).sort((a, b) => b[1] - a[1]) : null;
    return kpi([["Lượt tìm phòng", kn(tot), delta(tot, pr)], ["Khách quốc tế", pct(intl)], ["Nguồn khách lớn nhất", E(og[0][0])], ["Ngân sách quảng cáo", vnd(m.budget)], ["Doanh thu trên chi phí", nf(m.roas, 1) + " lần"]]) +
      `<div class="grid" style="margin-top:14px">${cs.length > 1 ? `<section class="card c7"><h2>Khách đang tìm phòng ở đâu</h2>${bars(L, 1)}</section>` : `<section class="card c7"><h2>Nhu cầu tìm phòng theo ngày</h2>${trend(i => sSum(cs, [i, i]), kn, "Lượt tìm phòng theo ngày")}</section>`}
      <div class="c5 st2"><section class="sug"><h2>Nên làm ngay</h2>${cs.length > 1 ? `<p>${E(C[gap[0]].name)} chiếm ${pct(gap[1])} nhu cầu nhưng chỉ nhận ${pct(gap[2])} chi phí quảng cáo.</p>` : `<p>${E(og[0][0])} là nguồn khách lớn nhất, chiếm ${og[0][2]} lượt tìm.</p>`}<p>Nhu cầu "${E(rise[0])}" tăng nhanh nhất so với kỳ trước.</p><button type="button" data-sug="${gap ? gap[0] : cs[0]}">Tạo đề xuất ngân sách</button></section>${areas ? `<section class="card"><h2>Theo miền</h2>${bars(areas, 1)}</section>` : ""}</div>
      <section class="card c6"><h2>Khách đến từ đâu</h2>${bars(og)}</section><section class="card c6"><h2>Khách cần gì</h2>${bars(nd)}</section>
      <section class="card c4"><h2>Độ tuổi</h2>${bars(mk("age"))}</section><section class="card c4"><h2>Đi cùng ai</h2>${bars(mk("party"))}</section><section class="card c4"><h2>Đặt trước bao lâu</h2>${bars(mk("lead"))}</section>
      ${cs.length > 1 ? `<section class="card c12"><h2>Nhu cầu theo ngày</h2>${trend(i => sSum(cs, [i, i]), kn, "Lượt tìm phòng theo ngày")}</section>` : `<section class="card c12"><h2>Khách sạn đang quản lý</h2>${bars(hs.map(h => { const x = M([h], r); return [H[h].name, x.occ, pct(x.occ), h] }).sort((a, b) => b[1] - a[1]), 1)}<p class="s">Công suất phòng trong kỳ.</p></section>`}</div>` },
  perf() {
    const hs = hotels(S.scope), t = NODE[S.scope].type, r = range(), [m, p] = cmp(hs, r, S.ch), bad = hs.filter(h => { const x = M([h], r, S.ch); return x.cpa > m.cpa * 1.25 }).length;
    const ad = { bud: ["Tổng ngân sách", vnd(m.budget)], cost: ["Đã chi", vnd(m.cost), delta(m.cost, p.cost)], rev: ["Doanh thu từ quảng cáo", vnd(m.rev), delta(m.rev, p.rev)], roas: ["Doanh thu trên chi phí", nf(m.roas, 1) + " lần", delta(m.roas, p.roas)], cpa: ["Chi phí mỗi đặt phòng", vnd(m.cpa), delta(m.cpa, p.cpa, -1)], book: ["Đặt phòng", nf(m.book), delta(m.book, p.book)], occ: ["Công suất", pct(m.occ), delta(m.occ, p.occ)], adr: ["Giá phòng trung bình", vnd(m.adr), delta(m.adr, p.adr)], rp: ["Doanh thu mỗi phòng", vnd(m.revpar), delta(m.revpar, p.revpar)], rep: ["AI trả lời trong", nf(m.reply, 1) + " phút"], bad: ["Khách sạn cần chú ý", bad + "/" + hs.length], hot: ["Khách sạn", hs.length] };
    const K = { vn: ["rev", "bud", "cost", "roas", "cpa", "book"], reg: ["rev", "bud", "cost", "roas", "cpa", "book"], city: ["rev", "bud", "roas", "cpa", "occ", "hot"], mine: ["bad", "rev", "bud", "cost", "cpa", "rep"], org: ["rev", "occ", "rp", "bud", "cpa", "rep"], hotel: ["rp", "occ", "adr", "rev", "cpa", "rep"] }[t];
    const F = [["Hiển thị", m.imp], ["Nhấp", m.clk], ["Hội thoại", m.lead], ["Đặt phòng", m.book]], ks = kids(S.scope);
    const row = (n, x, id) => `<tr><td>${id ? `<button class="lk" type="button" data-go="${id}">${E(n)}</button>` : E(n)}</td><td>${vnd(x.cost)}</td><td>${nf(x.book)}</td><td>${vnd(x.cpa)}</td><td>${nf(x.roas, 1)}</td><td>${pct(x.occ)}</td></tr>`;
    const inS = k => hotels(k).filter(h => hs.includes(h));
    return kpi(K.map(k => ad[k])) + `<div class="grid" style="margin-top:14px"><section class="card c7"><h2>Doanh thu từ quảng cáo theo ngày</h2>${trend(i => M(hs, [i, i], S.ch).rev, vnd, "Doanh thu từ quảng cáo theo ngày")}</section>
      <section class="card c5"><h2>Từ hiển thị đến đặt phòng</h2><div class="bars">${F.map(([n, v], i) => `<div class="br ${i === 3 ? "top" : ""}"><span>${n}${i ? ` <small>${nf(v / F[i - 1][1] * 100, 1)}% của bước trước</small>` : ""}</span><b>${nf(v)}</b><u style="--w:${Math.max(1.5, Math.log10(v + 1) / Math.log10(F[0][1] + 1) * 100)}%"></u></div>`).join("")}</div><p class="s">Thanh vẽ theo thang log để thấy được bước cuối.</p></section>
      ${ks.length ? `<section class="card c12"><h2>${{ vn: "Theo miền", reg: "Theo điểm đến", mine: "Theo điểm đến", city: "Theo khách hàng", org: "Theo khách sạn" }[t]}</h2><div class="tw"><table><thead><tr><th>Tên</th><th>Đã chi</th><th>Đặt phòng</th><th>Chi phí/đặt</th><th>Doanh thu/chi</th><th>Công suất</th></tr></thead><tbody>${ks.map(k => [k, M(inS(k), r, S.ch)]).sort((a, b) => b[1].rev - a[1].rev).map(([k, x]) => row(NODE[k].name, x, k)).join("")}</tbody></table></div></section>` : ""}
      <section class="card c12"><h2>Theo kênh quảng cáo</h2>${bars(CH.filter(c => S.ch === "all" || c[0] === S.ch).map(c => { const x = M(hs, r, c[0]); return [c[1], x.cost, `${vnd(x.cost)}, ${nf(x.book)} đặt phòng, ${nf(x.roas, 1)} lần`] }).sort((a, b) => b[1] - a[1]))}</section></div>` },
  ads() {
    const h = H[hotels(S.scope)[0]], A = acts.filter(a => a.hotel === h.id && a.agent === "ads");
    return `<div class="grid"><section class="card c7"><h2>Chiến dịch đang chạy</h2>${h.camp.filter(c => S.ch === "all" || c.ch === S.ch).map(c => `<div class="cp" data-camp="${c.ch}"><div><h3>${E(c.name)}</h3><small>${CH.find(x => x[0] === c.ch)[1]}</small></div><button type="button" data-tog="${c.ch}">${c.on ? "Tạm dừng" : "Chạy lại"}</button><u><i></i></u><small class="q"></small><span class="r"></span></div>`).join("")}</section>
      <section class="card c5"><h2>Agent đề xuất</h2>${A.map(a => actHtml(a, 1)).join("") || `<p class="em">Chưa có đề xuất mới. Agent quảng cáo vẫn đang theo dõi.</p>`}</section><section class="card c12"><h2>Chi phí theo ngày</h2>${trend(i => M([h.id], [i, i], S.ch).cost, vnd, "Chi phí theo ngày")}</section></div>` },
  inbox() { return `<div class="inb ${S.th ? "open" : ""}" id="inb"><section class="card tl" id="tl" aria-label="Hội thoại"></section><section class="card pn" id="pn"></section></div>` }
};

// ---------- filters: shown only where they change something ----------
function filters() {
  const seg = (k, L) => `<div class="seg" role="group">${L.map(([v, n]) => `<button type="button" data-f="${k}" data-v="${v}" aria-pressed="${S[k] === v}">${n}</button>`).join("")}</div>`;
  let o = ""; if (["market", "perf", "ads"].includes(S.tab)) { o += seg("per", [["1", "Hôm nay"], ["7", "7 ngày"], ["30", "30 ngày"], ["90", "90 ngày"], ["tuy-chon", "Tùy chọn"]]); if (S.per === "tuy-chon") o += `<div class="dates"><label class="s" for="d1">Từ</label><input id="d1" type="date" min="${iso(dayDate(60))}" max="${iso(TODAY)}" value="${iso(dayDate(S.from))}"><label class="s" for="d2">đến</label><input id="d2" type="date" min="${iso(dayDate(60))}" max="${iso(TODAY)}" value="${iso(dayDate(S.to))}"></div>` }
  if (["perf", "ads"].includes(S.tab)) o += seg("ch", [["all", "Mọi kênh"], ...CH.map(c => [c[0], c[1]])]);
  if (S.tab === "inbox") o += seg("ist", [["all", "Tất cả"], ["need", "Cần người"], ["ai", "AI trả lời"], ["human", "Nhân viên"], ["booked", "Đã đặt"]]) + seg("ich", [["all", "Mọi kênh"], ...TCH.map(c => [c, c])]);
  $("filters").innerHTML = o }

// ---------- inbox ----------
const box = () => inbox(hotels(S.scope)[0]);
const shown = () => box().filter(t => (S.ist === "all" || (S.ist === "booked" ? t.booked : t.state === S.ist)) && (S.ich === "all" || t.ch === S.ich)).sort((a, b) => (b.state === "need") - (a.state === "need") || b.at - a.at);
const stN = t => t.typing ? ["", "AI đang gõ"] : { need: ["w", "Cần người"], ai: ["", "AI trả lời"], human: ["h", "Nhân viên"] }[t.state];
function drawList() { const l = shown(); $("tl").innerHTML = l.map(t => { const s = stN(t); return `<button type="button" class="th ${t.id === S.th ? "on" : ""}" data-th="${t.id}"><b>${E(t.name)}</b><span class="st ${s[0]}">${s[1]}</span><p>${E(t.msgs[t.msgs.length - 1][1])}</p><small>${E(t.ch)}${t.booked ? ", đã đặt" : ""}</small><small>${ago(t.at)}</small></button>` }).join("") || `<p class="em">Không có hội thoại nào khớp bộ lọc.</p>` }
function drawMsgs(keep) { const t = box().find(x => x.id === S.th), el = $("ms"); if (!t || !el) return; const end = el.scrollHeight - el.scrollTop - el.clientHeight < 80; el.innerHTML = t.msgs.map(m => `<div class="m ${m[0]}"><small>${{ guest: E(t.name), ai: "Agent", staff: "Nhân viên" }[m[0]]}, ${hm(m[2])}</small>${E(m[1])}</div>`).join("") + (t.typing ? `<div class="m ai ty" aria-label="Agent đang gõ">Agent đang gõ</div>` : ""); if (end || !keep) el.scrollTop = el.scrollHeight }
function drawPane() { if (!S.th && matchMedia("(min-width:1041px)").matches) { S.th = shown()[0]?.id || null; drawList() } const t = box().find(x => x.id === S.th), p = $("pn"); $("inb").classList.toggle("open", !!t); if (!t) { p.innerHTML = `<p class="note">Chọn một hội thoại để xem.</p>`; return } t.unread = 0;
  p.innerHTML = `<header><button type="button" class="back" data-th="">Quay lại</button><div><b>${E(t.name)}</b><br><small>${E(t.ch)}${t.booked ? ", đã đặt phòng" : ", chưa đặt phòng"}. Đồng bộ với InnSync</small></div>${t.state === "human" ? `<button type="button" data-ai="${t.id}">Trả lại cho AI</button>` : `<button type="button" class="go" data-take="${t.id}">Nhận hội thoại</button>`}</header><div class="ms" id="ms" aria-live="polite"></div>${t.state === "human" ? `<form id="send"><label class="vh" for="msg">Tin nhắn</label><textarea id="msg" placeholder="Nhắn cho ${E(t.name)}" maxlength="1000"></textarea><button class="go">Gửi</button></form>` : `<p class="note">${t.state === "need" ? E(t.why) + ". Agent đã dừng, đang chờ nhân viên." : "Agent đang trả lời. Khi bạn nhận, agent dừng ngay."}</p>`}`; drawMsgs() }

// ---------- live refresh: numbers only, never what a person is using ----------
let hist = Array.from({ length: 48 }, () => 2 + Math.random() * 6), lastFeed = 0, actKey = "";
const setT = (el, v) => { if (el && el.textContent !== v) { el.textContent = v; const p = el.parentElement; p.classList.remove("up"); void p.offsetWidth; p.classList.add("up") } };
function drawActs(force) { const hs = hotels(S.scope), all = actionsFor(hs), hp = all.filter(a => a.kind === "help"), A = [...hp.slice(0, 3), ...all.filter(a => a.kind !== "help"), ...hp.slice(3)], key = A.slice(0, more).map(a => a.id).join() + A.length; if (!force && key === actKey) return; if (!force && $("acts").contains(document.activeElement)) return; actKey = key;
  $("acts").innerHTML = A.slice(0, more).map(a => actHtml(a, hs.length === 1)).join("") + (A.length > more ? `<button type="button" data-more>Xem thêm ${A.length - more} việc</button>` : "") || `<p class="em">Không còn việc nào chờ bạn. Các agent vẫn đang chạy.</p>` }
function refresh() {
  const hs = hotels(S.scope), A = actionsFor(hs), help = A.filter(a => a.kind === "help").length; $("clock").textContent = S.run ? "Trực tiếp " + hms(Date.now()) : "Đã tạm dừng";
  document.querySelectorAll("#tabs em").forEach(e => { e.textContent = e.dataset.n === "live" ? A.length || "" : help || "" });
  if (S.tab === "live") { const m = M(hs, [T, T]), open = hs.reduce((a, h) => a + inbox(h).filter(t => NODE[S.scope].type === "hotel" || t.state === "ai").length, 0);
    $("hh").textContent = A.length ? A.length + " việc đang chờ bạn" : "Mọi thứ đang chạy tốt"; $("hs").textContent = (help ? help + " khách cần người hỗ trợ. " : "") + `5 agent đang chạy cho ${hs.length} khách sạn.`;
    const v = { cost: vnd(m.cost), book: nf(m.book), clk: nf(m.clk), msg: nf(open) }; for (const k in v) setT(document.querySelector(`[data-l=${k}] b`), v[k]);
    drawActs(); const f = feed.filter(x => hs.includes(x.hotel)).slice(0, 14), nw = f.filter(x => x.at > lastFeed); if (nw.length || !$("feed").children.length) { const first = !$("feed").children.length; $("feed").innerHTML = f.map(x => feedLi(x, hs.length === 1, !first && x.at > lastFeed)).join(""); lastFeed = f[0]?.at || 0 }
    const now = {}; feed.forEach(x => { if (hs.includes(x.hotel) && !now[x.agent]) now[x.agent] = x.text }); $("ag").innerHTML = Object.keys(AGENT).map(k => `<div><i></i><b>${AGENT[k]}</b><small>${E(now[k] || "Đang theo dõi")}</small></div>`).join("");
    document.querySelectorAll("[data-dot]").forEach(d => d.setAttribute("class", actionsFor(hotels(d.dataset.dot)).some(a => a.kind === "help") ? "hot" : "dot"));
    if ($("pulse")) { charts[999] = [[{ v: hist, x: ["1 phút trước", "bây giờ"] }], v => nf(v)]; $("pulse").dataset.c = 999; drawC($("pulse")) } }
  if (S.tab === "ads") { const h = H[hs[0]]; h.camp.forEach(c => { const e = document.querySelector(`[data-camp=${c.ch}]`); if (!e) return; const a = h.ad[c.ch], x = a.cost[T]; e.classList.toggle("x", !c.on); e.querySelector("i").style.width = Math.min(100, x / c.cap * 100) + "%"; e.querySelector(".q").textContent = c.on ? `Hôm nay ${nf(a.clk[T])} nhấp, ${nf(a.book[T])} đặt phòng` : "Đang tạm dừng"; e.querySelector(".r").textContent = `${nf(x)} / ${nf(c.cap)} ₫` }) }
  if (S.tab === "inbox") { drawList(); if (changed.has(hs[0])) { const t = box().find(x => x.id === S.th); if (t && $("pn").dataset.st !== t.state && t.state === "need") { drawPane() } else drawMsgs(1); if (t) $("pn").dataset.st = t.state } }
}
function step() { if (!S.run || document.hidden) return; tick(hotels(S.scope)); hist.push(pulse.clk); hist.shift(); refresh(); if (S.tab === "perf" && S.per === "1" && !$("view").contains(document.activeElement)) paint() }

// ---------- navigation ----------
const badge = id => { const n = actionsFor(hotels(id)).length; return n ? `<em>${n}</em>` : "" };
function tree(q = "") {
  const u = me(), row = (id, l) => `<button type="button" class="n l${l} ${id === S.scope ? "on" : ""}" data-go="${id}" ${id === S.scope ? 'aria-current="page"' : ""}><span>${E(NODE[id].name)}</span>${badge(id)}</button>`, ok = id => !q || nrm(NODE[id].name).includes(nrm(q));
  if (q) return Object.keys(NODE).filter(i => allowed(i) && ok(i)).map(i => row(i, 1).replace("</span>", ` <small>${KINDN[NODE[i].type]}</small></span>`)).join("") || `<p class="em">Không tìm thấy.</p>`;
  if (u.root.startsWith("ks-")) return row(u.root, 1);
  const cur = S.scope, inC = c => hotels(cur).some(h => H[h].city === c) && !["vn", "reg", "mine"].includes(NODE[cur].type), cty = (c, l) => row(c, l) + (inC(c) ? [...new Set(hotels(c).map(h => H[h].org))].map(o => row(o, 3) + hotels(o).filter(h => H[h].city === c).map(h => row(h, 4)).join("")).join("") : "");
  return u.root === "viet-nam" ? row("viet-nam", 1) + REG.map(r => row("mien-" + r[0], 1) + CITY.filter(c => c.region === r[0]).map(c => cty(c.id, 2)).join("")).join("") : row("cua-toi", 1) + cities("cua-toi").map(c => cty(c, 2)).join("") }
const nrm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
function shell() {
  const n = NODE[S.scope], up = []; let x = n.up; while (x) { if (allowed(x)) up.unshift(x); x = NODE[x].up } if (me().root === "cua-toi" && n.id !== "cua-toi") up.unshift("cua-toi");
  $("scopeName").textContent = n.name; $("scopeKind").textContent = KINDN[n.type]; $("crumb").innerHTML = up.map(i => `<button type="button" data-go="${i}">${E(NODE[i].name)}</button>`).join("");
  $("tabs").innerHTML = TABS[n.type].map(t => `<button type="button" role="tab" aria-selected="${t === S.tab}" data-tab="${t}">${TABN[t]}${t === "live" || t === "inbox" ? `<em data-n="${t}"></em>` : ""}</button>`).join(""); $("tree").innerHTML = tree() }
function paint() { charts = []; ro?.disconnect(); actKey = ""; lastFeed = 0; filters(); $("view").innerHTML = V[S.tab](); if (S.tab === "inbox") { drawList(); drawPane() } if (S.tab === "live") drawActs(1); refresh(); ro = new ResizeObserver(L => L.forEach(e => drawC(e.target))); document.querySelectorAll("svg.chart").forEach(e => ro.observe(e)) }
function go(id, tab) { if (!allowed(id)) id = me().root; const same = S.scope === id; S.scope = id; if (!same) { S.th = null; S.ist = "all"; S.ich = "all"; more = 6; hist = hist.map(() => 1 + Math.random() * 5) } if (tab) S.tab = tab; if (!TABS[NODE[id].type].includes(S.tab)) S.tab = "live"; try { history.replaceState(null, "", "#" + id) } catch { } $("sheet").close?.(); shell(); paint(); if (!same) scrollTo(0, 0); save() }
const save = () => { try { localStorage.setItem("cm1", JSON.stringify({ user: S.user, per: S.per === "tuy-chon" ? "30" : S.per })) } catch { } };
let tt; function toast(t, undo) { clearTimeout(tt); const e = $("toast"); e.textContent = ""; const s = document.createElement("span"); s.textContent = t; e.append(s); if (undo) { const b = document.createElement("button"); b.type = "button"; b.textContent = "Hoàn tác"; b.onclick = () => { undo(); e.textContent = ""; shell(); paint() }; e.append(b) } else e.style.paddingRight = "16px"; tt = setTimeout(() => e.textContent = "", 6000) }
const drop = id => { const i = acts.findIndex(a => a.id === id); return [acts.splice(i, 1)[0], i] };
function take(hid, id) { const t = inbox(hid).find(x => x.id === id); if (!t) return; t.state = "human"; t.typing = 0; S.ist = "all"; S.ich = "all"; S.th = id; say(hid, "book", "Nhân viên đã nhận hội thoại, agent dừng trả lời") }

document.addEventListener("click", e => {
  const b = e.target.closest("[data-go],[data-tab],[data-f],[data-ok],[data-no],[data-more],[data-tog],[data-th],[data-take],[data-ai],[data-sug]"); if (!b) return; const d = b.dataset;
  if (d.go) return go(d.go); if (d.tab) { S.tab = d.tab; shell(); return paint() }
  if (d.f) { S[d.f] = d.v; if (d.f === "per") save(); if (d.f[0] === "i" && !shown().some(t => t.id === S.th)) S.th = null; paint(); document.querySelector(`[data-f="${d.f}"][data-v="${CSS.escape(d.v)}"]`)?.focus(); return }
  if (d.ok) { if (d.ok[0] === "n") { const a = actionsFor(me().hotels).find(x => x.id === d.ok); if (!a) return; take(a.hotel, a.thread); return go(a.hotel, "inbox") } const [a, i] = drop(d.ok), un = a.run?.(); say(a.hotel, a.agent, "Đã được duyệt: " + a.title); toast("Đã duyệt: " + a.title, () => { un?.(); acts.splice(i, 0, a) }); shell(); return paint() }
  if (d.no) { const [a, i] = drop(d.no); toast("Đã bỏ qua: " + a.title, () => acts.splice(i, 0, a)); shell(); return paint() }
  if ("more" in d) { more += 10; return drawActs(1) }
  if (d.tog) { const c = H[hotels(S.scope)[0]].camp.find(x => x.ch === d.tog); c.on = !c.on; toast((c.on ? "Đã chạy lại: " : "Đã tạm dừng: ") + c.name, () => c.on = !c.on); return paint() }
  if ("th" in d) { S.th = d.th || null; drawList(); drawPane(); return }
  if (d.take) { take(hotels(S.scope)[0], d.take); paint(); shell(); $("msg")?.focus(); return } if (d.ai) { const t = box().find(x => x.id === d.ai); t.state = "ai"; paint(); shell(); return }
  if (d.sug) { const h = hotels(d.sug).map(i => H[i]).sort((a, b) => M([b.id], [T - 29, T]).roas - M([a.id], [T - 29, T]).roas)[0]; addAct(h, "budget", true); b.disabled = true; b.textContent = "Đã đưa vào việc cần xử lý"; toast("Đã tạo đề xuất cho " + h.name); shell(); refresh() } });
document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("g[data-go]")) { e.preventDefault(); go(e.target.dataset.go) } if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.target.id === "msg") { e.preventDefault(); e.target.form.requestSubmit() } });
document.addEventListener("submit", e => { if (e.target.id !== "send") return; e.preventDefault(); const v = $("msg").value.trim(); if (!v) return $("msg").focus(); const t = box().find(x => x.id === S.th); t.msgs.push(["staff", v, Date.now()]); t.at = Date.now(); $("msg").value = ""; drawMsgs(); drawList() });
document.addEventListener("change", e => { if (e.target.id === "d1" || e.target.id === "d2") { const i = v => { const [y, m, d] = v.split("-").map(Number); return Math.max(60, Math.min(T, T - Math.round((TODAY - new Date(y, m - 1, d)) / 864e5))) }; if (!$("d1").value || !$("d2").value) return; let a = i($("d1").value), b = i($("d2").value); if (a > b) [a, b] = [b, a]; S.from = a; S.to = b; paint() }
  if (e.target.id === "user") { S.user = e.target.value; S.tab = "live"; S.scope = ""; go(me().root) } });
$("scopeBtn").onclick = () => { $("q").value = ""; $("sheetTree").innerHTML = tree(); $("sheet").showModal() }; $("close").onclick = () => $("sheet").close(); $("q").oninput = () => $("sheetTree").innerHTML = tree($("q").value.trim());
$("pause").onclick = () => { S.run = !S.run; $("pause").textContent = S.run ? "Tạm dừng" : "Chạy tiếp"; $("pause").setAttribute("aria-pressed", !S.run); document.body.classList.toggle("off", !S.run); refresh() };
addEventListener("hashchange", () => { const i = location.hash.slice(1); if (i && i !== S.scope && NODE[i]) go(i) });
const boot = st => { try { Object.assign(S, JSON.parse(localStorage.getItem("cm1") || "{}")) } catch { } Object.assign(S, st?.S || {}); if (!USERS.some(u => u.id === S.user)) S.user = "admin"; S.th = null; $("user").innerHTML = USERS.map(u => `<option value="${u.id}">${E(u.name)}</option>`).join(""); $("user").value = S.user; const h = location.hash.slice(1); const i = NODE[h] && allowed(h) ? h : st?.S?.scope && allowed(st.S.scope) ? st.S.scope : me().root; S.scope = ""; go(i); if (st?.d && $("msg")) $("msg").value = st.d; setInterval(step, 1300) };
const hot = window.claude?.hot; hot?.snapshot(() => ({ S, d: $("msg")?.value || "" })); hot?.ready ? hot.ready(boot) : boot(hot?.data);
window.__cm = { S, M, NODE, hotels, sSum, range, go, allowed, shown, mix, cities };
}
