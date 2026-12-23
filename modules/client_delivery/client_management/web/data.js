"use strict";
// Sample data and the live simulation. Every hotel, customer, guest and number here is invented.
const REG = [["bac", "Miền Bắc"], ["trung", "Miền Trung"], ["nam", "Miền Nam"]];
// id, name, region, lat, lon, demand weight, average price (thousand VND), label side and offset on the map
const CITY = [
  ["sa-pa", "Sa Pa", "bac", 22.34, 103.84, 5, 780, "r", 0], ["ha-noi", "Hà Nội", "bac", 21.03, 105.85, 11, 1050, "l", -3],
  ["ha-long", "Hạ Long", "bac", 20.95, 107.08, 8, 1150, "r", 0], ["ninh-binh", "Ninh Bình", "bac", 20.25, 105.97, 5, 820, "l", 5],
  ["hue", "Huế", "trung", 16.46, 107.59, 5, 760, "l", -2], ["da-nang", "Đà Nẵng", "trung", 16.07, 108.22, 16, 1120, "r", -3],
  ["hoi-an", "Hội An", "trung", 15.88, 108.33, 9, 1080, "r", 7], ["quy-nhon", "Quy Nhơn", "trung", 13.78, 109.22, 6, 890, "r", 0],
  ["nha-trang", "Nha Trang", "trung", 12.24, 109.19, 14, 1020, "r", -1], ["da-lat", "Đà Lạt", "trung", 11.94, 108.44, 13, 760, "l", -1],
  ["sai-gon", "TP. Hồ Chí Minh", "nam", 10.78, 106.7, 10, 1180, "l", -4], ["vung-tau", "Vũng Tàu", "nam", 10.35, 107.08, 9, 950, "r", 4],
  ["phu-quoc", "Phú Quốc", "nam", 10.22, 103.96, 12, 1480, "b", 0]
].map(([id, name, region, lat, lon, w, price, side, dy]) => ({ id, name, region, lat, lon, w, price, side, dy }));
// customer: id, name, hotels as [id, name, city, rooms]
const ORG = [
  ["kh-may-ngan", "Mây Ngàn Hospitality", [["ks-may-ngan-sa-pa", "Mây Ngàn Sa Pa", "sa-pa", 32], ["ks-suoi-bac", "Suối Bạc Lodge", "sa-pa", 18]]],
  ["kh-pho-cu", "Phố Cũ Hotels", [["ks-pho-cu", "Phố Cũ Hà Nội", "ha-noi", 41], ["ks-ho-guom-xua", "Hồ Xưa Boutique", "ha-noi", 24], ["ks-trang-an-xanh", "Tràng Xanh Retreat", "ninh-binh", 20]]],
  ["kh-vinh-ngoc", "Vịnh Ngọc Group", [["ks-vinh-ngoc", "Vịnh Ngọc Bay", "ha-long", 64], ["ks-hai-au", "Hải Âu Harbour", "ha-long", 38]]],
  ["kh-song-huong", "Sông Hương Stay", [["ks-ngu-binh", "Ngự Viên Huế", "hue", 26], ["ks-kim-long", "Kim Long Garden", "hue", 19]]],
  ["kh-bien-goi", "Biển Gọi Resorts", [["ks-bien-goi", "Biển Gọi Đà Nẵng", "da-nang", 72], ["ks-non-nuoc", "Non Nước Sands", "da-nang", 48], ["ks-den-long", "Đèn Lồng Riverside", "hoi-an", 30]]],
  ["kh-hoai-pho", "Hoài Phố Homes", [["ks-hoai-pho", "Hoài Phố Villa", "hoi-an", 16], ["ks-cam-chau", "Cẩm Châu Fields", "hoi-an", 22]]],
  ["kh-ghenh-da", "Ghềnh Đá Co.", [["ks-ghenh-da", "Ghềnh Đá Quy Nhơn", "quy-nhon", 36]]],
  ["kh-song-xanh", "Sóng Xanh Group", [["ks-song-xanh", "Sóng Xanh Nha Trang", "nha-trang", 80], ["ks-hon-ngoc", "Hòn Ngọc Seaview", "nha-trang", 45]]],
  ["kh-san-ho", "San Hô Stay", [["ks-san-ho", "San Hô Boutique", "nha-trang", 28]]],
  ["kh-thong-reo", "Thông Reo Đà Lạt", [["ks-thong-reo", "Thông Reo Hill", "da-lat", 34], ["ks-suong-som", "Sương Sớm Villa", "da-lat", 14], ["ks-ho-may", "Hồ Mây Lakeside", "da-lat", 27]]],
  ["kh-da-quy", "Dã Quỳ Hotels", [["ks-da-quy", "Dã Quỳ Garden", "da-lat", 22]]],
  ["kh-ben-thanh", "Bến Sông Sài Gòn", [["ks-ben-song", "Bến Sông Central", "sai-gon", 58], ["ks-hem-nho", "Hẻm Nhỏ Loft", "sai-gon", 20]]],
  ["kh-gio-lanh", "Gió Lành Coast", [["ks-gio-lanh", "Gió Lành Vũng Tàu", "vung-tau", 40], ["ks-hai-dang", "Hải Đăng Stay", "vung-tau", 25]]],
  ["kh-dao-ngoc", "Đảo Nắng Resorts", [["ks-dao-nang", "Đảo Nắng Phú Quốc", "phu-quoc", 90], ["ks-hoang-hon", "Hoàng Hôn Bungalow", "phu-quoc", 33]]]
].map(([id, name, hs]) => ({ id, name, hotels: hs.map(h => h[0]), hs }));
const CH = [["google", "Google", .42, 4600], ["meta", "Meta", .3, 2900], ["tiktok", "TikTok", .12, 2100], ["ota", "OTA Ads", .16, 5200]];
const DAYS = 200, T = DAYS - 1;
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 };
const rng = s => { let a = hash(s); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
const TODAY = (() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()) })();
const dayDate = i => new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - (T - i));
const dayFrac = () => { const n = new Date(); return Math.max(.08, (n.getHours() * 60 + n.getMinutes()) / 1440) };
const F0 = dayFrac();
// season: each city has its own rhythm, weekends are busier
const season = (c, i) => { const d = dayDate(i), k = hash(c.id) % 60; return (1 + .22 * Math.sin((i + k) / 24) + .1 * Math.sin((i + k) / 9)) * ([5, 6].includes(d.getDay()) ? 1.22 : 1) * (1 + (i - T) / DAYS * .18 * (k % 3 - .6)) };
CITY.forEach(c => { const r = rng("d" + c.id); c.search = Array.from({ length: DAYS }, (_, i) => c.w * 420 * season(c, i) * (.9 + r() * .2) * (i === T ? F0 : 1)) });
const HOTEL = [];
ORG.forEach(o => o.hs.forEach(([id, name, city, rooms]) => {
  const c = CITY.find(x => x.id === city), r = rng(id), q = .75 + r() * .55, h = { id, name, city, org: o.id, rooms, type: "hotel", q };
  h.adr0 = c.price * 1000 * (.82 + r() * .4); h.occ = []; h.adr = []; h.reply = 1.2 + r() * 4; h.contract = 12 + Math.floor(r() * 300); h.direct = .3 + r() * .3;
  for (let i = 0; i < DAYS; i++) { const s = season(c, i); h.occ.push(Math.min(.98, Math.max(.12, .5 * s * (.8 + q * .22) + r() * .08 - .04))); h.adr.push(h.adr0 * (.86 + s * .15)) }
  h.ad = {}; h.camp = [];
  CH.forEach(([k, , w, cpc]) => {
    const a = { imp: [], clk: [], cost: [], lead: [], book: [], rev: [] }, eff = (.75 + r() * .6) * q, vol = rooms * 3 * w * (.8 + r() * .5);
    for (let i = 0; i < DAYS; i++) {
      const f = i === T ? F0 : 1, clk = vol * season(c, i) * (.8 + r() * .4) * f, lead = clk * .062 * (.85 + r() * .3), book = lead * .2 * eff;
      a.clk.push(clk); a.imp.push(clk * (22 + r() * 14)); a.cost.push(clk * cpc * (.9 + r() * .2)); a.lead.push(lead); a.book.push(book); a.rev.push(book * 2.1 * h.adr[i])
    }
    h.ad[k] = a;
    h.camp.push({ id: id + k, ch: k, name: { google: "Tìm kiếm " + c.name, meta: "Cuối tuần ở " + c.name, tiktok: "Video trải nghiệm", ota: "Ưu tiên hiển thị OTA" }[k], cap: Math.round(vol * cpc * 1.3 / 10000) * 10000, on: true })
  });
  HOTEL.push(h)
}));
const H = Object.fromEntries(HOTEL.map(h => [h.id, h])), C = Object.fromEntries(CITY.map(c => [c.id, c])), O = Object.fromEntries(ORG.map(o => [o.id, o]));
// Who is searching: shares per city, drifting slowly over time
const MIX = {
  origin: ["TP. Hồ Chí Minh", "Hà Nội", "Đông Nam Bộ", "Các tỉnh miền Trung", "Hàn Quốc", "Trung Quốc", "Âu, Úc, Mỹ", "Đông Nam Á"],
  age: ["18–24", "25–34", "35–44", "45–54", "Từ 55"],
  party: ["Cặp đôi", "Gia đình có trẻ", "Nhóm bạn", "Công tác", "Đi một mình"],
  need: ["Gần biển hoặc trung tâm", "Hồ bơi", "Phòng gia đình", "Bữa sáng", "Đưa đón sân bay", "Phòng có cảnh đẹp", "Hủy miễn phí", "Cho mang thú cưng"],
  lead: ["0–2 ngày", "3–7 ngày", "8–14 ngày", "15–30 ngày", "Trên 30 ngày"]
};
const BASE = { origin: [26, 20, 11, 9, 12, 7, 9, 6], age: [17, 36, 26, 13, 8], party: [31, 33, 18, 9, 9], need: [24, 17, 15, 12, 10, 11, 8, 3], lead: [18, 29, 24, 19, 10] };
CITY.forEach(c => { c.mix = {}; for (const k in MIX) { const r = rng(k + c.id); c.mix[k] = BASE[k].map(v => v * (.55 + r() * .95)) }
  if (["da-lat", "vung-tau", "phu-quoc"].includes(c.id)) c.mix.origin[0] *= 1.9; if (["sa-pa", "ha-long", "ninh-binh"].includes(c.id)) c.mix.origin[1] *= 2.4; if (["da-nang", "nha-trang", "phu-quoc"].includes(c.id)) c.mix.origin[4] *= 1.8;
  if (["ha-noi", "sai-gon"].includes(c.id)) c.mix.party[3] *= 3.4; if (["da-lat", "sa-pa", "ha-noi", "ninh-binh"].includes(c.id)) { c.mix.need[1] *= .35; c.mix.need[5] *= 1.9 } });
