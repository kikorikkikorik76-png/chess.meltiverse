// Свои фигуры и портреты персонажей (SVG)
const SHAPES = {
 p:'<circle cx="22.5" cy="13" r="6.5"/><path d="M17 20h11l-2 4c1 6 4 8 6 11H13c2-3 5-5 6-11z"/>',
 r:'<path d="M12 8h5v4h3V8h5v4h3V8h5v10l-4 3v10l3 4H13l3-4V21l-4-3z"/>',
 n:'<path d="M14 35c0-6 9-9 8-15l-9 5-4-4c3-7 7-10 10-12l1-5 5 5c8 3 11 12 8 26z"/><circle cx="21" cy="15" r="1.6" class="eye"/>',
 b:'<circle cx="22.5" cy="7" r="3"/><path d="M22.5 10c8 5 10 12 5 18l3 7h-16l3-7c-5-6-3-13 5-18z"/><path d="M25 15l-6 7" class="cut"/>',
 q:'<path d="M12 35l2-9-6-16 9 8 5.500-12 5.500 12 9-8-6 16 2 9z"/><circle cx="8" cy="9" r="2.500"/><circle cx="22.500" cy="5" r="2.500"/><circle cx="37" cy="9" r="2.500"/>',
 k:'<path d="M20.500 3h4v4h4v4h-4v5h-4v-5h-4V7h4z"/><path d="M13 35l1-8c-10-8-1-17 8.500-9 9.500-8 18.500 1 8.500 9l1 8z"/>'};
function pieceSVG(t, c, set) {
  const [fill, edge] = SETS[set][c];
  return `<svg viewBox="0 0 45 45"><g fill="${fill}" stroke="${edge}" stroke-width="1.7" stroke-linejoin="round">${SHAPES[t].replace('class="eye"', `fill="${edge}"`).replace('class="cut"', 'fill="none"')}<path d="M10 36h25v5H10z"/></g></svg>`;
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
