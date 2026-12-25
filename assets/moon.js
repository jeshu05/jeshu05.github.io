const TAU = Math.PI * 2;
const DAY = 86_400_000;
const J2000 = Date.UTC(2000, 0, 1, 12);
const SVG = "http://www.w3.org/2000/svg";
const phaseNames = [
  "new moon", "waxing crescent", "first quarter", "waxing gibbous",
  "full moon", "waning gibbous", "last quarter", "waning crescent",
]         ;

function radians(degrees        ) {
  return degrees * Math.PI / 180;
}

/** Approximate geocentric elongation at this instant, independent of the observer's time zone. */
export function getMoonPhase(date = new Date()) {
  const days = (date.getTime() - J2000) / DAY;
  const solarAnomaly = radians(357.5291 + 0.98560028 * days);
  const lunarAnomaly = radians(134.9634 + 13.06499295 * days);
  const elongation = radians(297.8502 + 12.19074912 * days);
  const latitudeArgument = radians(93.2721 + 13.22935024 * days);
  const sunLongitude = 280.4665 + 0.98564736 * days
    + 1.9146 * Math.sin(solarAnomaly) + 0.0200 * Math.sin(2 * solarAnomaly);
  const moonLongitude = 218.3164 + 13.17639648 * days
    + 6.289 * Math.sin(lunarAnomaly)
    + 1.274 * Math.sin(2 * elongation - lunarAnomaly)
    + 0.658 * Math.sin(2 * elongation)
    + 0.214 * Math.sin(2 * lunarAnomaly)
    - 0.186 * Math.sin(solarAnomaly)
    - 0.114 * Math.sin(2 * latitudeArgument);
  const angle = ((radians(moonLongitude - sunLongitude) % TAU) + TAU) % TAU;
  const nearestQuarter = Math.round(angle * 4 / TAU);
  // Reserve quarter names for the day around an actual quarter phase.
  const atQuarter = Math.abs(angle - nearestQuarter * TAU / 4) < radians(6);
  const phaseIndex = atQuarter ? (nearestQuarter * 2) % 8 : Math.floor(angle * 4 / TAU) * 2 + 1;
  return {
    angle,
    illumination: (1 - Math.cos(angle)) / 2,
    name: phaseNames[phaseIndex],
  };
}

// The terminator is a projected half-circle whose apparent width scales with cos(elongation).
// Share the limb's exact coordinates with the static artwork to keep both layers aligned.
function nightSide(angle        ) {
  const cx = 160;
  const cy = 95;
  const radius = 57.5;
  const side = angle <= Math.PI ? 1 : -1;
  const edge           = [];
  const terminator           = [];
  for (let step = 0; step <= 96; step++) {
    const latitude = step * Math.PI / 96;
    const halfWidth = radius * Math.sin(latitude) * side;
    const y = (cy - radius * Math.cos(latitude)).toFixed(3);
    edge.push(`${(cx - halfWidth).toFixed(3)} ${y}`);
    terminator.push(`${(cx + halfWidth * Math.cos(angle)).toFixed(3)} ${y}`);
  }
  return "M" + edge.concat(terminator.reverse()).join("L") + "Z";
}

export function initMoons(now = new Date()) {
  const phase = getMoonPhase(now);
  const percent = Math.round(phase.illumination * 100) + "%";
  for (const host of document.querySelectorAll             ("[data-moon]")) {
    const existing = host.querySelector('svg');
    const description = `Current moon: ${phase.name}, ${percent} illuminated`;
    if (existing) {
      existing.setAttribute("aria-label", description);
      existing.querySelector("path")?.setAttribute("d", nightSide(phase.angle));
      continue;
    }
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 320 216");
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", description);
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.style.display = "block";
    const image = document.createElementNS(SVG, "image");
    image.setAttribute("href", "/art/sky.svg");
    image.setAttribute("width", "320");
    image.setAttribute("height", "216");
    const dark = document.createElementNS(SVG, "path");
    dark.setAttribute("d", nightSide(phase.angle));
    dark.setAttribute("fill", "#101a29");
    dark.setAttribute("opacity", ".89");
    svg.append(image, dark);
    host.replaceChildren(svg);
  }
  for (const label of document.querySelectorAll             ("[data-moon-phase]")) {
    label.textContent = phase.name;
  }
  for (const label of document.querySelectorAll             ("[data-illumination]")) {
    label.textContent = percent;
  }
}