const share = (c, k, i) => { const a = c.mix[k].map((v, j) => v * (1 + .22 * Math.sin(i / 21 + j * 1.7 + c.w))), s = a.reduce((x, y) => x + y, 0); return a.map(v => v / s) };

const USERS = [
  { id: "admin", name: "Quản trị CHUDUDI", role: "Toàn thị trường", root: "viet-nam", hotels: HOTEL.map(h => h.id) },
  { id: "am-thu", name: "Minh Thư", role: "Account manager, miền Trung", root: "cua-toi", hotels: HOTEL.filter(h => ["da-nang", "hoi-an", "hue"].includes(h.city)).map(h => h.id) },
  { id: "am-bao", name: "Quốc Bảo", role: "Account manager, 5 khách sạn", root: "cua-toi", hotels: ["ks-thong-reo", "ks-suong-som", "ks-ho-may", "ks-song-xanh", "ks-hon-ngoc"] },
  { id: "le-tan", name: "Lễ tân Thông Reo Hill", role: "Một khách sạn", root: "ks-thong-reo", hotels: ["ks-thong-reo"] }
];
const AGENT = { ads: "Agent quảng cáo", book: "Agent đặt phòng", ota: "Agent tin nhắn OTA", mkt: "Agent thị trường", price: "Agent giá phòng", ops: "Agent Client Delivery" };

