(() => {
  const clamp = (value, low, high) => Math.max(low, Math.min(value, high));
  const themes = [
    {edge:'#48eaff', glow:'#1559cc', mid:'#202c69', dark:'#0b1138', surface:'#463681', depth:'#080b28', flare:'#ff6586', name:'SATURN'},
    {edge:'#ffb24b', glow:'#ca3425', mid:'#532342', dark:'#260d2b', surface:'#ed5227', depth:'#401126', flare:'#ffdf72', name:'MARS'},
    {edge:'#40ffe4', glow:'#0971c9', mid:'#153e67', dark:'#08193b', surface:'#167bc8', depth:'#061e4e', flare:'#bc83ff', name:'NEPTUNE'}
  ];
  const hues = [188, 48, 290, 103, 23];
  const far = 540;
  const lens = 48;
  const farScale = lens / (lens + far);
  const makeCanvas = (width, height) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  };
  const noise = index => {
    const value = Math.sin(index * 137.548 + .61) * 7436.877;
    return value - Math.floor(value);
  };

  function rect(context, color, left, top, width, height) {
    context.fillStyle = color;
    context.fillRect(Math.round(left), Math.round(top), Math.round(width), Math.round(height));
  }

  function ellipse(context, color, center, base, radius, height) {
    context.beginPath();
    context.ellipse(center, base, radius, height, 0, 0, Math.PI * 2);
    context.fillStyle = color;
    context.fill();
  }

  function glow(context, color, center, base, radius, height) {
    context.save();
    context.translate(center, base);
    context.scale(radius, height);
    const light = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, color);
    light.addColorStop(1, color.substring(0, 7) + '00');
    context.fillStyle = light;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  }

  function makeRoad(theme) {
    const texture = makeCanvas(1024, 1024);
    const context = texture.getContext('2d');
    const cross = context.createLinearGradient(0, 0, 1024, 0);
    for (const [offset, color] of [[0,theme.glow],[.07,theme.mid],[.23,theme.dark],[.4,theme.mid],[.5,theme.dark]]) {
      cross.addColorStop(offset, color);
      if (offset < .5) cross.addColorStop(1 - offset, color);
    }
    context.fillStyle = cross;
    context.fillRect(0, 0, 1024, 1024);
    for (let index = 0; index < 9200; index++) {
      const column = noise(index) * 1024;
      const row = noise(index + 67) * 1024;
      const length = 1 + noise(index + 748) ** 8 * 62;
      const color = index % 4 ? '#02052c3b' : theme.edge + '24';
      rect(context, color, column, row, 1 + noise(index + 313) * 3, length);
    }
    for (let panel = 0; panel < 8; panel++) {
      const row = panel * 128;
      rect(context, '#08092199', 0, row, 1024, 4);
      rect(context, '#a3b7ff31', 0, row + 4, 1024, 2);
    }
    for (let panel = 0; panel < 8; panel++) {
      rect(context, '#02061b76', panel * 128, 0, 3, 1024);
      rect(context, '#6479d34a', panel * 128 + 3, 0, 1, 1024);
    }
    for (const side of [-1, 1]) {
      context.save();
      context.translate(side === 1 ? 0 : 1024, 0);
      context.scale(side, 1);
      rect(context, '#040523', 0, 0, 32, 1024);
      rect(context, '#6874a9', 1, 0, 10, 1024);
      rect(context, theme.edge, 31, 0, 6, 1024);
      rect(context, '#ffffff', 33, 0, 2, 1024);
      rect(context, theme.edge + '88', 42, 0, 2, 1024);
      rect(context, theme.glow, 46, 0, 3, 1024);
      rect(context, '#0b0d2caa', 63, 0, 3, 1024);
      for (let panel = 0; panel < 8; panel++) {
        const row = panel * 128;
        rect(context, theme.edge, 3, row + 8, 16, 80);
        rect(context, '#edffff', 8, row + 8, 6, 80);
        rect(context, theme.flare, 51, row + 18, 6, 46);
        rect(context, '#ffffff77', 52, row + 18, 2, 46);
        rect(context, '#090825', 70, row, 15, 8);
        rect(context, '#a3cfff44', 70, row + 8, 15, 3);
        if (panel % 2) continue;
        rect(context, '#02052455', 329, row, 10, 103);
        rect(context, '#a4cbffae', 330, row, 7, 99);
        rect(context, '#f8fdffce', 333, row, 2, 99);
        rect(context, theme.edge + '97', 100, row, 4, 28);
        rect(context, theme.edge + '97', 100, row + 38, 4, 14);
      }
      for (let dash = 0; dash < 50; dash++) {
        const column = 38 + noise(dash) ** 2 * 260;
        rect(context, (dash % 4 ? theme.edge : theme.flare) + '50', column, noise(dash + 50) * 1024, 1 + noise(66 + dash) * 4, 12 + noise(145 + dash) * 100);
      }
      context.restore();
    }
    return texture;
  }

  function makeRing() {
    const canvas = makeCanvas(84, 84);
    const context = canvas.getContext('2d');
    const colors = ['#65250a','#ee6410','#ffac0b','#fff17b','#fffde2','#ffbf19','#ff8c19','#b2450b'];
    for (let row = 0; row < 84; row++) {
      for (let column = 0; column < 84; column++) {
        const radius = Math.hypot(column - 41.5, row - 41.5);
        if (radius > 40 || radius < 30) continue;
        const tone = Math.floor((radius - 30) * .8);
        const brightness = column + row < 68 ? 1 : 0;
        const index = clamp(tone + brightness, 0, 7);
        rect(context, colors[index], column, row, 1, 1);
      }
    }
    rect(context, '#fffdec', 14, 9, 3, 15);
    rect(context, '#fffdec', 8, 15, 15, 3);
    rect(context, '#fffdec', 67, 60, 2, 12);
    rect(context, '#fffdec', 62, 65, 12, 2);
    return canvas;
  }

  function sprite(image, source, width, height, hue = 0) {
    const canvas = makeCanvas(width, height);
    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    if (hue) context.filter = `hue-rotate(${hue}deg) saturate(1.65)`;
    context.drawImage(image, ...source, 0, 0, width, height);
    return canvas;
  }

  class RideRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.context = canvas.getContext('2d', {alpha:false});
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.helmet = false;
      this.flash = 0;
      this.shake = 0;
      this.burst = [];
      this.ring = makeRing();
      this.roads = themes.map(makeRoad);
      this.ready = this.load();
      this.resize();
    }

    async load() {
      const files = ['rider','cockpit','rocks','saturn','mars','neptune'];
      const images = await Promise.all(files.map(async name => {
        const image = new Image();
        image.src = `assets/${name}.png`;
        await image.decode();
        return image;
      }));
      const [rider, cockpit, rocks, ...skies] = images;
      this.skies = skies;
      this.rider = sprite(rider, [203,50,722,1310], 120, 218);
      this.rivals = hues.map(hue => sprite(rider, [203,50,722,1310], 90, 164, hue));
      this.cockpit = sprite(cockpit, [0,325,2172,399], 900, 165);
      this.rocks = Array.from({length:6}, (_, index) => sprite(rocks, [512 * (index % 3) + 38, Math.floor(index / 3) * 512 + 38, 436, 436], 104, 104));
    }

    resize() {
      const parent = this.canvas.closest('main');
      const ratio = parent.clientWidth / Math.max(1, parent.clientHeight);
      this.height = this.canvas.height = Math.round(clamp(760 / ratio, 390, 760));
      this.width = this.canvas.width = Math.max(1, Math.round(ratio * this.height));
      this.compact = ratio < 1.05;
      this.touch = matchMedia('(pointer:coarse), (max-width:760px)').matches;
      this.context.imageSmoothingEnabled = false;
    }

    reaction(name) {
      if (name === 'hit' || name === 'rail') {
        this.shake = this.reduced ? 0 : .32;
        this.flash = .25;
        this.flashColor = '#ff3d4a';
      } else if (name === 'zone' || name === 'protected') {
        this.flash = .32;
        this.flashColor = '#99fbff';
      }
      if (this.reduced || !['pickup','shield','protected','rail','hit','zone'].includes(name)) return;
      const color = name === 'pickup' ? '#ffe437' : name === 'protected' || name === 'shield' || name === 'zone' ? '#65faff' : '#ff783c';
      for (let index = 0; index < 28; index++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = this.height * (.1 + Math.random() * .54);
        this.burst.push({color, offset:0, height:0, across:Math.cos(angle) * speed, up:Math.sin(angle) * speed, life:.18 + Math.random() * .32});
      }
    }

    project(distance, lateral = 0) {
      const scale = lens / (lens + distance);
      const perspective = 1 - scale;
      const arc = perspective * perspective * (this.curve + this.turn * perspective ** 4);
      const center = this.width / 2 + this.half * (arc + (lateral - this.camera) * scale);
      const road = this.horizon + (scale - farScale) * this.drop;
      return {center, road, scale, radius:this.half * scale};
    }

    sky(race) {
      const {context, width, height, horizon, theme} = this;
      const image = this.skies[race.zone];
      const skyHeight = Math.ceil(Math.max(horizon + 2, Math.min(height * .565, width / 3.05)));
      const skyWidth = Math.floor(Math.max(skyHeight * 2.67, Math.min(width * 1.15, skyHeight * 3.48)));
      const anchor = this.compact ? [.58, .39, .54][race.zone] : .5;
      const drift = (this.curve * .068 + this.camera * .025) * Math.min(skyWidth, width);
      const shift = width / 2 - skyWidth * anchor - drift;
      const offset = Math.round(skyWidth >= width ? clamp(shift, width - skyWidth, 0) : (width - skyWidth) / 2);
      const top = horizon - skyHeight + 1;
      context.drawImage(image, offset, top, skyWidth, skyHeight);
      context.save();
      context.scale(-1, 1);
      if (offset > 0) context.drawImage(image, -offset, top, skyWidth, skyHeight);
      if (offset + skyWidth < width) context.drawImage(image, -offset - 2 * skyWidth, top, skyWidth, skyHeight);
      context.restore();
      const ground = context.createLinearGradient(0, horizon, 0, height);
      ground.addColorStop(0, theme.surface);
      ground.addColorStop(.16, theme.depth);
      ground.addColorStop(1, '#04031d');
      rect(context, ground, 0, horizon, width, height - horizon);
      for (let index = 0; index < 130; index++) {
        const progress = (noise(index + 7) + race.distance / 850) % 1;
        const side = index % 2 ? -1 : 1;
        const across = width / 2 + (noise(index) + .08) * width * (.2 + progress) * side;
        const row = horizon + height * .5 * progress * progress;
        const length = race.zone === 0 ? 1 + progress * 2 : progress * 52 + 2;
        rect(context, (race.zone === 0 ? '#c8eaff' : theme.flare) + (index % 4 ? '48' : 'aa'), across, row, length, 1);
      }
    }

    road(race) {
      const {context, height, width, horizon, drop, theme} = this;
      const texture = this.roads[race.zone];
      for (let row = horizon; row < height; row++) {
        const scale = (row - horizon) / drop + farScale;
        const distance = lens * (1 / scale - 1);
        const {center, radius} = this.project(distance);
        const strip = 1023 - (Math.floor((race.distance + distance) * 8) & 1023);
        context.drawImage(texture, 0, strip, 1024, 1, Math.round(center - radius), row, Math.round(2 * radius), 1);
        if (distance > 165) {
          context.globalAlpha = Math.min(.93, (distance - 165) / 380);
          rect(context, theme.surface, center - radius, row, radius * 2, 1);
          context.globalAlpha = 1;
        }
        if (distance < 0 && !this.helmet && row > height * .965) {
          rect(context, '#02041b13', 0, row, width, 1);
        }
      }
    }

    scenery(race) {
      const upcoming = [];
      const floor = race.distance - 22;
      const edge = race.distance + far;
      for (let post = Math.floor(floor / 22); post * 22 < edge; post++) {
        const distance = post * 22;
        upcoming.push({kind:'post', distance, index:post});
      }
      for (let index = Math.floor(floor / 9); index * 9 < edge; index++) {
        const side = index % 2 ? 1 : -1;
        const lateral = side * (1.23 + noise(index + 57) * 3.5);
        upcoming.push({kind:'debris', distance:index * 9, index, lateral});
      }
      for (const item of race.objects) {
        if (!item.taken && item.distance >= floor && item.distance < edge) upcoming.push(item);
      }
      for (const rival of race.rivals) {
        if (rival.distance > floor && rival.distance < edge) upcoming.push(rival);
      }
      upcoming.sort((first, second) => second.distance - first.distance);
      for (const item of upcoming) {
        const distance = item.distance - race.distance;
        const {center, road, scale, radius} = this.project(distance, item.lateral);
        if (item.kind !== 'post' && item.kind !== 'gate' && (center < -radius || center > this.width + radius)) continue;
        this.context.globalAlpha = clamp((far - distance) / 215, 0, 1);
        if (item.kind === 'post') this.posts(item, center, road, radius, scale);
        if (item.kind === 'gate') this.gate(item, center, road, radius, scale);
        if (item.kind === 'debris') this.debris(item, race, center, road, radius, scale);
        if (item.kind === 'rock') this.rock(race, center, road, radius);
        if (item.kind === 'ring') this.coin(race, center, road, radius);
        if (item.kind === 'rival') this.bike(this.rivals[item.index], center, road, scale, item.lean * .66 + this.bend * .28, race, false);
      }
      this.context.globalAlpha = 1;
    }

    posts(item, center, road, radius, scale) {
      const {context, theme, height} = this;
      const tall = item.index % 4 === 0;
      const size = height * scale * (tall ? .172 : .061);
      const thickness = Math.max(1, Math.round(radius * (tall ? .033 : .024)));
      for (const side of [-1,1]) {
        const position = Math.round(center + radius * side);
        if (position < -thickness || position > this.width + thickness) continue;
        rect(context, '#060824', position - thickness, road - size, thickness * 2, size + 2);
        rect(context, '#4b5081', position - thickness * .73, road - size * .96, thickness * 1.46, size * .96);
        rect(context, '#161334', position - thickness * .5, road - size * .94, thickness, size * .94);
        rect(context, tall ? theme.flare : theme.edge, position - thickness * .6, road - size * .9, thickness * 1.2, size * .56);
        rect(context, '#fffde8', position - thickness * .24, road - size * .86, Math.max(1, thickness * .48), size * .44);
        if (tall && scale > .16) {
          rect(context, theme.flare, position - thickness, road - size * .18, 2 * thickness, size * .055);
          glow(context, theme.flare + '77', position, road - size * .7, thickness * 4, size * .8);
        }
      }
    }

    gate(item, center, road, radius, scale) {
      const {context, height, theme} = this;
      const section = Math.round(item.distance / Race.zoneLength);
      const last = section === 3;
      const top = road - height * .46 * scale;
      const banner = height * .1 * scale;
      const line = Math.max(2, radius * .034);
      for (const side of [-1,1]) {
        const pillar = center + radius * side;
        rect(context, '#070625', pillar - line, top, line * 2, road - top);
        rect(context, theme.edge, pillar - line * .55, top + 2, line * 1.1, road - top);
      }
      rect(context, '#0e1134', center - radius - line, top, radius * 2 + 2 * line, banner);
      rect(context, theme.edge, center - radius - line, top, radius * 2 + 2 * line, line / 2);
      rect(context, theme.flare, center - radius, top + banner * .92, radius * 2, line / 3);
      if (scale > .15) {
        context.fillStyle = '#ffffff';
        context.font = `${Math.round(banner * .5)}px Press, monospace`;
        context.textAlign = 'center';
        context.fillText(last ? 'FINISH' : '0' + (section + 1) + ' ' + themes[section].name, center, top + .75 * banner, radius * 1.6);
      }
      for (let column = 0; column < 30; column++) {
        const left = center - radius + column * radius / 15;
        rect(context, column % 2 ? '#151331' : '#fffde8', left, road, radius / 15 + 1, line);
        rect(context, column % 2 ? '#fffde8' : '#151331', left, road - line, radius / 15 + 1, line);
      }
    }

    debris(item, race, center, road, radius, scale) {
      const {context, height} = this;
      const big = noise(item.index + 3);
      const size = radius * (.09 + .66 * big ** 2);
      const drift = Math.sin(race.time * .6 + item.index) * .028;
      const rise = race.zone === 1 ? -.04 : noise(item.index + 24) * .87 - .18 + drift;
      const base = road - scale * rise * height;
      if (size < 2) return;
      context.save();
      context.translate(Math.round(center), Math.round(base));
      context.rotate(item.index * 3.71 + (race.zone === 1 ? 0 : race.time * .09));
      context.drawImage(this.rocks[race.zone + 3], -size / 2, -size / 2, size, size);
      context.restore();
    }

    rock(race, center, road, radius) {
      const {context} = this;
      const size = radius * .292;
      const lift = size * (.09 + Math.sin(race.time * 3 + radius * .008) * .034);
      ellipse(context, '#07051fcf', center, road, size * .6, size * .115);
      glow(context, '#ff291cba', center, road, size * .9, size * .16);
      rect(context, '#ff5439', center - size * .41, road - 2, size * .82, Math.max(1, size * .028));
      context.drawImage(this.rocks[race.zone], center - size * .5, road - size - lift, size, size);
    }

    coin(race, center, road, radius) {
      const {context} = this;
      const size = radius * .325;
      const base = road - size * (.1 + .04 * Math.sin(race.time * 3.5));
      glow(context, '#ffae2e80', center, road, size * .65, size * .12);
      glow(context, '#ffa11c50', center, base - size / 2, size * .7, size * .7);
      context.drawImage(this.ring, center - size / 2, base - size, size, size);
      const shine = Math.sin(race.time * 6) * .6;
      if (shine > 0) {
        const length = Math.max(1, size * .38 * shine);
        rect(context, '#fffdee', center + size * .32 - length / 2, base - size * .81, length, 2);
        rect(context, '#fffdee', center + size * .32, base - size * .81 - length / 2, 2, length);
      }
    }

    bike(image, center, road, scale, lean, race, player) {
      const {context, height, half} = this;
      const size = Math.min(height * .263, half * .52) * scale;
      const width = size * .552;
      ellipse(context, '#03041ccf', center, road, width * .58, size * .075);
      glow(context, '#2283ffbb', center, road, width, size * .16);
      context.save();
      context.translate(Math.round(center), Math.round(road));
      context.rotate(clamp(lean, -1.2, 1.2) * .259);
      if (player && race.shield) {
        const shimmer = this.reduced ? 1 : .8 + .2 * Math.sin(race.time * 5);
        context.strokeStyle = `rgba(100,247,255,${shimmer})`;
        context.lineWidth = 1.5;
        ellipse(context, '#38ebff1e', 0, -size * .47, width * .79, size * .59);
        context.stroke();
      }
      const flicker = !this.reduced && player && race.invincible > .22 && Math.floor(race.invincible * 10) % 2;
      if (flicker) context.globalAlpha = .52;
      context.drawImage(image, -width / 2, -size, width, size);
      if (player && race.speed > 0) {
        const roll = race.distance * .23 % 1;
        for (let tread = 0; tread < 3; tread++) {
          const phase = (tread + roll) / 3;
          rect(context, '#25335999', -width * .12, -size * (.025 + phase * .15), width * .24, 1);
        }
      }
      glow(context, '#ff3439b0', 0, -size * .515, width * .42, size * .09);
      if (player && race.speed > 6) {
        for (const side of [-1, 1]) {
          const position = side * width * .294;
          const tip = -size * .244;
          const length = size * (race.boosting ? .47 : .09) * (.8 + .28 * Math.sin(race.time * 47));
          glow(context, '#2cefffdf', position, tip + length * .34, width * .19, length * .83);
          for (let part = 0; part < 5; part++) {
            const thickness = width * .075 * (5 - part) / 5;
            rect(context, part < 2 ? '#ecffff' : part < 4 ? '#53edff' : '#0d7aff', position - thickness / 2, tip + length * part / 5, thickness, length * .21 + 1);
          }
        }
      }
      context.restore();
    }

    handlebars(race) {
      const {context, width, height} = this;
      const cockpitWidth = Math.max(Math.min(width * 1.08, height * 1.98), Math.min(width * 1.26, height * .86));
      const cockpitHeight = cockpitWidth * .183;
      context.save();
      context.translate(width / 2 + race.steering * width * .015, height + cockpitHeight * .065);
      context.rotate(race.lean * .045);
      context.drawImage(this.cockpit, -cockpitWidth / 2, -cockpitHeight, cockpitWidth, cockpitHeight);
      if (race.boosting || race.shield) glow(context, '#24dfff99', 0, -cockpitHeight * .66, cockpitHeight * .86, cockpitHeight * .58);
      context.restore();
    }

    effects(race, seconds, player) {
      const {context, width, height, horizon} = this;
      if (race.boosting && !this.reduced) {
        for (let index = 0; index < 36; index++) {
          const progress = (noise(index) + race.time * (1.7 + noise(82 + index))) % 1;
          const side = index % 2 ? 1 : -1;
          const horizontal = (progress * .23 + .29) * width * side;
          const vertical = (noise(index + 16) - .5) * height * (progress + .55);
          context.beginPath();
          context.moveTo(width * .5 + horizontal, horizon + vertical);
          context.lineTo(width * .5 + horizontal * 1.21, horizon + vertical * 1.21);
          context.strokeStyle = index % 3 ? '#77f0ff83' : '#ffffffab';
          context.lineWidth = 1.5;
          context.stroke();
        }
      }
      for (const particle of this.burst) {
        particle.offset += particle.across * seconds;
        particle.height += particle.up * seconds;
        particle.life -= seconds;
        const size = Math.ceil(particle.life * 9);
        rect(context, particle.color, player.center + particle.offset, height * .76 + particle.height, size, size);
      }
      if (this.burst.length) this.burst = this.burst.filter(particle => particle.life > 0);
      this.flash = Math.max(0, this.flash - seconds);
      this.shake = Math.max(0, this.shake - seconds);
      if (this.flash > 0 && !this.reduced) {
        context.globalAlpha = this.flash;
        rect(context, this.flashColor, 0, 0, width, height);
        context.globalAlpha = 1;
      }
    }

    draw(race, seconds) {
      const {context, width, height, helmet} = this;
      this.horizon = Math.floor(height * (this.compact ? .435 : .472));
      const base = helmet ? .99 : this.compact ? .78 : this.touch ? .84 : .88;
      this.drop = (height * base - this.horizon) / (1 - farScale);
      this.half = Math.min(width * (this.compact ? .56 : .49), height * (helmet ? .88 : .766)) * (race.boosting && !this.reduced ? .97 : 1);
      this.camera = race.lateral * (helmet ? 1 : this.compact ? .51 : .63);
      this.bend = Race.bendAt(race.distance);
      this.curve = Race.bendAt(race.distance + 66) * (this.compact ? .82 : .99);
      this.turn = (this.compact ? -.42 : -.56) * Race.bendAt(race.distance + 210);
      this.theme = themes[race.zone];
      context.save();
      if (this.shake) {
        const vibration = this.shake * 17;
        context.translate(width / 2 + Math.cos(race.time * 97) * vibration, height / 2 + Math.sin(race.time * 112) * vibration);
        context.scale(1.035, 1.035);
        context.translate(-width / 2,-height / 2);
      }
      this.sky(race);
      this.road(race);
      this.scenery(race);
      const player = this.project(0, race.lateral);
      if (helmet) this.handlebars(race);
      else this.bike(this.rider, player.center, player.road, 1, race.lean, race, true);
      this.effects(race, seconds, player);
      context.restore();
    }
  }

  window.RideRenderer = RideRenderer;
})();
