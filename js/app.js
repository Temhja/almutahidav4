"use strict";
{
const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString("en-US");
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const ALL = new Map();
CATALOG.forEach(c => c.products.forEach(p => ALL.set(p.id, { ...p, cat: c.category })));
const price = (p, s, n = 1) => p.price ? p.price * SIZES[s].kg * SIZES[s].mult * n : 0;
const kiloText = p => p.price ? `${fmt(p.price)} د.ع للكيلو` : "السعر يتأكد بالواتساب";
const photo = p => p.img ? `<span class="ph"><img src="${p.img}" alt="" loading="lazy" decoding="async"></span>` : `<span class="ph no"><img src="assets/brand/mark.svg" alt=""></span>`;
const PLUS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;

/* ---------- Meta Pixel ---------- */
if (META_PIXEL_ID) {
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq("init", META_PIXEL_ID); fbq("track", "PageView");
}
const track = (ev, data, custom) => { if (window.fbq) fbq(custom ? "trackCustom" : "track", ev, { currency: "IQD", ...data }); };
const viewed = p => track("ViewContent", { content_name: p.name, content_category: p.cat, content_ids: [p.id], content_type: "product", value: p.price || 0 });

/* ---------- الطلبية: تنحفظ بجهاز الزبون ---------- */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const clean = l => (Array.isArray(l) ? l : []).filter(b => b && ALL.has(b.id) && SIZES[b.s] && b.n > 0 && b.n < 1000);
let bag = clean(load("mt-bag", []));
let last = clean(load("mt-last", []));
const who = { name: "", area: "", ...load("mt-who", {}) };
let orderNo = load("mt-no", null);
const count = (id, s) => bag.find(b => b.id === id && b.s === s)?.n || 0;
const inBag = id => bag.some(b => b.id === id);
const totals = () => ({
  sum: bag.reduce((t, b) => t + price(ALL.get(b.id), b.s, b.n), 0),
  kg: bag.reduce((t, b) => t + SIZES[b.s].kg * b.n, 0),
  items: new Set(bag.map(b => b.id)).size,
  ask: new Set(bag.filter(b => !ALL.get(b.id).price).map(b => b.id)).size,
});
function change(id, s, d) {
  const l = bag.find(b => b.id === id && b.s === s), p = ALL.get(id);
  if (l) l.n = Math.min(999, l.n + d); else if (d > 0) bag.push({ id, s, n: d });
  bag = bag.filter(b => b.n > 0);
  if (d > 0) track("AddToCart", { content_name: p.name, content_ids: [id], content_type: "product", value: price(p, s, d), contents: [{ id, quantity: d }] });
}
function refresh() {
  save("mt-bag", bag);
  const t = totals(), n = $("bagN");
  if (n.textContent !== String(t.items)) { n.textContent = t.items; n.classList.remove("bump"); void n.offsetWidth; n.classList.add("bump"); }
  $("bar").hidden = !bag.length; document.body.classList.toggle("has", bag.length > 0);
  $("bar").innerHTML = `<span>شوف طلبيتك</span><span>${t.sum ? `${fmt(t.sum)} د.ع` : `${t.kg} كغم`}</span>`;
  document.querySelectorAll(".sizes").forEach(el => { el.innerHTML = sizesIn(el.dataset.id); });
  document.querySelectorAll(".row").forEach(r => rowKg(r));
  marks(); allText();
}

/* ---------- الأوزان: كبسة = كيس، الناقص يشيل ---------- */
const sizesIn = id => { const p = ALL.get(id); return SIZES.map((z, s) => { const n = count(id, s);
  return `<div class="sz${n ? " on" : ""}"><button type="button" class="add" data-s="${s}" data-d="1" aria-label="ضيف ${z.kg} كغم ${esc(p.name)}"><b>${z.kg} كغم</b>${n ? `العدد ${n}` : p.price ? fmt(price(p, s)) : "ضيف"}</button>${n ? `<button type="button" class="less" data-s="${s}" data-d="-1" aria-label="نقّص ${z.kg} كغم">−</button>` : ""}</div>`; }).join(""); };
const sizes = id => `<div class="sizes" data-id="${id}" role="group" aria-label="الوزن">${sizesIn(id)}</div>`;
document.addEventListener("click", e => {
  const b = e.target.closest(".sizes [data-d]"); if (!b) return;
  const id = b.closest(".sizes").dataset.id, s = +b.dataset.s, d = +b.dataset.d, box = b.closest(".sizes");
  change(id, s, d); refresh();
  box.children[s].querySelector(d < 0 && count(id, s) ? ".less" : ".add").focus({ preventScroll: true });
});

/* ---------- الأكلة ---------- */
let di = 0, pi = 0;
const pack = id => `assets/pack/${id}.webp`;
const dish = () => DISHES[di], part = () => dish().parts[pi];
const stage = $("stage"), plate = $("plate");
$("tabs").innerHTML = DISHES.map((d, i) => `<button type="button" data-i="${i}"><img src="${pack(d.parts[0].p)}" alt="" width="52" height="58">${d.tab}</button>`).join("");
const src = d => `assets/dish/${d.id}.webp`;

function showDish(i, dir = 1, user = true) {
  di = (i + DISHES.length) % DISHES.length; pi = 0;
  const d = dish();
  $("dName").textContent = "بهارات " + d.name;
  $("dImg").src = src(d); $("dImg").alt = d.name;
  $("dots").innerHTML = d.parts.map((p, k) => `<button type="button" data-k="${k}" tabindex="-1" aria-hidden="true" style="left:${p.x}%;top:${p.y}%"></button>`).join("");
  $("labels").innerHTML = d.parts.map((p, k) => `<button type="button" data-k="${k}"><img src="${pack(p.p)}" alt=""><span>${p.role}</span></button>`).join("");
  plate.style.setProperty("--dx", `${-60 * dir}px`);
  plate.classList.remove("in"); void plate.offsetWidth; if (user) plate.classList.add("in");
  const tabs = $("tabs");
  [...tabs.children].forEach((b, k) => b.setAttribute("aria-current", k === di));
  const t = tabs.children[di].getBoundingClientRect(), n = tabs.getBoundingClientRect();
  tabs.scrollBy({ left: t.left + t.width / 2 - n.left - n.width / 2, behavior: user ? "smooth" : "auto" });
  if (user) { history.replaceState(null, "", "#" + d.id); track("ViewContent", { content_name: d.name, content_type: "product_group", content_ids: d.parts.map(p => p.p) }); }
  place(); showPart(0, false); allText();
  [1, -1].forEach(k => { new Image().src = src(DISHES[(di + k + DISHES.length) % DISHES.length]); });
}
function showPart(k, user = true) {
  pi = k; const p = ALL.get(part().p);
  $("mix").innerHTML = `<div><h2>${part().role}</h2><p>${part().note}</p><p class="pr">${esc(p.name)}: ${kiloText(p)}</p></div>${sizes(p.id)}`;
  marks(); if (user) viewed(p);
}
function marks() {
  for (const box of ["dots", "labels", "wires"]) [...$(box).children].forEach((el, k) => {
    el.classList.toggle("on", k === pi);
    if (box === "labels") { el.classList.toggle("got", inBag(dish().parts[k].p)); el.setAttribute("aria-pressed", k === pi); }
  });
}
/* الأكلة فوگ بالخلف، وعبواتها گدامها، وخط من كل جزء لعبوته */
function place() {
  const d = dish(), W = stage.clientWidth, H = stage.clientHeight, rowH = $("labels").offsetHeight;
  const top = H * .03, room = H - rowH - top, k = Math.min(W * .5 / d.w, room * 1.08 / d.h);
  const w = d.w * k, h = d.h * k, x0 = (W - w) / 2;
  plate.style.width = w + "px"; plate.style.height = h + "px"; plate.style.top = top + h / 2 + "px";
  $("wires").innerHTML = d.parts.map((p, i) => {
    const l = $("labels").children[i], img = l.firstElementChild;
    return `<path d="M${(l.offsetLeft + l.offsetWidth / 2).toFixed(1)} ${(H - rowH + img.offsetTop + 8).toFixed(1)}L${(x0 + w * p.x / 100).toFixed(1)} ${(top + h * p.y / 100).toFixed(1)}"/>`;
  }).join("");
  marks();
}
$("labels").addEventListener("load", place, true);
new ResizeObserver(place).observe(stage);
document.fonts?.ready.then(place);
$("tabs").onclick = e => { const b = e.target.closest("button"); if (b) showDish(+b.dataset.i, +b.dataset.i >= di ? 1 : -1); };
$("prev").onclick = () => showDish(di - 1, -1);
$("next").onclick = () => showDish(di + 1, 1);
let sx = null, sy = 0, swiped = false;
stage.addEventListener("pointerdown", e => { sx = e.clientX; sy = e.clientY; swiped = false; });
stage.addEventListener("pointerup", e => {
  if (sx === null) return;
  const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) { swiped = true; showDish(di + (dx > 0 ? 1 : -1), dx > 0 ? 1 : -1); }
});
stage.addEventListener("pointercancel", () => { sx = null; });
stage.addEventListener("click", e => { if (swiped) { swiped = false; return; } const b = e.target.closest("[data-k]"); if (b) showPart(+b.dataset.k); });