// ---------- conversations: only ever shown inside one hotel ----------
const NAMES = ["Ngọc Anh", "Thanh Tùng", "Kim Min-ji", "Hoàng Long", "Emma W.", "Bảo Trân", "Đức Huy", "Lena K.", "Phương Linh", "Tan Wei", "Gia Hân", "Quang Khải"];
const TCH = ["Facebook", "Zalo", "Booking.com", "Agoda", "Website"];
const TALK = [
  [["Cho mình hỏi cuối tuần này còn phòng đôi không?", "Dạ còn 3 phòng đôi ạ. Mình ở 2 đêm từ thứ Sáu đến Chủ nhật phải không ạ?"], ["Đúng rồi, giá bao nhiêu vậy bạn?", "Dạ 2 đêm là {p}, đã gồm bữa sáng. Em giữ phòng giúp mình trong 30 phút nhé?"], ["Ok giữ giúp mình nha", "Em đã giữ phòng. Mình chuyển cọc theo mã trong tin nhắn là xác nhận xong ạ."]],
  [["Khách sạn có hồ bơi cho trẻ em không ạ?", "Dạ có khu nước nông cho bé, mở từ 6 giờ đến 20 giờ ạ."], ["Nhà mình 2 người lớn 2 bé thì ở phòng nào?", "Dạ phòng gia đình có 2 giường lớn là vừa ạ, giá {p} cho 2 đêm. Em gửi ảnh phòng nhé?"]],
  [["Hi, is airport pickup available?", "Yes, we can arrange a pickup. May I have your flight number and arrival time?"], ["VN 1392, landing 14:20", "Thank you. A driver will wait at the exit with your name. Your booking is updated."]],
  [["Mình đặt rồi nhưng muốn đến sớm lúc 10 giờ được không?", "Dạ em kiểm tra tình trạng phòng ngày đó. Nếu phòng trống sớm, mình được nhận miễn phí ạ."], ["Cảm ơn bạn nha", "Dạ, em sẽ nhắn mình trước 9 giờ sáng hôm đến ạ."]]
];
const ASK = [["Mình muốn hủy và lấy lại tiền cọc, giải quyết giúp mình với.", "Khách yêu cầu hoàn tiền"], ["Phòng hôm qua ồn quá, mình rất không hài lòng.", "Khách khiếu nại"], ["Mình đi đoàn 24 người, cho mình giá tốt hơn được không?", "Hỏi giá ngoài chính sách"], ["Cho mình gặp nhân viên được không?", "Khách muốn gặp nhân viên"]];
const inboxes = {}, moneyS = v => Math.round(v / 10000) * 10 + ".000 ₫";
let tid = 0;
function thread(h, r, mode) {
  const i = Math.floor(r() * TALK.length), t = { id: "t" + ++tid, name: NAMES[Math.floor(r() * NAMES.length)], ch: TCH[Math.floor(r() * TCH.length)], state: mode, talk: i, step: 0, booked: false, unread: 1, why: "", msgs: [], at: Date.now() - Math.floor(r() * 5400e3) };
  const pr = (Math.round(h.adr0 * 2 / 10000) * 10).toLocaleString("vi-VN") + ".000 ₫", n = mode === "new" ? 0 : 1 + Math.floor(r() * TALK[i].length); t.price = pr;
  for (let k = 0; k < n; k++) { t.msgs.push(["guest", TALK[i][k][0], t.at - (n - k) * 90e3]); t.msgs.push(["ai", TALK[i][k][1].replace("{p}", pr), t.at - (n - k) * 90e3 + 6e3]) } t.step = n;
  if (mode === "need") { const a = ASK[Math.floor(r() * ASK.length)]; t.msgs.push(["guest", a[0], t.at]); t.why = a[1] }
  if (mode === "ai" && i !== 1 && n >= TALK[i].length) t.booked = true;
  return t
}
function inbox(id) { if (!inboxes[id]) { const h = H[id], r = rng("in" + id); inboxes[id] = Array.from({ length: 7 }, (_, k) => thread(h, r, k < (hash(id) % 5 === 1 ? 2 : hash(id) % 5 === 2 ? 1 : 0) ? "need" : "ai")).sort((a, b) => b.at - a.at) } return inboxes[id] }
HOTEL.forEach(h => inbox(h.id));

