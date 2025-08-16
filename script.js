


// ------------------------------------------------------------------------------------------ //
class Col {
  constructor(h, s, l, a) {
    this.h = h;
    this.s = s;
    this.l = l;
    this.a = a;
  }
  toString() {
    return `hsla(${this.h},${this.s}%,${this.l}%,${this.a})`;
  }
}

// ------------------------------------------------------------------------------------------ //
class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.smoothness = 5;
  }
  focus(dt, ent) {
    if (ent instanceof Ent) {
      this.x += (ent.x - canvas.width / 2 + ent.w / 2 - this.x) * dt * this.smoothness;
      this.y += (ent.y - canvas.height / 2 + ent.h / 2 - this.y) * dt * this.smoothness;
    }
  }
}

// ------------------------------------------------------------------------------------------ //
class Loopable {
  constructor() {
    this.dead = false;
  }
  die() {
    this.dead = true;
  }
  loop(dt) {}
}

class Looper {
  constructor() {
    this.elements = [];
  }
  add(ele) {
    if (ele instanceof Loopable) {
      this.elements.push(ele);
    }
  }
  loop(dt) {
    for (let i = this.elements.length - 1; i >= 0; i--) {
      const e = this.elements[i];
      e.loop(dt);
      if (e.dead) this.elements.splice(i, 1);
    }
  }
}

// ------------------------------------------------------------------------------------------ //
class Ent extends Loopable {
  constructor(x, y, w, h, c) {
    super();
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.c = c;
  }
  draw(dt) {
    c.fillStyle = this.c.toString();
    c.strokeStyle = this.c.toString();
    c.shadowColor = this.c.toString();
    c.lineWidth = 2;
    c.shadowBlur = 10;
    c.strokeRect(this.x, this.y, this.w, this.h);
    c.shadowBlur = 0;
  }
  loop(dt) {
    this.draw(dt);
  }
}

// ------------------------------------------------------------------------------------------ //
class Player extends Ent {
  constructor(x, y) {
    super(x, y, 24, 24, new Col(0, 100, 50, 1));
    this.vx = 0;
    this.vy = 0;
    this.vm = 5_000;
    this.acc = 1_000;
    this.dec = this.acc * 2;
    this.g = 2_000;
    this.jumpPower = 125_000;
    this.jump = false;
  }
  move(dt) {
    if (keys['r']) {
      this.vx = 0;
      this.vy = 0;
      this.x = 0;
      this.y = -240;
    }
    if (keys['ArrowRight'] || keys['d']) {
      this.vx += this.acc * dt;
      if (this.vx > this.vm) this.vx = this.vm;
    } else {
      if (this.vx > 0) {
        this.vx -= this.dec * dt;
        if (this.vx < 0) this.vx = 0;
      }
    }
    if (keys['ArrowLeft'] || keys['a']) {
      this.vx -= this.acc * dt;
      if (this.vx < -this.vm) this.vx = -this.vm;
    } else {
      if (this.vx < 0) {
        this.vx += this.dec * dt;
        if (this.vx > 0) this.vx = 0;
      }
    }
    if ((keys['z'] || keys['w'] || keys['ArrowUp']) && this.jump) {
      this.jump = false;
      this.vy -= this.jumpPower * dt;
    }
    this.x += this.vx * dt;
    this.vy += this.g * dt;
    this.y += this.vy * dt;
    if (this.vy > 0) {
      game.platLooper.elements.forEach(plat => {
        if (touching(this, plat)) {
          if (this.y + this.h > plat.y) {
            this.vy = 0;
            this.y = plat.y - this.h;
            this.jump = true;
            if (plat instanceof Plat) {
              if (!plat.touched) {
                game.ui.forms++;
                plat.touched = true;
              }
            }
          }
        }
      });
    }
  }
  loop(dt) {
    this.c.h += 10 * dt;
    this.move(dt);
    this.draw(dt);
  }
}

// ------------------------------------------------------------------------------------------ //
class Plat extends Ent {
  constructor(x, y, w, h) {
    super(x, y, w, h, new Col(0, 100, 100, 1));
    this.touched = false;
  }
  loop(dt) {
    if (this.touched) {
      this.c.l = 50;
      this.c.h += 100 * dt;
    }
    if (this.y > game.player.y - canvas.height && this.y < game.player.y + canvas.height) {
      this.draw(dt);
    }
  }
}

// ------------------------------------------------------------------------------------------ //
class Base extends Ent {
  constructor() {
    super(0, 0, 1000, 12, new Col(0, 100, 100, 1));
  }
}

// ------------------------------------------------------------------------------------------ //
class UI {
  constructor() {
    this.score = 0;
    this.timer = 0;
    this.padding = 10;
    this.forms = 0;
  }
  loop(dt) {
    this.timer += dt;
    c.font = '24px monospace';
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.fillStyle = 'white';
    c.shadowColor = 'white';
    c.shadowBlur = 10;
    c.fillText('[r] to restart', 0 - game.camera.x, -100 - game.camera.y);
    c.fillText(`time wasted: ${Math.round(this.timer)}s`, this.padding, this.padding);
    c.fillText(`platforms: ${this.forms}`, this.padding, this.padding * 2 + 24);
    c.shadowBlur = 0;
  }
}

// ------------------------------------------------------------------------------------------ //
class Game {
  constructor() {
    this.camera = new Camera();
    this.player = new Player(0, -240);
    this.platLooper = new Looper();
    this.partLooper = new Looper();
    this.ui = new UI();
    // base platform
    this.platLooper.add(new Base());
    // other platforms
    const ySpace = 250;
    const platWidth = 140;
    for (let i = 1; i <= 999; i++) {
      this.platLooper.add(new Plat(
        randint(0, 1000 - platWidth),
        -ySpace * i,
        platWidth,
        12
      ));
    }
  }
  loop(dt) {
    c.fillStyle = 'black';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.globalCompositeOperation = 'lighter';
    c.save();
    c.translate(-this.camera.x, -this.camera.y);
    this.camera.focus(dt, this.player);
    this.player.loop(dt);
    this.platLooper.loop(dt);
    this.partLooper.loop(dt);
    c.restore();
    this.ui.loop(dt);
    c.globalCompositeOperation = 'source-over';
  }
}

// ------------------------------------------------------------------------------------------ //
const randint = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randele = elements => elements[randint(0, elements.length - 1)];
const touching = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const canvas = document.querySelector('canvas');
const c = canvas.getContext('2d');
const keys = [];
canvas.width = innerWidth;
canvas.height = innerHeight;
const game = new Game();
let last = 0;
const loop = now => {
  let dt = (now - last) / 1000;
  // console.log(1 / dt);
  dt = Math.min(dt, 50 / 1000); // clamp for tab in and out
  last = now;
  game.loop(dt);
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);
addEventListener('resize', () => {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
});
addEventListener('keydown', e => keys[e.key] = true);
addEventListener('keyup', e => keys[e.key] = false);