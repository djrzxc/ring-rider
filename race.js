(() => {
  const zoneLength = 1800;
  const finishLine = zoneLength * 3;
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const lanes = [-.72, -.36, 0, .36, .72];
  const lineups = [-.42, .49, -.72, .14, .66];
  const cruise = [65, 74, 82, 90, 98];

  function makeCourse() {
    const objects = [];
    let seed = 48271;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const place = (kind, distance, lateral) => objects.push({kind, distance, lateral});
    for (let zone = 0; zone < 3; zone++) {
      const start = zoneLength * zone;
      let path = 2;
      for (let index = 0; index < 10 + zone * 2; index++) {
        const distance = start + 115 + index * (1610 / (9 + zone * 2));
        if (index) {
          const direction = random() > .5 ? 1 : -1;
          path = clamp(path + direction * (random() > .74 ? 2 : 1), 0, 4);
          if (index === 1 && !zone) path = 3;
        }
        const options = lanes.map((_, lane) => lane).filter(lane => lane !== path);
        place('ring', distance, lanes[path]);
        if (index === 0 && zone === 0) {
          place('ring', distance + 42, 0);
          place('ring', distance + 84, 0);
          continue;
        }
        const firstRock = index === 1 && !zone ? 2 : options[Math.floor(random() * options.length)];
        place('rock', distance + 1, lanes[firstRock]);
        if ((index + zone) % 3 === 2 || zone === 2 && !(index % 2)) {
          const other = options.filter(lane => Math.abs(lane - firstRock) >= 2);
          place('rock', distance + 1, lanes[other[Math.floor(random() * other.length)]]);
        } else if (index % 3 === 0) {
          place('ring', distance + 38, lanes[path]);
        }
      }
      place('gate', start + zoneLength, 0);
    }
    return objects.sort((first, second) => first.distance - second.distance);
  }

  function bendAt(distance) {
    return Math.sin(distance / 162) * .64 + Math.sin(distance / 318) * .32 - Math.sin(distance / 84) * .21;
  }

  class Race {
    static zoneLength = zoneLength;
    static lengthMeters = finishLine;
    static bendAt = bendAt;
    static zones = ['土星环', '火星峡谷', '海王星冰原'];

    constructor(onEvent) {
      this.event = onEvent;
      this.distance = 0;
      this.time = 0;
      this.speed = 0;
      this.lateral = 0;
      this.steering = 0;
      this.lean = 0;
      this.energy = .7;
      this.boosting = false;
      this.cooling = false;
      this.drafting = false;
      this.shield = false;
      this.rings = 0;
      this.invincible = 0;
      this.zone = 0;
      this.hits = 0;
      this.bonus = 0;
      this.rank = 6;
      this.finished = false;
      this.objects = makeCourse();
      this.rivals = lineups.map((lateral, index) => ({
        kind: 'rival', index, lateral, distance: 14 + index * 14,
        cruise: cruise[index], speed: 0, lean: 0, passed: false,
        nextChoice: 1.5 + index * .3, target: lateral
      }));
    }

    get score() {
      return Math.max(0, Math.floor(this.distance * 2) + this.bonus + this.rings * 250 - this.hits * 100);
    }

    moveRivals(seconds) {
      let rank = 1;
      let drafting = false;
      for (const rival of this.rivals) {
        const gap = rival.distance - this.distance;
        const surge = 4.8 * Math.sin(this.time * .72 + rival.index * 1.76);
        const chase = Math.min(1, (finishLine - this.distance) / 1150);
        const adjustment = clamp(-gap * .15, -16, 16) * chase;
        const targetSpeed = rival.cruise + surge + adjustment;
        rival.speed += clamp(targetSpeed - rival.speed, -13 * seconds, 48 * seconds);
        rival.distance += seconds * rival.speed;

        if (this.time >= rival.nextChoice) {
          rival.nextChoice = this.time + .38;
          const ahead = this.objects.filter(item => item.kind === 'rock' && item.distance > rival.distance - 2 && item.distance < rival.distance + 95);
          const preference = .6 * Math.sin(rival.index * 2.3 + this.time * .56);
          let best = Infinity;
          for (const lane of lanes) {
            let cost = Math.abs(preference - lane) + Math.abs(rival.lateral - lane) * .52;
            if (ahead.some(item => Math.abs(item.lateral - lane) < .25)) cost += 8;
            if (this.rivals.some(other => other !== rival && Math.abs(other.distance - rival.distance) < 18 && Math.abs(other.target - lane) < .26)) cost += 3;
            if (Math.abs(gap) < 16 && Math.abs(this.lateral - lane) < .18) cost += 1;
            if (best > cost) {
              best = cost;
              rival.target = lane;
            }
          }
        }
        const move = clamp((rival.target - rival.lateral) * 3, -1.1, 1.1);
        rival.lateral += move * seconds;
        rival.lean += (move - rival.lean) * seconds * 6;
        const nextGap = rival.distance - this.distance;
        if (nextGap > 0) rank++;
        if (nextGap > 3 && nextGap < 49 && Math.abs(rival.lateral - this.lateral) < .21) drafting = true;
        if (!rival.passed && nextGap < 0) {
          rival.passed = true;
          this.bonus += 500;
          this.event('pass');
        }
      }
      this.rank = rank;
      if (drafting && !this.drafting && this.energy < .96 && !this.boosting) this.event('draft');
      this.drafting = drafting;
    }

    impact(rail) {
      if (this.invincible > 0) return;
      this.invincible = 1.15;
      if (this.shield) {
        this.shield = false;
        this.event('protected');
        return;
      }
      this.speed *= rail ? .68 : .43;
      this.hits++;
      this.energy = Math.max(0, this.energy - .08);
      this.event(rail ? 'rail' : 'hit');
    }

    step(seconds, controls) {
      if (this.finished) return;
      this.time += seconds;
      this.invincible = Math.max(0, this.invincible - seconds);
      if (this.energy >= .18 || !controls.boost && this.energy > .035) this.cooling = false;
      const boost = controls.boost && !controls.brake && !this.cooling && this.energy > 0;
      if (boost && !this.boosting) this.event('boost');
      this.boosting = boost;
      const charge = this.drafting ? .205 : .038;
      this.energy = clamp(this.energy + seconds * (boost ? -.235 : charge), 0, 1);
      if (this.energy === 0) this.cooling = true;
      const target = controls.brake ? 30 : boost ? 112 : 73;
      const acceleration = boost ? 52 : 33;
      this.speed += clamp(target - this.speed, -(controls.brake ? 68 : 32) * seconds, acceleration * seconds);
      const previous = this.distance;
      this.distance = Math.min(finishLine, previous + this.speed * seconds);
      const bend = bendAt(this.distance);
      const aim = controls.aim;
      const turn = aim == null ? controls.turn : clamp((aim - this.lateral) * 4.8, -1, 1);
      this.steering += (turn - this.steering) * Math.min(1, seconds * 12);
      this.lateral += (this.steering * 1.56 - bend * this.speed * .00185) * seconds;
      this.lean += (this.steering + bend * .38 - this.lean) * Math.min(1, seconds * 8);
      if (Math.abs(this.lateral) > .94) {
        this.impact(true);
        this.steering = -.35 * Math.sign(this.lateral);
        this.lateral = Math.sign(this.lateral) * .87;
      }
      this.moveRivals(seconds);
      for (const item of this.objects) {
        if (item.distance <= previous || item.distance > this.distance) continue;
        const offset = Math.abs(this.lateral - item.lateral);
        if (item.kind === 'ring' && offset < .235) {
          item.taken = true;
          this.energy = Math.min(1, this.energy + .22);
          this.rings++;
          if (this.rings % 3 === 0) this.shield = true;
          this.event(this.rings % 3 ? 'pickup' : 'shield');
        }
        if (item.kind === 'rock') {
          if (offset < .188) {
            item.taken = true;
            this.impact(false);
          } else if (offset < .26) {
            this.bonus += 150;
            this.event('near');
          }
        }
      }
      const newZone = Math.min(2, Math.floor(this.distance / zoneLength));
      if (newZone !== this.zone) {
        this.zone = newZone;
        this.energy = Math.min(1, this.energy + .35);
        this.event('zone');
      }
      if (this.distance >= finishLine) {
        this.finished = true;
        this.bonus += (6 - this.rank) * 1000 + Math.max(0, 100 - Math.ceil(this.time)) * 100;
        this.event('finish');
      }
    }
  }

  window.Race = Race;
})();