// ---------- actions waiting for a person ----------
let aid = 0; const acts = [], feed = [];
const KIND = {
  budget: h => { const c = h.camp[hash(h.id + aid) % 2]; return { agent: "ads", title: `Tăng ngân sách ${CH.find(x => x[0] === c.ch)[1]} thêm 15%`, why: `Chiến dịch "${c.name}" hết ngân sách trước 17 giờ trong 3 ngày liền, chi phí mỗi đặt phòng vẫn dưới ngưỡng.`, gain: `Thêm khoảng ${(c.cap * .15 / 1000).toFixed(0)}.000 ₫ mỗi ngày`, ok: "Duyệt tăng", run: () => { const o = c.cap; c.cap = Math.round(c.cap * 1.15 / 10000) * 10000; return () => c.cap = o } } },
  pause: h => { const c = h.camp[2]; return { agent: "ads", title: "Tạm dừng chiến dịch TikTok", why: `"${c.name}" có chi phí mỗi đặt phòng cao gấp đôi các kênh khác trong 7 ngày.`, gain: `Tiết kiệm khoảng ${(c.cap / 1000).toFixed(0)}.000 ₫ mỗi ngày`, ok: "Duyệt dừng", run: () => { c.on = false; return () => c.on = true } } },
  price: h => ({ agent: "price", title: "Tăng giá cuối tuần tới 8%", why: `Nhu cầu tìm phòng ở ${C[h.city].name} đang cao hơn tuần trước, phòng cuối tuần còn ít.`, gain: "Áp dụng cho 2 đêm, đổi lại được", ok: "Duyệt giá", run: () => { const L = fwd(h).filter(f => [5, 6].includes(dayDate(f.i).getDay()) && !f.done).slice(0, 2), o = L.map(f => f.p); L.forEach(f => { f.p = clampP(h, f.p * 1.08); f.done = true }); return () => L.forEach((f, k) => { f.p = o[k]; f.done = false }) } }),
  review: h => ({ agent: "ota", title: "Duyệt 2 câu trả lời đánh giá", why: "Hai đánh giá mới dưới 7 điểm trên kênh OTA, agent đã soạn câu trả lời.", gain: "Đang trong hạn trả lời 24 giờ", ok: "Duyệt đăng" }),
  contract: h => ({ agent: "ops", title: "Hợp đồng sắp hết hạn", why: `Còn ${h.contract} ngày. Cần gặp chủ khách sạn và chuẩn bị kết quả 6 tháng.`, gain: "Nhắc trước 45 ngày", ok: "Nhận việc" })
};
function addAct(h, kind, fresh) { if (acts.some(a => a.hotel === h.id && a.kind === kind)) return; acts.push({ id: "a" + ++aid, hotel: h.id, kind, at: Date.now() - (fresh ? 0 : (hash(h.id + kind) % 170) * 60e3), prio: { contract: 2, price: 2, review: 1, budget: 1, pause: 1 }[kind], ...KIND[kind](h) }) }
HOTEL.forEach((h, i) => { if (h.contract < 45) addAct(h, "contract"); if (i % 4 === 1) addAct(h, "budget"); if (i % 7 === 3) addAct(h, "pause"); if (i % 6 === 2) addAct(h, "price"); if (i % 9 === 4) addAct(h, "review") });
["ks-thong-reo", "ks-bien-goi"].forEach(i => addAct(H[i], "budget"));
const need = ids => ids.flatMap(i => inbox(i).filter(t => t.state === "need").map(t => ({ id: "n" + t.id, hotel: i, kind: "help", at: t.at, prio: 0, agent: t.ch.includes(".") || t.ch === "Agoda" ? "ota" : "book", title: "Khách cần người hỗ trợ", why: t.why + ", qua " + t.ch + ". Agent đã dừng trả lời.", gain: "", ok: "Nhận hội thoại", thread: t.id })));
const actionsFor = ids => { const s = new Set(ids); return [...need(ids), ...acts.filter(a => s.has(a.hotel))].sort((a, b) => a.prio - b.prio || a.at - b.at) };

