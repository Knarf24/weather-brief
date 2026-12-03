// Draws the sky and the temperature curve from the brief that main.js shows (Sky Window look).
// Shared helpers for the look pages: what kind of sky is it, and which hour is now.
window.WB = {
  sky(b) {
    const s = (b.sky || "").toLowerCase();
    const hour = +(b.now || "T12").split("T")[1].slice(0, 2);
    const night = hour < 6 || hour >= 19;
    let kind = "clear";
    if (/thunder/.test(s)) kind = "storm";
    else if (/snow/.test(s)) kind = "snow";
    else if (/rain|drizzle|shower/.test(s) || b.umbrella) kind = "rain";
    else if (/cloud|overcast|fog/.test(s)) kind = "cloud";
    return { kind, night, hour };
  },
  nowHour(b) { const i = b.hours.findIndex((h) => !h.past); return i < 0 ? b.hours.length - 1 : Math.max(0, i - 1); },
  aqiColour(a) {
    if (a == null) return "#c9d2dc";
    if (a <= 50) return "#2ea043"; if (a <= 100) return "#d4a72c"; if (a <= 150) return "#e16f24";
    if (a <= 200) return "#b3261e"; if (a <= 300) return "#8250df"; return "#7d2a1e";
  },
};
// Draws a temperature line (and rain bars) over the hour strip, lined up with each hour.
WB.curve = function (b, { height = 120, sunMark = true, night = false } = {}) {
  const box = document.getElementById("hours"), cols = [...box.children].filter((c) => c.classList.contains("hr"));
  const W = box.scrollWidth, H = height, now = WB.nowHour(b);
  const temps = b.hours.map((h) => h.temp).filter((v) => v != null);
  if (!temps.length || !cols.length) return;
  const lo = Math.min(...temps) - 1, hi = Math.max(...temps) + 1;
  const x = (i) => cols[i].offsetLeft + cols[i].offsetWidth / 2, y = (v) => 24 + (1 - (v - lo) / (hi - lo)) * (H - 40);
  let d = "";
  b.hours.forEach((h, i) => { if (h.temp != null && cols[i]) d += (d ? " L" : "M") + x(i).toFixed(1) + " " + y(h.temp).toFixed(1); });
  const area = `${d} L${x(cols.length - 1)} ${H} L${x(0)} ${H} Z`;
  const labels = b.hours.map((h, i) => (i % 3 === 0 && h.temp != null) ? `<text x="${x(i)}" y="${y(h.temp) - 10}" text-anchor="middle">${Math.round(h.temp)}°</text>` : "").join("");
  const nx = x(now), ny = y(b.hours[now]?.temp ?? lo);
  const svg = `<svg class="curve" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <defs><linearGradient id="gcurve" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="g1"/><stop offset="1" class="g2"/></linearGradient></defs>
    <path d="${area}" fill="url(#gcurve)"/><path d="${d}" class="tline"/>${labels}
    <line x1="${nx}" x2="${nx}" y1="6" y2="${H}" class="nowline"/>
    ${sunMark ? `<circle cx="${nx}" cy="${ny}" r="8" class="${night ? "moon" : "sunpt"}"/>` : ""}</svg>`;
  box.querySelector(".curve")?.remove();
  box.insertAdjacentHTML("afterbegin", svg);
};
document.addEventListener("brief:render", (e) => {
  const b = e.detail.brief, sky = WB.sky(b), now = WB.nowHour(b);
  document.body.dataset.sky = sky.kind;
  document.body.dataset.night = sky.night ? "1" : "0";
  const t = b.hours[now]?.temp;
  document.getElementById("nowTemp").textContent = t == null ? "" : Math.round(t) + "°";
  WB.curve(b, { height: 120, night: sky.night });
  document.querySelectorAll("#hours .dot").forEach((el, i) => { el.style.background = WB.aqiColour(b.hours[i]?.aqi); });
});
let lastBrief = null, resizeTimer = null;
document.addEventListener("brief:render", (e) => { lastBrief = e.detail.brief; });
addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => lastBrief && WB.curve(lastBrief, { height: 120, night: WB.sky(lastBrief).night }), 200); });