/* كل خلطات الأكلة بكبسة */
const missing = () => dish().parts.filter(p => !inBag(p.p));
function allText() {
  const m = missing(), sum = m.reduce((t, p) => t + price(ALL.get(p.p), 0), 0), ask = m.some(p => !ALL.get(p.p).price);
  $("allBtn").disabled = !m.length;
  $("allBtn").textContent = !m.length ? "كل خلطات هالأكلة صارت بطلبيتك"
    : `ضيف ${m.length === dish().parts.length ? "الكل" : m.length === 1 ? "الباقية" : "الباقي"}، كيلو من كل وحدة${sum && !ask ? `: ${fmt(sum)}` : ""}`;
}
$("allBtn").onclick = () => { missing().forEach(p => change(p.p, 0, 1)); refresh(); };

/* ---------- كل الأصناف ---------- */
const norm = s => s.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/گ/g, "ك").replace(/چ/g, "ج").replace(/[\u064B-\u0652]/g, "").replace(/\s+/g, " ").trim();
const ALSO = { "بتيته": "بطاطا", "فنكر": "بطاطا بتيته فرايز", "بركر": "برغر همبركر", "تمن": "رز", "سماك": "سمّاق سماق", "دارسين": "قرفه", "كرسبي": "بروستد", "نومي بصره": "ليمون اسود لومي", "بابريكا": "فلفل احمر" };
const text = p => { const n = norm(p.name); return n + " " + norm(p.cat) + " " + Object.keys(ALSO).filter(k => n.includes(k)).map(k => norm(ALSO[k])).join(" "); };
const LABEL = { "الفنكر": "الفنكر (بطاطا)" };
$("chips").innerHTML = CATALOG.map((c, i) => `<button type="button" data-c="${i}">${LABEL[c.category] || c.category}</button>`).join("");
const row = p => `<div class="row" data-id="${p.id}"><button type="button" aria-expanded="false">${photo(p)}<span class="nm">${esc(p.name)}<span class="kg"></span></span><span class="pr${p.price ? "" : " ask"}">${p.price ? fmt(p.price) : "بالواتساب"}</span><span class="plus">${PLUS}</span></button></div>`;
function rowKg(r) {
  const kg = SIZES.reduce((t, z, s) => t + z.kg * count(r.dataset.id, s), 0), el = r.querySelector(".kg"), v = kg ? `${kg} كغم بطلبيتك` : "";
  if (el.textContent !== v) el.textContent = v;
}
let spy;
function list() {
  const q = norm($("q").value);
  $("list").innerHTML = CATALOG.map((c, i) => { const ps = c.products.filter(p => !q || q.split(" ").every(w => text(ALL.get(p.id)).includes(w)));
    return ps.length ? `<section class="cat" id="cat-${i}"><h3>${LABEL[c.category] || c.category}</h3><div class="rows">${ps.map(row).join("")}</div></section>` : ""; }).join("")
    || `<p class="none">ماكو صنف بهالاسم. جرّب اسم ثاني، أو <a target="_blank" rel="noopener" href="https://wa.me/${WHATSAPP}">اسألنا بالواتساب</a>.</p>`;
  document.querySelectorAll(".row").forEach(rowKg);
  spy?.disconnect();
  spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) chip(+e.target.id.slice(4)); }), { rootMargin: "-140px 0px -70% 0px" });
  document.querySelectorAll(".cat").forEach(c => spy.observe(c));
}
function chip(i) {
  const box = $("chips"), b = box.children[i], r = b.getBoundingClientRect(), n = box.getBoundingClientRect();
  [...box.children].forEach((x, k) => x.setAttribute("aria-current", k === i));
  box.scrollBy({ left: r.left + r.width / 2 - n.left - n.width / 2 });
}
$("chips").onclick = e => { const b = e.target.closest("button"); if (!b) return; if ($("q").value) { $("q").value = ""; list(); } $("cat-" + b.dataset.c).scrollIntoView(); };
let qt; $("q").oninput = () => { list(); clearTimeout(qt); qt = setTimeout(() => { if ($("q").value.trim()) track("Search", { search_string: $("q").value.trim() }); }, 900); };
$("list").onclick = e => {
  const b = e.target.closest(".row>button"); if (!b) return;
  const r = b.parentElement, open = r.classList.toggle("open");
  b.setAttribute("aria-expanded", open);
  if (open) { r.insertAdjacentHTML("beforeend", sizes(r.dataset.id)); viewed(ALL.get(r.dataset.id)); } else r.querySelector(".sizes").remove();
};

