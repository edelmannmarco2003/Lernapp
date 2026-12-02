/* Lerngarten – Comic-Pflanzen als SVG
 * Jede Pflanze wächst in 5 Stufen:
 * 0 = Samen, 1 = Keimling, 2 = Jungpflanze, 3 = kräftig, 4 = Prachtexemplar
 */
(function () {
  const OL = '#3a2a1a'; // Comic-Umriss
  const SW = 4;

  const fmt = (n) => Math.round(n * 10) / 10;

  // ---------- Topf mit Gesicht ----------
  function pot(mood) {
    let s = '';
    s += `<ellipse cx="100" cy="236" rx="46" ry="6" fill="#000" opacity=".12"/>`;
    s += `<path d="M58,176 L142,176 L132,230 Q131,235 125,235 L75,235 Q69,235 68,230 Z" fill="#e8784a" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>`;
    s += `<path d="M66,182 L72,226" stroke="#f6a77c" stroke-width="5" stroke-linecap="round"/>`;
    s += `<rect x="50" y="156" width="100" height="24" rx="9" fill="#f08a5a" stroke="${OL}" stroke-width="${SW}"/>`;
    s += `<path d="M58,163 L120,163" stroke="#ffb88f" stroke-width="4" stroke-linecap="round"/>`;
    s += `<ellipse cx="100" cy="160" rx="42" ry="5" fill="#6b4226" stroke="${OL}" stroke-width="3"/>`;
    s += face(mood);
    return s;
  }

  function eye(x, y, look) {
    const dy = look === 'down' ? 2.5 : 0;
    return `<circle cx="${x}" cy="${y}" r="7.5" fill="#fff" stroke="${OL}" stroke-width="3"/>` +
      `<circle cx="${x + 1}" cy="${y + 1 + dy}" r="4" fill="${OL}"/>` +
      `<circle cx="${x + 2.5}" cy="${y - 1 + dy}" r="1.5" fill="#fff"/>`;
  }

  function face(mood) {
    let s = '';
    const blush = `<ellipse cx="76" cy="214" rx="7" ry="4" fill="#ff6f91" opacity=".55"/>` +
      `<ellipse cx="124" cy="214" rx="7" ry="4" fill="#ff6f91" opacity=".55"/>`;
    if (mood === 'sleep') {
      s += `<path d="M78,203 Q85,209 92,203 M108,203 Q115,209 122,203" fill="none" stroke="${OL}" stroke-width="3.5" stroke-linecap="round"/>`;
      s += `<ellipse cx="100" cy="218" rx="3.5" ry="4" fill="${OL}"/>`;
      s += blush;
    } else if (mood === 'sad') {
      s += eye(85, 202, 'down') + eye(115, 202, 'down');
      s += `<path d="M76,192 L92,196 M124,192 L108,196" stroke="${OL}" stroke-width="3" stroke-linecap="round"/>`;
      s += `<path d="M90,222 Q100,213 110,222" fill="none" stroke="${OL}" stroke-width="3.5" stroke-linecap="round"/>`;
      s += `<path d="M124,208 Q121,214 124,217 Q127,214 124,208 Z" fill="#7fd3ff" stroke="${OL}" stroke-width="2"/>`;
    } else if (mood === 'joy') {
      s += `<path d="M78,205 Q85,195 92,205 M108,205 Q115,195 122,205" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>`;
      s += `<path d="M88,212 Q100,212 112,212 Q110,226 100,226 Q90,226 88,212 Z" fill="#c0392b" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>`;
      s += `<path d="M94,222 Q100,218 106,222 Q103,226 100,226 Q97,226 94,222 Z" fill="#ff8a8a"/>`;
      s += blush;
    } else { // happy
      s += eye(85, 202) + eye(115, 202);
      s += `<path d="M90,214 Q100,224 110,214" fill="none" stroke="${OL}" stroke-width="3.5" stroke-linecap="round"/>`;
      s += blush;
    }
    return s;
  }

  // ---------- Helfer ----------
  function leafEllipse(x, y, rx, ry, rot, fill, shine) {
    let s = `<g transform="translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(rot)})">`;
    s += `<ellipse rx="${rx}" ry="${ry}" fill="${fill}" stroke="${OL}" stroke-width="3"/>`;
    if (shine) s += `<ellipse cx="${-rx * 0.3}" cy="${-ry * 0.35}" rx="${rx * 0.25}" ry="${ry * 0.3}" fill="${shine}" opacity=".8"/>`;
    s += `</g>`;
    return s;
  }

  function branch(d, w, color) {
    return `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w + 6}" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  // quadratische Bezierkurve auswerten
  function qPoint(p0, p1, p2, t) {
    const u = 1 - t;
    return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
  }
  function qAngle(p0, p1, p2, t) {
    const dx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    const dy = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    return Math.atan2(dy, dx) * 180 / Math.PI;
  }

  const BASE = [100, 160];

  // ---------- Pflanzen ----------
  const PLANTS = [
    {
      id: 'kaktus', name: 'Kaktus', emoji: '🌵',
      motto: 'Stachelig, aber herzlich!',
      sprout() {
        return `<circle cx="100" cy="146" r="14" fill="#5fbf4a" stroke="${OL}" stroke-width="${SW}"/>` +
          `<path d="M94,140 Q96,136 100,135" stroke="#9be36b" stroke-width="3" fill="none" stroke-linecap="round"/>` +
          spines([[90, 148], [110, 148], [100, 140]]);
      },
      draw(st) {
        let s = '';
        if (st >= 3) {
          s += `<path d="M82,122 L64,122 Q50,122 50,108 L50,84 Q50,72 60,72 Q70,72 70,84 L70,104 L82,104 Z" fill="#5fbf4a" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>`;
          s += `<path d="M118,100 L136,100 Q150,100 150,86 L150,66 Q150,55 140,55 Q130,55 130,66 L130,82 L118,82 Z" fill="#5fbf4a" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>`;
          s += `<path d="M56,104 L56,86" stroke="#9be36b" stroke-width="3" stroke-linecap="round"/>`;
          s += `<path d="M144,80 L144,66" stroke="#9be36b" stroke-width="3" stroke-linecap="round"/>`;
        }
        s += `<path d="M78,160 L78,72 Q78,38 100,38 Q122,38 122,72 L122,160 Z" fill="#5fbf4a" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>`;
        s += `<path d="M100,50 L100,156" stroke="#3f9b2e" stroke-width="3" stroke-linecap="round"/>`;
        s += `<path d="M86,150 L86,74 Q86,56 94,50" fill="none" stroke="#9be36b" stroke-width="4" stroke-linecap="round"/>`;
        s += spines([[90, 70], [110, 82], [90, 100], [110, 118], [90, 132], [110, 148], [60, 92], [140, 72]].slice(0, st >= 3 ? 8 : 6));
        if (st >= 4) {
          s += flower(100, 38, '#ff6fa8', '#ffd23f', 11);
          s += flower(140, 54, '#ff9ecb', '#ffd23f', 7);
        }
        return s;
      }
    },
    {
      id: 'geldbaum', name: 'Geldbaum', emoji: '🪙',
      motto: 'Bringt Glück und Taler!',
      draw(st) {
        let s = '';
        const br = [
          'M100,160 C98,140 102,124 100,104',
          'M100,126 Q86,112 72,94',
          'M101,116 Q118,102 130,86',
          'M100,106 Q98,84 100,64'
        ];
        if (st >= 3) br.push('M100,142 Q120,134 140,124', 'M99,138 Q80,132 62,128');
        br.forEach((d) => { s += branch(d, 9, '#9c6b3c'); });
        s += `<path d="M97,156 Q96,140 98,128" stroke="#c49060" stroke-width="3" fill="none" stroke-linecap="round"/>`;
        const clusters = [[72, 92], [130, 84], [100, 62]];
        if (st >= 3) clusters.push([140, 122], [62, 126]);
        clusters.forEach(([x, y], i) => {
          const n = st >= 4 ? 6 : 5;
          for (let k = 0; k < n; k++) {
            const a = -90 + (k - (n - 1) / 2) * (st >= 4 ? 34 : 38) + (i % 2 ? 8 : -8);
            const r = 14;
            const lx = x + Math.cos(a * Math.PI / 180) * r;
            const ly = y + Math.sin(a * Math.PI / 180) * r;
            s += leafEllipse(lx, ly, 8, 13, a + 90, '#58b947', '#b5ef8a');
          }
          s += leafEllipse(x, y - 4, 8, 12, 0, '#4aa83b', '#b5ef8a');
        });
        if (st >= 4) {
          s += coin(84, 112) + coin(122, 108) + coin(114, 140) + coin(80, 70, 9);
        }
        return s;
      }
    },
    {
      id: 'gluecksfeder', name: 'Glücksfeder', emoji: '🪶',
      motto: 'Glänzt mit dir um die Wette!',
      draw(st) {
        let s = '';
        const all = [
          [[100, 100], [100, 30]],
          [[88, 110], [64, 44]],
          [[112, 110], [136, 44]],
          [[80, 130], [40, 78]],
          [[120, 130], [160, 78]],
          [[104, 112], [112, 22]]
        ];
        const stems = all.slice(0, st === 2 ? 3 : st === 3 ? 5 : 6);
        stems.forEach(([c, e]) => {
          s += branch(`M${BASE[0]},${BASE[1]} Q${c[0]},${c[1]} ${e[0]},${e[1]}`, 4, '#7bb661');
        });
        stems.forEach(([c, e]) => {
          for (let t = 0.42; t < 0.95; t += 0.17) {
            const p = qPoint(BASE, c, e, t);
            const a = qAngle(BASE, c, e, t);
            [-1, 1].forEach((side) => {
              const ang = a + side * 55;
              const ox = p[0] + Math.cos(ang * Math.PI / 180) * 10;
              const oy = p[1] + Math.sin(ang * Math.PI / 180) * 10;
              s += leafEllipse(ox, oy, 5.5, 11, ang + 90, '#2f9a45', '#d9ffd9');
            });
          }
          const tip = qPoint(BASE, c, e, 1);
          const ta = qAngle(BASE, c, e, 1);
          const tx = tip[0] + Math.cos(ta * Math.PI / 180) * 8;
          const ty = tip[1] + Math.sin(ta * Math.PI / 180) * 8;
          s += leafEllipse(tx, ty, 5.5, 11, ta + 90, '#2f9a45', '#d9ffd9');
        });
        if (st >= 4) s += sparkle(150, 40) + sparkle(50, 60) + sparkle(110, 16);
        return s;
      }
    },
    {
      id: 'strelitzie', name: 'Strelitzie', emoji: '🐦',
      motto: 'Der Paradiesvogel unter den Pflanzen!',
      draw(st) {
        let s = '';
        const sets = {
          2: [[-18, 56, 64], [20, 52, 60]],
          3: [[-32, 58, 68], [-4, 66, 74], [28, 56, 66]],
          4: [[-44, 54, 68], [-20, 64, 76], [24, 62, 74], [48, 52, 66]]
        };
        sets[st].forEach(([a, stem, h]) => {
          const y0 = BASE[1] - stem;
          s += `<g transform="rotate(${a} ${BASE[0]} ${BASE[1]})">`;
          s += branch(`M100,${BASE[1]} L100,${y0 + 4}`, 4, '#7bb661');
          s += `<path d="M100,${y0 + 4} Q130,${y0 - h * 0.45} 100,${y0 - h} Q70,${y0 - h * 0.45} 100,${y0 + 4} Z" fill="#4caf50" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>`;
          s += `<path d="M100,${y0 + 2} Q90,${y0 - h * 0.45} 100,${y0 - h + 4} Q80,${y0 - h * 0.45} 100,${y0 + 2} Z" fill="#7fcc6a" opacity=".8"/>`;
          s += `<path d="M100,${y0} L100,${y0 - h + 6}" stroke="#a5d66f" stroke-width="2.5" stroke-linecap="round"/>`;
          s += `</g>`;
        });
        if (st >= 4) {
          s += branch('M100,160 Q106,112 100,80', 5, '#6fa856');
          // orange Krone
          s += `<path d="M104,74 L76,26 L118,70 Z" fill="#ff8a00" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>`;
          s += `<path d="M110,73 L102,12 L126,70 Z" fill="#ffb12e" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>`;
          s += `<path d="M118,72 L134,18 L134,70 Z" fill="#ff9a1f" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>`;
          s += `<path d="M106,66 L94,40 M114,66 L110,30" stroke="#ffe08a" stroke-width="2.5" stroke-linecap="round"/>`;
          // blaue Zunge
          s += `<path d="M126,73 L164,38 L140,74 Z" fill="#3b6fe0" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>`;
          // Schnabel (Hochblatt)
          s += `<path d="M88,84 Q132,96 176,64 Q132,76 92,74 Z" fill="#5a8f4e" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>`;
          s += `<path d="M98,82 Q134,88 166,68" stroke="#d0659a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
          s += `<circle cx="100" cy="78" r="2.6" fill="${OL}"/>`;
        }
        return s;
      }
    },
    {
      id: 'monstera', name: 'Monstera', emoji: '🍃',
      motto: 'Groß, grün und voller Löcher!',
      draw(st) {
        let s = '';
        const sets = {
          2: [[84, 108, -30, 0.7], [118, 112, 32, 0.68]],
          3: [[76, 112, -42, 0.8], [124, 114, 42, 0.78], [100, 84, 4, 0.82]],
          4: [[66, 116, -58, 0.85], [134, 118, 58, 0.85], [86, 80, -20, 0.95], [118, 74, 22, 0.92], [100, 120, 0, 0.6]]
        };
        sets[st].forEach(([x, y, a, sc]) => {
          s += branch(`M100,160 Q${(100 + x) / 2},${y + 30} ${x},${y}`, 4, '#7bb661');
        });
        sets[st].forEach(([x, y, a, sc]) => {
          s += `<g transform="translate(${x} ${y}) rotate(${a}) scale(${sc})">`;
          s += `<path d="M0,0 C-12,8 -40,4 -44,-22 C-47,-46 -24,-62 -4,-70 L0,-72 L4,-70 C24,-62 47,-46 44,-22 C40,4 12,8 0,0 Z" fill="#3fa34d" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>`;
          s += `<path d="M0,-2 L0,-66" stroke="#8ee07a" stroke-width="3" stroke-linecap="round"/>`;
          [[-1, -16], [1, -16], [-1, -34], [1, -34], [-1, -50], [1, -50]].forEach(([dir, yy]) => {
            s += `<path d="M0,${yy} Q${dir * 18},${yy - 6} ${dir * 36},${yy - 2}" fill="none" stroke="#8ee07a" stroke-width="2.5" stroke-linecap="round"/>`;
          });
          [[-22, -28], [22, -28], [-16, -48], [16, -48], [-26, -10], [26, -10]].forEach(([hx, hy]) => {
            s += `<ellipse cx="${hx}" cy="${hy}" rx="4" ry="6.5" transform="rotate(${hx < 0 ? 30 : -30} ${hx} ${hy})" fill="#1f6b2c" stroke="${OL}" stroke-width="2"/>`;
          });
          s += `</g>`;
        });
        if (st >= 4) s += `<path d="M150,40 q6,-10 12,0 q6,-10 12,0 q-2,10 -12,16 q-10,-6 -12,-16z" fill="#ff6f91" stroke="${OL}" stroke-width="2.5" transform="scale(.8) translate(30 0)"/>`;
        return s;
      }
    },
    {
      id: 'kleeblatt', name: 'Glücksklee', emoji: '🍀',
      motto: 'Vier Blätter voller Glück!',
      draw(st) {
        let s = '';
        const sets = {
          2: [[82, 104, 1], [118, 112, 0.9]],
          3: [[76, 100, 1], [122, 104, 1], [100, 70, 1.05]],
          4: [[66, 104, 1], [134, 106, 1], [88, 62, 1.1], [118, 56, 1.05], [100, 112, 0.85]]
        };
        sets[st].forEach(([x, y]) => {
          s += branch(`M100,160 Q${x + (100 - x) * 0.3},${(160 + y) / 2 + 10} ${x},${y}`, 3, '#7bb661');
        });
        sets[st].forEach(([x, y, sc]) => { s += clover(x, y, sc); });
        if (st >= 4) {
          s += ladybug(122, 46);
          s += `<g transform="translate(150 132)"><circle r="9" fill="#fff" stroke="${OL}" stroke-width="3"/><circle r="4" fill="#ffe28a"/></g>`;
          s += branch('M100,160 Q130,150 146,138', 3, '#7bb661');
        }
        return s;
      }
    }
  ];

  // ---------- Details ----------
  function spines(list) {
    return list.map(([x, y]) =>
      `<path d="M${x - 4},${y - 4} L${x},${y} L${x + 4},${y - 4} M${x},${y} L${x},${y - 6}" stroke="${OL}" stroke-width="2" fill="none" stroke-linecap="round"/>`
    ).join('');
  }

  function flower(x, y, petal, center, r) {
    let s = `<g transform="translate(${x} ${y})">`;
    for (let i = 0; i < 6; i++) {
      const a = i * 60;
      s += `<ellipse cx="0" cy="${-r}" rx="${r * 0.55}" ry="${r * 0.9}" transform="rotate(${a})" fill="${petal}" stroke="${OL}" stroke-width="3"/>`;
    }
    s += `<circle r="${r * 0.55}" fill="${center}" stroke="${OL}" stroke-width="3"/></g>`;
    return s;
  }

  function coin(x, y, r = 8) {
    return `<g transform="translate(${x} ${y})">` +
      `<path d="M0,${-r - 10} L0,${-r}" stroke="${OL}" stroke-width="1.5"/>` +
      `<circle r="${r}" fill="#ffd23f" stroke="${OL}" stroke-width="3"/>` +
      `<circle r="${r * 0.6}" fill="none" stroke="#e0a800" stroke-width="2"/>` +
      `<text y="${r * 0.4}" text-anchor="middle" font-size="${r * 1.1}" font-weight="900" fill="#b07a00" font-family="Arial, sans-serif">€</text></g>`;
  }

  function sparkle(x, y) {
    return `<path d="M${x},${y - 9} Q${x + 1.5},${y - 1.5} ${x + 9},${y} Q${x + 1.5},${y + 1.5} ${x},${y + 9} Q${x - 1.5},${y + 1.5} ${x - 9},${y} Q${x - 1.5},${y - 1.5} ${x},${y - 9} Z" fill="#fff6a6" stroke="${OL}" stroke-width="2" class="twinkle"/>`;
  }

  function clover(x, y, sc) {
    let s = `<g transform="translate(${x} ${y}) scale(${sc})">`;
    [45, 135, 225, 315].forEach((a) => {
      s += `<g transform="rotate(${a})">`;
      s += `<path d="M0,0 C-4,-6 -16,-10 -15,-20 C-14,-28 -4,-28 0,-21 C4,-28 14,-28 15,-20 C16,-10 4,-6 0,0 Z" fill="#5cc63f" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>`;
      s += `<path d="M-6,-14 L0,-9 L6,-14" fill="none" stroke="#c8f7a6" stroke-width="2.5" stroke-linecap="round"/>`;
      s += `</g>`;
    });
    s += `<circle r="3" fill="#3f9b2e" stroke="${OL}" stroke-width="2"/></g>`;
    return s;
  }

  function ladybug(x, y) {
    return `<g transform="translate(${x} ${y}) rotate(20)">` +
      `<circle cx="0" cy="-8" r="4.5" fill="${OL}"/>` +
      `<ellipse rx="8" ry="9" fill="#e53935" stroke="${OL}" stroke-width="2.5"/>` +
      `<path d="M0,-9 L0,9" stroke="${OL}" stroke-width="2"/>` +
      `<circle cx="-4" cy="-2" r="1.8" fill="${OL}"/><circle cx="4" cy="1" r="1.8" fill="${OL}"/><circle cx="-3" cy="5" r="1.5" fill="${OL}"/>` +
      `</g>`;
  }

  function seed() {
    return `<path d="M78,161 Q100,136 122,161 Z" fill="#7a4b2a" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>` +
      `<ellipse cx="100" cy="150" rx="7" ry="9" transform="rotate(20 100 150)" fill="#f2c46d" stroke="${OL}" stroke-width="3"/>` +
      `<path d="M102,142 Q106,132 112,134 Q108,140 102,142 Z" fill="#7ed957" stroke="${OL}" stroke-width="2.5" stroke-linejoin="round"/>` +
      `<text x="130" y="128" font-size="14" font-weight="900" fill="#5b7fa6" font-family="Arial, sans-serif" class="zzz">z</text>` +
      `<text x="140" y="114" font-size="18" font-weight="900" fill="#5b7fa6" font-family="Arial, sans-serif" class="zzz z2">Z</text>`;
  }

  function genericSprout() {
    return branch('M100,160 Q97,145 100,128', 4, '#6cc644') +
      `<path d="M100,130 Q82,112 68,124 Q82,140 100,130 Z" fill="#7ed957" stroke="${OL}" stroke-width="3.5" stroke-linejoin="round"/>` +
      `<path d="M100,130 Q118,112 132,124 Q118,140 100,130 Z" fill="#7ed957" stroke="${OL}" stroke-width="3.5" stroke-linejoin="round"/>` +
      `<path d="M76,124 Q84,120 92,126" stroke="#c8f7a6" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  }

  function withered() {
    return branch('M100,160 Q98,128 112,118 Q126,112 128,130', 4, '#a1887f') +
      `<path d="M128,128 Q140,140 132,152 Q122,142 128,128 Z" fill="#bca07f" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M101,138 Q84,136 78,150 Q92,152 101,138 Z" fill="#c2a57f" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M70,158 l6,-4 l3,4 z M138,157 l5,-3 l2,4 z" fill="#a1887f" stroke="${OL}" stroke-width="1.5"/>`;
  }

  const GROWTH = [0, 0, 0.55, 0.78, 1];

  /**
   * Zeichnet eine Pflanze.
   * @param {string} id     Pflanzen-ID
   * @param {number} stage  0–4
   * @param {object} opt    { withered: bool, mood: 'sleep'|'happy'|'joy'|'sad', still: bool }
   */
  function drawPlant(id, stage, opt = {}) {
    const p = PLANTS.find((x) => x.id === id) || PLANTS[0];
    let mood = opt.mood || (opt.withered ? 'sad' : stage === 0 ? 'sleep' : stage >= 4 ? 'joy' : 'happy');
    let plant;
    if (opt.withered) plant = withered();
    else if (stage <= 0) plant = seed();
    else if (stage === 1) plant = p.sprout ? p.sprout() : genericSprout();
    else {
      const g = GROWTH[Math.min(stage, 4)];
      plant = `<g transform="translate(100 160) scale(${g}) translate(-100 -160)">${p.draw(Math.min(stage, 4))}</g>`;
    }
    const cls = opt.still ? 'pl still' : 'pl';
    return `<svg class="${cls}" viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${p.name}">` +
      `<g class="potg">${pot(mood)}</g>` +
      `<g class="sway">${plant}</g>` +
      `</svg>`;
  }

  window.Lerngarten = window.Lerngarten || {};
  window.Lerngarten.PLANTS = PLANTS;
  window.Lerngarten.drawPlant = drawPlant;
})();