// ---------- room prices for the next 14 nights: own price and bookings from InnSync, demand and competitors from market data ----------
const r10 = v => Math.round(v / 10000) * 10000, floorP = h => r10(h.adr0 * .75), ceilP = h => r10(h.adr0 * 1.35), clampP = (h, v) => Math.max(floorP(h), Math.min(ceilP(h), r10(v)));
const compP = (c, i) => c.price * 1000 * (.84 + season(c, i) * .17);
function fwd(h) {
  if (h.fwd) return h.fwd; const c = C[h.city], r = rng("f" + h.id), avg = Array.from({ length: 28 }, (_, k) => season(c, T + 1 + k)).reduce((a, v) => a + v, 0) / 28;
  return h.fwd = Array.from({ length: 14 }, (_, k) => { const i = T + 1 + k, s = season(c, i), dem = s / avg, pace = .72 + r() * .62; return { i, k, dem, pace, occ: Math.min(.97, Math.max(.06, .56 * s * pace * (1 - k * .042))), comp: r10(compP(c, i) * (.95 + r() * .1)), p: r10(h.adr0 * (.9 + r() * .1)), done: false } })
}
// proposal rule: at most 10% per night, inside floor and ceiling; on a slow night further away, advertise first and cut the price later
function propose(h, f) {
  const w = (f.dem - 1) * .45 + (f.pace - 1) * .28, up = Math.min(.1, w), dn = Math.max(-.1, w);
  if (f.done) return { p: f.p, ad: "Giữ", why: "Đã đổi hôm nay" };
  if (w > .025) return { p: Math.min(clampP(h, f.p * (1 + up)), r10(f.p * 1.1 - 4999)), ad: f.occ > .55 ? "Giảm" : "Giữ", why: f.dem > 1.05 ? "Nhu cầu cao" : "Phòng bán nhanh hơn thường lệ" };
  if (w < -.025) return f.k > 6 ? { p: f.p, ad: "Tăng", why: "Còn trống, tăng quảng cáo trước" } : { p: Math.max(clampP(h, f.p * (1 + dn)), r10(f.p * .9 + 4999)), ad: "Tăng", why: "Còn trống, sát ngày" };
  return { p: f.p, ad: "Giữ", why: "Ổn định" }
}