/* ---------- ورقة الطلبية ---------- */
const order = $("order");
let sent = false;
const newNo = () => "MT-" + Date.now().toString(36).slice(-5).toUpperCase();
const lineText = b => { const p = ALL.get(b.id), v = price(p, b.s, b.n); return `- ${p.name}: ${b.n} × ${SIZES[b.s].kg} كغم${v ? ` = ${fmt(v)} د.ع` : " (السعر يتأكد)"}`; };
function waLink() {
  const t = totals();
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent([
    "هلا، أريد أطلب بهارات للمطعم.", `رقم الطلب: ${orderNo}`, "", ...bag.map(lineText), "",
    `الوزن: ${t.kg} كغم`, `المجموع: ${fmt(t.sum)} د.ع + توصيل بغداد ${fmt(DELIVERY_FEE)}`,
    ...(t.ask ? ["الأصناف بدون سعر: أكدولي سعرها رجاءً"] : []),
    `المطعم: ${who.name}`, `المنطقة: ${who.area}`].join("\n"))}`;
}
function drawOrder() {
  const t = totals();
  const again = last.length ? `<button type="button" class="wa alt" id="again">كرّر آخر طلبية (${last.reduce((t, b) => t + SIZES[b.s].kg * b.n, 0)} كغم)</button>` : "";
  $("oBody").innerHTML = !bag.length ? `<p class="mt">بعدها فارغة. اختار أكلة أو صنف واكبس على الوزن.</p>${again}` : `
    ${bag.map((b, i) => { const p = ALL.get(b.id), v = price(p, b.s, b.n); return `<div class="ln"><div><b>${esc(p.name)}</b><small>عبوة ${SIZES[b.s].kg} كغم</small></div>
      <div class="st"><button type="button" data-i="${i}" data-d="-1" aria-label="نقّص ${esc(p.name)}">−</button><span>${b.n}</span><button type="button" data-i="${i}" data-d="1" aria-label="زيد ${esc(p.name)}">+</button></div><span class="v">${v ? fmt(v) : "يتأكد"}</span></div>`; }).join("")}
    <div class="sum"><div><span>الوزن الكلي</span><span>${t.kg} كغم</span></div><div><span>توصيل بغداد</span><span>${fmt(DELIVERY_FEE)}</span></div>
      <div class="t"><span>المجموع</span><span>${fmt(t.sum + DELIVERY_FEE)} د.ع</span></div>${t.ask ? `<div><span>الأصناف اللي ما عليها سعر مو محسوبة، ونأكدها وياك بالواتساب.</span></div>` : ""}</div>
    <label class="fl">اسم المطعم أو المحل<input id="wName" autocomplete="organization" value="${esc(who.name)}"></label>
    <label class="fl">المنطقة<input id="wArea" autocomplete="address-level2" value="${esc(who.area)}"></label>
    <a class="wa" id="send" target="_blank" rel="noopener" href="${esc(waLink())}">دز الطلبية بالواتساب</a>
    ${sent ? `<button type="button" class="wa alt" id="fresh">خلصت، ابدي طلبية جديدة</button>` : ""}`;
}
function openOrder() {
  if (!orderNo) { orderNo = newNo(); save("mt-no", orderNo); }
  drawOrder(); order.showModal();
  if (bag.length) { const t = totals(); track("InitiateCheckout", { value: t.sum, num_items: t.items, content_ids: bag.map(b => b.id), content_type: "product" }); }
}
$("bagBtn").onclick = $("bar").onclick = openOrder;
$("oX").onclick = () => order.close();
order.addEventListener("click", e => {
  if (e.target === order) return order.close();
  const b = e.target.closest("[data-i]");
  if (b) { const l = bag[+b.dataset.i]; change(l.id, l.s, +b.dataset.d); refresh(); drawOrder(); order.querySelector(`[data-i="${b.dataset.i}"][data-d="${b.dataset.d}"]`)?.focus(); }
  else if (e.target.id === "again") { bag = last.map(b => ({ ...b })); refresh(); drawOrder(); }
  else if (e.target.id === "send") {
    const t = totals(), data = { value: t.sum, num_items: t.items, order_id: orderNo, content_ids: bag.map(b => b.id), content_type: "product", contents: bag.map(b => ({ id: b.id, quantity: b.n })) };
    track("Contact", data); track("WhatsAppOrder", data, true);
    last = bag.map(b => ({ ...b })); save("mt-last", last);
    sent = true; setTimeout(drawOrder, 600);
  }
  else if (e.target.id === "fresh") { bag = []; sent = false; orderNo = newNo(); save("mt-no", orderNo); refresh(); drawOrder(); }
});
order.addEventListener("input", () => { who.name = $("wName").value.trim(); who.area = $("wArea").value.trim(); save("mt-who", who); $("send").href = waLink(); });

/* ---------- البداية ---------- */
$("phone").textContent = PHONE_TEXT; $("waFoot").href = `https://wa.me/${WHATSAPP}`;
const fromHash = () => DISHES.findIndex(d => d.id === location.hash.slice(1));
addEventListener("hashchange", () => { const i = fromHash(); if (i >= 0 && i !== di) showDish(i); });
list(); showDish(Math.max(0, fromHash()), 1, false); refresh();
}
