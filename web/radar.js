// Draws the 24-hour radar dial from the brief that main.js shows (Radar Clock look).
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
// Look C: Radar Clock. A 24-hour dial: rain chance grows out from the centre, air quality colours the outer ring.
document.addEventListener("brief:render", (e) => {
  const b = e.detail.brief, now = WB.nowHour(b), C = 220, n = b.hours.length || 24;
  const pt = (r, a) => [C + r * Math.cos(a), C + r * Math.sin(a)];
  const ang = (i) => (i / 24) * 2 * Math.PI - Math.PI / 2;
  const wedge = (r0, r1, a0, a1) => {
    const [x0, y0] = pt(r0, a0), [x1, y1] = pt(r1, a0), [x2, y2] = pt(r1, a1), [x3, y3] = pt(r0, a1);
    return `M${x0} ${y0} L${x1} ${y1} A${r1} ${r1} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r0} ${r0} 0 0 0 ${x0} ${y0}Z`;
  };
  const R0 = 78, R1 = 176, gap = 0.012;
  let s = `<defs><radialGradient id="glow"><stop offset="0" stop-color="#4cc3ff" stop-opacity=".25"/><stop offset="1" stop-color="#4cc3ff" stop-opacity="0"/></radialGradient>
    <linearGradient id="sweep" gradientUnits="userSpaceOnUse" x1="${C}" y1="${C}" x2="${pt(R1, ang(now))[0]}" y2="${pt(R1, ang(now))[1]}"><stop offset="0" stop-color="#7ee08a" stop-opacity="0"/><stop offset="1" stop-color="#7ee08a" stop-opacity=".9"/></linearGradient></defs>`;
  s += `<circle cx="${C}" cy="${C}" r="${R1 + 30}" class="bezel"/>`;
  [0.25, 0.5, 0.75, 1].forEach((f) => { s += `<circle cx="${C}" cy="${C}" r="${R0 + (R1 - R0) * f}" class="ring"/>`; });
  for (let i = 0; i < 24; i++) { const [x0, y0] = pt(R0, ang(i)), [x1, y1] = pt(R1, ang(i)); s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" class="spoke"/>`; }
  b.hours.forEach((h, i) => {
    const a0 = ang(i) + gap, a1 = ang(i + 1) - gap, r = h.rain || 0;
    if (r > 0) s += `<path d="${wedge(R0, R0 + (R1 - R0) * Math.max(r, 3) / 100, a0, a1)}" class="rw${h.past ? " past" : ""}" style="opacity:${0.35 + r / 160}"/>`;
    s += `<path d="${wedge(R1 + 6, R1 + 18, a0, a1)}" fill="${WB.aqiColour(h.aqi)}" class="aq${h.past ? " past" : ""}"/>`;
  });
  for (let i = 0; i < 24; i += 3) { const [x, y] = pt(R1 + 34, ang(i + 0.5)); s += `<text x="${x}" y="${y + 4}" text-anchor="middle" class="hl">${String(i).padStart(2, "0")}</text>`; }
  const [hx, hy] = pt(R1 + 2, ang(now + 0.5));
  s += `<line x1="${C}" y1="${C}" x2="${hx}" y2="${hy}" class="hand"/><circle cx="${hx}" cy="${hy}" r="5" class="tip"/>`;
  s += `<circle cx="${C}" cy="${C}" r="${R0 - 6}" class="core"/>`;
  const t = b.hours[now]?.temp;
  s += `<text x="${C}" y="${C - 18}" text-anchor="middle" class="cicon">${b.icon}</text>`;
  s += `<text x="${C}" y="${C + 26}" text-anchor="middle" class="ctemp">${t == null ? "" : Math.round(t) + "°"}</text>`;
  s += `<text x="${C}" y="${C + 46}" text-anchor="middle" class="cnow">NOW ${b.now ? b.now.slice(11, 16) : ""}</text>`;
  document.getElementById("dial").innerHTML = s;
  document.querySelectorAll("#hours .dot").forEach((el, i) => { el.style.background = WB.aqiColour(b.hours[i]?.aqi); });
});