// ---------- commands: the Client Delivery agent asks a module to do one thing; anything that changes a live system waits for a person ----------
const MOD = { ads: ["Quảng cáo", "Client Delivery"], book: ["Tư vấn đặt phòng", "Client Delivery"], ota: ["Tin nhắn OTA", "Client Delivery"], price: ["Giá phòng", "Client Delivery, chức năng Revenue"], mkt: ["Dữ liệu thị trường", "R&D, chức năng Research"] };
// module, label, result when it only reads, or the kind of proposal it opens
const CMD = [["ads", "Đọc chi phí hôm nay", "Trong hạn mức"], ["ads", "Tăng ngân sách 15%", "", "budget"], ["ads", "Tạm dừng chiến dịch TikTok", "", "pause"], ["price", "So giá với nhóm cạnh tranh", "Đã so 14 đêm tới"], ["price", "Tăng giá cuối tuần tới 8%", "", "price"], ["ota", "Đồng bộ tin nhắn từ InnSync", "Không thiếu tin nào"], ["ota", "Soạn trả lời đánh giá", "", "review"], ["book", "Kiểm tra phòng trống trên InnSync", "Đã cập nhật"], ["mkt", "Cập nhật giá thị trường 14 đêm tới", "12 khách sạn cùng phân khúc"]];
let cid = 0, onCmd = () => { }; const cmds = [];
function send(hotel, mod, title, by, run, res = "Đã thực hiện", late = 0) {
  const c = { id: "c" + ++cid, hotel, mod, title, by, at: Date.now() - late, st: late ? "done" : "sent", res }; cmds.unshift(c); if (cmds.length > 300) cmds.pop(); if (late) return c;
  setTimeout(() => { if (c.st === "sent") { c.st = "run"; onCmd(c) } }, 900); setTimeout(() => { if (c.st !== "run") return; c.un = run?.(); c.st = "done"; onCmd(c) }, 2800); return c }
