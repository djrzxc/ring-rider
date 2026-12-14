(() => {
  const canvas = document.querySelector('#emblem');
  const context = canvas.getContext('2d');
  const shapes = [
    [
      '4,0 35,0 35,15 4,15', '-10,4 29,4 29,6 10,6', '-10,9 29,9 29,11 10,11',
      '16,14 22,14 22,35 16,35', '5,16 12,16 8,24 0,24',
      '7,18 36,18 36,22 7,22', '4,25 34,25 34,29 4,29', '0,31 38,31 38,36 0,36'
    ],
    [
      '1,2 15,2 15,7 1,7', '5,5 11,5 11,30 5,30', '1,15 15,15 15,20 1,20',
      '0,29 15,25 15,31 0,36', '16,1 38,1 38,7 16,7',
      '26,6 33,6 22,24 14,27 14,21', '23,16 29,13 29,36 23,36',
      '30,14 38,23 38,32 30,23'
    ],
    [
      '3,1 16,1 15,13 17,13 17,29 12,36 5,36 5,31 10,31 12,28 12,18 1,18 3,8 8,8 7,13 10,13 11,6 3,6',
      '0,22 10,21 10,26 0,28', '18,3 39,3 39,7 18,7', '25,0 31,0 30,6 26,13 18,15 18,11 23,8',
      '27,9 32,7 39,11 39,15 34,15', '18,16 40,16 40,20 18,20',
      '33,19 38,19 38,33 35,36 28,36 28,32 33,32', '18,22 31,22 31,31 18,31',
      '-23,25 27,25 27,28 23,28'
    ],
    [
      '16,0 23,0 23,35 16,35', '0,10 39,10 39,16 0,16', '2,29 37,29 37,35 2,35'
    ]
  ];
  const palettes = [
    ['#ffffff','#f7ffff','#e4ffff','#cefdff','#acdffe','#55d9ff','#1ec7fa','#00a1ed','#1164c0','#0b337d'],
    ['#fff5b1','#ffe991','#ffdc66','#ffd041','#ffba38','#ff9435','#ff7130','#ff482d','#cf2043','#7d1743']
  ];
  const glyphs = shapes.map(polygons => {
    const layer = document.createElement('canvas');
    layer.width = 40;
    layer.height = 36;
    const ink = layer.getContext('2d');
    for (const polygon of polygons) {
      ink.globalCompositeOperation = polygon.startsWith('-') ? 'destination-out' : 'source-over';
      const points = polygon.replace('-', '').split(' ');
      ink.beginPath();
      for (const point of points) ink.lineTo(...point.split(',').map(Number));
      ink.fill();
    }
    const pixels = ink.getImageData(0, 0, 40, 36).data;
    const mask = (column, row) => column >= 0 && column < 40 && pixels[(row * 40 + column) * 4 + 3] > 110;
    const cells = [];
    for (let row = 0; row < 36; row++) {
      for (let column = 0; column < 40; column++) {
        if (!mask(column, row)) continue;
        let color = row < 4 ? 1 : row < 11 ? 2 : row < 16 ? 3 : row < 19 ? 4 : row < 24 ? 5 : row < 31 ? 6 : 7;
        if (!mask(column, row - 1)) color = 0;
        else if (!mask(column, row + 1)) color = Math.min(8, color + 2);
        else if (!mask(column - 1, row)) color = Math.max(0, color - 2);
        cells.push([column + 10 - Math.floor(row / 5), row + 2, color]);
      }
    }
    return cells;
  });
  const stamp = (offset, depth, size, tone) => {
    glyphs.forEach((glyph, index) => {
      const palette = palettes[index < 2 ? 0 : 1];
      for (const [column, row, color] of glyph) {
        context.fillStyle = typeof tone === 'string' ? tone : palette[tone ?? color];
        context.fillRect(column + index * 46 + offset - size, row + depth - size, 1 + size * 2, 1 + size * 2);
      }
    });
  };
  stamp(-1, 4, 2, '#090729');
  stamp(0, 0, 2, '#090729');
  stamp(-1, 4, 1, '#321858');
  stamp(-1, 3, 1, 9);
  stamp(0, 1, 1, 8);
  stamp(0, 0, 0);
})();
