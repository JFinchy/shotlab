/**
 * ShotLab — Start screen tile illustrations (inline SVG, no files, no network).
 * Each is drawn in a 240×260 box and scaled to fit, so nothing is cropped on any screen shape.
 */
(function (root) {
  'use strict';

  const ball = (x, y, r, tint = '#ffffff') => `
    <circle cx="${x}" cy="${y}" r="${r}" fill="${tint}"/>
    <circle cx="${x}" cy="${y}" r="${r}" fill="url(#st-shade)"/>
    ${r >= 10 ? [[-0.35, -0.3], [0.05, -0.48], [0.38, -0.18], [-0.08, -0.05], [-0.48, 0.14], [0.22, 0.28]]
    .map(([dx, dy]) => `<circle cx="${(x + dx * r).toFixed(1)}" cy="${(y + dy * r).toFixed(1)}" r="${(r * 0.07).toFixed(1)}" fill="#000" opacity="0.13"/>`).join('') : ''}`;

  const flag = (x, y, h, color) => `
    <ellipse cx="${x}" cy="${y}" rx="${h * 0.16}" ry="${h * 0.05}" fill="#02110a"/>
    <path d="M${x} ${y} V${y - h}" stroke="#f1f5f9" stroke-width="${Math.max(2.5, h * 0.035)}" stroke-linecap="round"/>
    <path d="M${x} ${y - h} L${x + h * 0.46} ${y - h * 0.83} L${x} ${y - h * 0.66} Z" fill="${color}"/>`;

  const DEFS = `
    <radialGradient id="st-shade" cx="0.32" cy="0.28" r="0.85">
      <stop offset="0.45" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#0f172a" stop-opacity="0.55"/>
    </radialGradient>`;

  const svg = (body) => `<svg viewBox="0 0 240 260" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><defs>${DEFS}</defs>${body}</svg>`;

  // Practice: a driving range at night, three ball flights leaving one ball on the tee.
  function practice() {
    const flights = [
      ['M120 204 C 96 110, 60 52, 34 112', 34, 112, 0.5],
      ['M120 204 C 120 78, 138 6, 160 84', 160, 84, 1],
      ['M120 204 C 150 128, 192 82, 214 140', 214, 140, 0.5],
    ];
    return svg(`
      <g stroke="#22c55e" stroke-width="1.5" fill="none" opacity="0.35">
        <ellipse cx="120" cy="122" rx="44" ry="9"/>
        <ellipse cx="120" cy="150" rx="82" ry="16"/>
        <ellipse cx="120" cy="184" rx="118" ry="23"/>
      </g>
      ${flights.map(([d, x, y, o]) => `
        <path d="${d}" fill="none" stroke="#4ade80" stroke-width="13" stroke-linecap="round" opacity="${o * 0.18}"/>
        <path d="${d}" fill="none" stroke="#86efac" stroke-width="4.5" stroke-linecap="round" opacity="${o}"/>
        <circle cx="${x}" cy="${y}" r="7" fill="#fff" opacity="${o}"/>`).join('')}
      <path d="M107 248 L112 232 L128 232 L133 248 Z" fill="#e2e8f0" opacity="0.5"/>
      ${ball(120, 213, 27)}`);
  }

  // Swing work: a strobe of the club through the swing, with numbered positions.
  function swing() {
    const hub = [122, 112];
    const R = 96;
    const at = (deg, r) => [hub[0] + r * Math.cos((deg * Math.PI) / 180), hub[1] + r * Math.sin((deg * Math.PI) / 180)];
    const shots = [[-42, 0.2, 4], [-92, 0.28, 0], [-142, 0.36, 3], [-188, 0.46, 0], [-228, 0.6, 2], [-258, 0.78, 0], [-284, 1, 1]];
    const [ix, iy] = at(-284, R);
    return svg(`
      <circle cx="${hub[0]}" cy="${hub[1]}" r="${R}" fill="none" stroke="#38bdf8" stroke-width="16" opacity="0.1"/>
      <path d="M ${at(-42, R).join(' ')} A ${R} ${R} 0 1 0 ${ix} ${iy}" fill="none" stroke="#7dd3fc" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
      ${shots.map(([deg, o, p]) => {
        const [x, y] = at(deg, R);
        const [hx, hy] = at(deg, 14);
        return `
          <path d="M${hx} ${hy} L${x} ${y}" stroke="#e0f2fe" stroke-width="${o === 1 ? 7 : 5}" stroke-linecap="round" opacity="${o}"/>
          ${p ? `<circle cx="${x}" cy="${y}" r="14" fill="#0ea5e9"/><text x="${x}" y="${y + 5.5}" text-anchor="middle" font-size="16" font-weight="900" fill="#fff">${p}</text>`
    : `<circle cx="${x}" cy="${y}" r="7" fill="#7dd3fc" opacity="${o + 0.15}"/>`}`;
      }).join('')}
      <circle cx="${hub[0]}" cy="${hub[1]}" r="10" fill="#38bdf8"/>
      <path d="M40 246 H 210" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" opacity="0.45"/>
      ${ball(ix - 2, 232, 13)}`);
  }

  // Course: an island hole, the fairway winding to the flag under a low sun.
  function course() {
    const island = 'M8 180 C 8 138, 60 124, 120 124 C 180 124, 232 138, 232 180 C 232 228, 184 254, 120 254 C 56 254, 8 228, 8 180 Z';
    const pine = (x, y, h, c) => `<path d="M${x} ${y - h} L${x + h * 0.3} ${y - h * 0.42} L${x + h * 0.18} ${y - h * 0.42} L${x + h * 0.4} ${y} L${x - h * 0.4} ${y} L${x - h * 0.18} ${y - h * 0.42} L${x - h * 0.3} ${y - h * 0.42} Z" fill="${c}"/>`;
    return svg(`
      <defs><clipPath id="st-island"><path d="${island}"/></clipPath></defs>
      <circle cx="166" cy="68" r="40" fill="#fbbf24"/>
      <circle cx="166" cy="68" r="60" fill="#fbbf24" opacity="0.14"/>
      ${pine(34, 152, 62, '#14532d')}${pine(62, 142, 46, '#166534')}${pine(178, 140, 44, '#166534')}${pine(206, 152, 70, '#14532d')}
      <path d="${island}" fill="#15803d"/>
      <g clip-path="url(#st-island)">
        <path d="M54 260 C 70 206, 174 200, 150 170 C 136 154, 96 152, 108 138 L136 138 C 138 150, 200 158, 202 184 C 204 218, 176 228, 186 260 Z" fill="#4ade80" opacity="0.8"/>
        <ellipse cx="52" cy="176" rx="30" ry="11" fill="#fde68a"/>
        <ellipse cx="214" cy="212" rx="36" ry="16" fill="#0ea5e9"/>
      </g>
      <ellipse cx="121" cy="142" rx="48" ry="13" fill="#86efac"/>
      ${flag(124, 142, 80, '#ef233c')}
      ${ball(112, 228, 18)}`);
  }

  // Family scramble: four balls in four colours, one green, the best one ringed.
  function scramble() {
    const players = [
      ['M12 252 C 20 190, 60 152, 92 166', 92, 166, '#38bdf8'],
      ['M66 258 C 66 220, 80 198, 102 194', 102, 194, '#c084fc'],
      ['M176 258 C 186 226, 176 200, 154 190', 154, 190, '#fb7185'],
      ['M230 250 C 226 166, 178 130, 140 158', 140, 158, '#fbbf24'],
    ];
    return svg(`
      <ellipse cx="120" cy="166" rx="112" ry="56" fill="#166534"/>
      <ellipse cx="120" cy="166" rx="78" ry="38" fill="#22c55e" opacity="0.65"/>
      ${players.map(([d, , , c]) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>`).join('')}
      ${flag(116, 168, 140, '#fbbf24')}
      ${players.map(([, x, y, c]) => ball(x, y, 13, c)).join('')}
      <circle cx="140" cy="158" r="22" fill="none" stroke="#fff" stroke-width="4"/>`);
  }

  // Kids Zone: a rocket leaving a volcano.
  function kids() {
    const star = (x, y, r, c) => `<path d="M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z" fill="${c}"/>`;
    return svg(`
      ${star(42, 52, 15, '#fde047')}${star(204, 36, 10, '#fff')}${star(196, 128, 17, '#f9a8d4')}${star(30, 136, 9, '#7dd3fc')}
      <path d="M8 258 L82 166 Q 120 180 158 166 L232 258 Z" fill="#7c2d12"/>
      <path d="M82 166 Q 120 150 158 166 L150 188 Q 142 200 134 186 Q 126 214 114 188 Q 104 204 92 182 Z" fill="#fb923c"/>
      <circle cx="92" cy="158" r="17" fill="#e2e8f0" opacity="0.35"/><circle cx="150" cy="154" r="21" fill="#e2e8f0" opacity="0.28"/>
      <g transform="rotate(16 120 92)">
        <path d="M105 122 Q 120 190 135 122 Z" fill="#f97316"/>
        <path d="M111 122 Q 120 166 129 122 Z" fill="#fde047"/>
        <path d="M101 88 L78 128 L103 118 Z M139 88 L162 128 L137 118 Z" fill="#ef4444"/>
        <path d="M120 14 C 146 40, 146 90, 137 122 L103 122 C 94 90, 94 40, 120 14 Z" fill="#f8fafc"/>
        <path d="M120 14 C 131 25, 137 36, 139 46 L101 46 C 103 36, 109 25, 120 14 Z" fill="#ef4444"/>
        <circle cx="120" cy="74" r="14" fill="#38bdf8" stroke="#334155" stroke-width="5"/>
      </g>`);
  }

  // Short game: a high chip dropping into the cup.
  function short() {
    const arc = 'M50 206 C 62 24, 152 14, 172 166';
    return svg(`
      <ellipse cx="150" cy="198" rx="88" ry="30" fill="#166534"/>
      <ellipse cx="166" cy="194" rx="56" ry="19" fill="#22c55e" opacity="0.6"/>
      <path d="${arc}" fill="none" stroke="#fb7185" stroke-width="14" stroke-linecap="round" opacity="0.18"/>
      <path d="${arc}" fill="none" stroke="#fecdd3" stroke-width="5" stroke-linecap="round" stroke-dasharray="3 12"/>
      ${flag(176, 196, 128, '#fb7185')}
      ${ball(172, 160, 11)}
      <path d="M8 130 L40 214" stroke="#cbd5e1" stroke-width="7" stroke-linecap="round"/>
      <path d="M33 208 L46 204 L66 232 Q 68 242 56 243 L32 240 Q 24 238 27 230 Z" fill="#94a3b8" stroke="#f1f5f9" stroke-width="3" stroke-linejoin="round"/>
      ${ball(74, 230, 15)}`);
  }

  const ART = { practice, swing, course, scramble, kids, short };
  const exported = { startArt: (id) => (ART[id] ? ART[id]() : '') };

  if (typeof module !== 'undefined' && module.exports) module.exports = exported;
  if (root) root.ShotLabStartArt = exported;
})(typeof window !== 'undefined' ? window : globalThis);
