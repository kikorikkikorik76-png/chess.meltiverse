// Свои фигуры и портреты персонажей (SVG)
const SHAPES = {
 p:'<circle cx="22.5" cy="13" r="6.5"/><path d="M17 20h11l-2 4c1 6 4 8 6 11H13c2-3 5-5 6-11z"/>',
 r:'<path d="M12 8h5v4h3V8h5v4h3V8h5v10l-4 3v10l3 4H13l3-4V21l-4-3z"/>',
 n:'<path d="M14 35c0-6 9-9 8-15l-9 5-4-4c3-7 7-10 10-12l1-5 5 5c8 3 11 12 8 26z"/><circle cx="21" cy="15" r="1.6" class="eye"/>',
 b:'<circle cx="22.5" cy="7" r="3"/><path d="M22.5 10c8 5 10 12 5 18l3 7h-16l3-7c-5-6-3-13 5-18z"/><path d="M25 15l-6 7" class="cut"/>',
 q:'<path d="M12 35l2-9-6-16 9 8 5.500-12 5.500 12 9-8-6 16 2 9z"/><circle cx="8" cy="9" r="2.500"/><circle cx="22.500" cy="5" r="2.500"/><circle cx="37" cy="9" r="2.500"/>',
 k:'<path d="M20.500 3h4v4h4v4h-4v5h-4v-5h-4V7h4z"/><path d="M13 35l1-8c-10-8-1-17 8.500-9 9.500-8 18.500 1 8.500 9l1 8z"/>'};
const mix = (a, b, k) => { const h = x => { x = x.slice(1); if (x.length === 3) x = [...x].map(c => c + c).join(''); return [0,2,4].map(i => parseInt(x.slice(i, i+2), 16)); }; const q = h(b); return 'rgb(' + h(a).map((v, i) => Math.round(v + (q[i] - v) * k)) + ')'; };
const PATHS = {planet:'<circle cx="12" cy="12" r="6"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-20 12 12)"/>', swords:'<path d="M4 4l11 11M20 4L9 15M13 19l6-6M5 13l6 6M16 16l4 4M8 16l-4 4"/>', puzzle:'<path d="M4 8h5a3 3 0 1 1 6 0h5v5a3 3 0 1 0 0 6v2H4z"/>', bag:'<path d="M5 8h14l1 13H4zM9 10V6a3 3 0 0 1 6 0v4"/>', user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-9 15-9 16 0"/>'};
const icon = n => `<svg class="ni" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${PATHS[n]}</svg>`;
// Эмблема: конь выходит из портала времени
const EMBLEM = `<defs><radialGradient id="pg"><stop offset="0" stop-color="#e9fdff"/><stop offset=".25" stop-color="#46e6dc"/><stop offset=".6" stop-color="#7c3aed"/><stop offset="1" stop-color="#1a0b3d" stop-opacity="0"/></radialGradient><linearGradient id="kg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#e5d8ff"/><stop offset="1" stop-color="#8b6be8"/></linearGradient><linearGradient id="rg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff5fd2"/><stop offset=".5" stop-color="#8b5cf6"/><stop offset="1" stop-color="#40e0d0"/></linearGradient></defs>
<circle cx="256" cy="256" r="190" fill="url(#pg)"/>
<g fill="none" stroke="url(#rg)" stroke-linecap="round"><path d="M256 76a180 180 0 1 1-156 90" stroke-width="15"/><ellipse cx="256" cy="262" rx="214" ry="70" transform="rotate(-24 256 262)" stroke-width="6" opacity=".8"/><circle cx="256" cy="256" r="152" stroke-width="4" stroke-dasharray="3 24"/></g>
<path d="M72 132l30 38 36-30" fill="none" stroke="#ff5fd2" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
<g stroke="#241052" stroke-width="9" stroke-linejoin="round" fill="url(#kg)"><path d="M190 362c-4-52 62-70 70-124l-72 40-34-34c22-52 52-78 86-102l8-46 34 40c74 20 98 106 70 226z"/><path d="M168 362h176l18 44H150z"/></g>
<circle cx="251" cy="190" r="13" fill="#241052"/><circle cx="255" cy="186" r="4" fill="#40e0d0"/>
<g fill="#fff"><path d="M398 112l7 20 20 7-20 7-7 20-7-20-20-7 20-7z"/><path d="M112 372l5 14 14 5-14 5-5 14-5-14-14-5 14-5z"/><circle cx="410" cy="352" r="6"/></g>`;
const LOGO = `<svg class="logoart" viewBox="30 30 452 452">${EMBLEM.replace(/(pg|kg|rg)/g, 'L$1')}</svg>`;

function pieceSVG(t, c, set) {
  const [fill, edge] = SETS[set][c];
  const id = 'g' + set + c;
  return `<svg viewBox="0 0 45 45"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="8" y1="4" x2="36" y2="44"><stop offset=".25" stop-color="${fill}"/><stop offset="1" stop-color="${mix(fill, edge, .38)}"/></linearGradient></defs><ellipse cx="22.5" cy="41.500" rx="15" ry="2.500" fill="#0005"/><g fill="url(#${id})" stroke="${edge}" stroke-width="1.7" stroke-linejoin="round">${SHAPES[t].replace('class="eye"', `fill="${edge}"`).replace('class="cut"', 'fill="none"')}<path d="M10 36h25v5H10z"/></g></svg>`;
}
function avatar(b, cls = '') {
  const eyes = [
   '<circle cx="23" cy="30" r="5"/><circle cx="41" cy="30" r="5"/>',
   '<path d="M17 27l12 5M47 27l-12 5" stroke="#120c27" stroke-width="4"/>',
   '<rect x="16" y="26" width="32" height="8" rx="4"/>',
   '<circle cx="32" cy="29" r="8"/><circle cx="34" cy="27" r="2.500" fill="#fff"/>'][b.eyes];
  const top = ['<path d="M32 12V3"/><circle cx="32" cy="3" r="3"/>', '<path d="M16 18L12 4l13 9M48 18l4-14-13 9"/>', '<path d="M18 14l4-10 10 7 10-7 4 10z"/>', '<ellipse cx="32" cy="8" rx="18" ry="4" fill="none"/>'][b.top];
  return `<svg class="av ${cls}" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="${b.bg}"/><g stroke="${b.col}" stroke-width="2" fill="${b.col}">${top}</g><circle cx="32" cy="34" r="22" fill="${b.col}"/><g fill="#120c27">${eyes}<path d="${b.mouth}" fill="none" stroke="#120c27" stroke-width="3" stroke-linecap="round"/></g></svg>`;
}