const undoCmd = c => { c.un?.(); c.un = null; c.st = "undo" };
HOTEL.forEach((h, n) => { const r = rng("c" + h.id); for (let k = 0; k < 4; k++) { const x = pick2(CMD.filter(c => !c[3]), r); send(h.id, x[0], x[1], "Tự chạy, chỉ đọc", null, x[2], (3 + r() * 300) * 6e4) } if (n % 7 === 2) { const c = send(h.id, "mkt", CMD[8][1], "Tự chạy, chỉ đọc", null, "Nguồn giá không trả lời", (10 + r() * 90) * 6e4); c.st = "fail" } });
function pick2(a, r) { return a[Math.floor(r() * a.length)] }
cmds.sort((a, b) => b.at - a.at);

// ---------- live engine ----------
const say = (hotel, agent, text) => { feed.unshift({ id: Math.random(), hotel, agent, text, at: Date.now() }); if (feed.length > 260) feed.pop() };
const pick = a => a[Math.floor(Math.random() * a.length)];
const LINE = {
  ads: h => pick([`Đọc chi phí ${pick(CH)[1]}, trong hạn mức`, "Dời ngân sách về khung giờ 19–22 giờ", "Loại 3 từ khóa không ra đặt phòng", "So chi phí mỗi đặt phòng với tuần trước"]),
  book: () => pick(["Gửi báo giá 2 đêm cho một khách", "Kiểm tra phòng trống trên InnSync", "Nhắc một khách đang giữ phòng"]),
  ota: () => pick(["Trả lời một khách Booking.com", "Trả lời câu hỏi nhận phòng sớm trên Agoda", "Đồng bộ tin nhắn sang InnSync"]),
  mkt: h => pick([`Ghi giá 12 khách sạn cùng phân khúc ở ${C[h.city].name}`, `Cập nhật lượt tìm phòng ở ${C[h.city].name}`]),
  price: () => pick(["So giá cuối tuần với nhóm cạnh tranh", "Giữ nguyên giá, nhu cầu ổn định"]),
  ops: () => pick(["Giao lệnh đọc chi phí cho module Quảng cáo", "Nhận kết quả từ module Giá phòng", "Kiểm tra lệnh trễ hạn"])
};
const pulse = { clk: 0, cost: 0, book: 0, msg: 0 }; let changed = new Set();
function tick(ids) {
  changed = new Set(); const scope = () => H[Math.random() < .75 ? pick(ids) : pick(HOTEL).id]; pulse.clk = pulse.msg = pulse.book = pulse.cost = 0; const s = new Set(ids);
  for (let k = 0; k < 3 + Math.random() * 4; k++) { const h = scope(), c = pick(h.camp); if (!c.on) continue; const a = h.ad[c.ch], n = 1 + Math.floor(Math.random() * 3), cost = n * CH.find(x => x[0] === c.ch)[3] * (.9 + Math.random() * .2); if (a.cost[T] + cost > c.cap) continue;
    a.clk[T] += n; a.imp[T] += n * 26; a.cost[T] += cost; C[h.city].search[T] += n * 2; if (s.has(h.id)) { pulse.clk += n; pulse.cost += cost } }
  if (Math.random() < .45) { const h = scope(), k = pick(Object.keys(AGENT)); say(h.id, k, LINE[k](h)) }
  if (Math.random() < .14) { const x = pick(CMD.filter(c => !c[3])); send(scope().id, x[0], x[1], "Tự chạy, chỉ đọc", null, x[2]) }
  // a guest writes, the agent types, then answers
  const h = scope(), box = inbox(h.id);
  for (const x of box) if (x.typing && Date.now() > x.typing) { x.typing = 0; if (x.state !== "ai") continue; x.msgs.push(["ai", TALK[x.talk][x.step][1].replace("{p}", x.price), Date.now()]); x.step++; x.at = Date.now(); changed.add(h.id);
    say(h.id, x.ch === "Agoda" || x.ch.includes(".") ? "ota" : "book", "Trả lời " + x.name + " qua " + x.ch); if (x.step >= TALK[x.talk].length && x.talk !== 1) { x.booked = true; const a = h.ad.meta; a.book[T]++; a.rev[T] += 2.1 * h.adr[T]; if (s.has(h.id)) pulse.book++; say(h.id, "book", "Đặt phòng mới từ " + x.ch) } }
  if (Math.random() < .5) { const r = Math.random(); let x = box.find(t => t.state === "ai" && !t.typing && t.step < TALK[t.talk].length);
    if (!x && r < .6 && box.length < 14) { x = thread(h, Math.random, "new"); x.state = "ai"; box.unshift(x); h.ad.meta.lead[T]++ }
    if (x) { x.msgs.push(["guest", TALK[x.talk][x.step][0], Date.now()]); x.at = Date.now(); x.unread++; x.typing = Date.now() + 2600; changed.add(h.id); if (s.has(h.id)) pulse.msg++ }
    else if (r > .93) { const y = box.find(t => t.state === "ai" && !t.typing); if (y) { const a = pick(ASK); y.msgs.push(["guest", a[0], Date.now()]); y.state = "need"; y.why = a[1]; y.at = Date.now(); y.unread++; changed.add(h.id); say(h.id, "book", "Chuyển một khách cho nhân viên") } } }
  // hotel staff elsewhere pick up waiting guests, so the queue does not only grow
  if (Math.random() < .12) { const o = pick(HOTEL), y = inbox(o.id).find(t => t.state === "need" && Date.now() - t.at > 60e3); if (y && !ids.every(i => i === o.id) && need(ids).length > 6) { y.state = "human"; y.unread = 0; y.msgs.push(["staff", "Chào bạn, mình là nhân viên khách sạn. Mình xử lý giúp bạn ngay.", Date.now()]); changed.add(o.id); say(o.id, "book", "Nhân viên đã nhận một khách") } }
  if (acts.length < 34 && Math.random() < .02) addAct(scope(), pick(["budget", "price", "review"]), true);
}
for (let k = 0; k < 90; k++) { const h = pick(HOTEL), a = pick(Object.keys(AGENT)); feed.push({ id: k, hotel: h.id, agent: a, text: LINE[a](h), at: Date.now() - k * 21e3 }) }
