// Minimal tween helper — no external deps.

const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export class Tween {
  constructor({ duration, from, to, onUpdate, onComplete, easing }) {
    this.duration = Math.max(0.001, duration);
    this.from = { ...from };
    this.to = { ...to };
    this.onUpdate = onUpdate;
    this.onComplete = onComplete;
    this.easing = easing || easeInOutCubic;
    this.elapsed = 0;
    this.done = false;
  }
  update(dt) {
    if (this.done) return;
    this.elapsed += dt;
    const t = Math.min(this.elapsed / this.duration, 1);
    const e = this.easing(t);
    const v = {};
    for (const k of Object.keys(this.from)) {
      v[k] = this.from[k] + (this.to[k] - this.from[k]) * e;
    }
    this.onUpdate?.(v);
    if (t >= 1) {
      this.done = true;
      this.onComplete?.();
    }
  }
}

export class TweenManager {
  constructor() {
    this.list = [];
  }
  add(t) {
    this.list.push(t);
    return t;
  }
  update(dt) {
    for (const t of this.list) t.update(dt);
    this.list = this.list.filter((t) => !t.done);
  }
  cancelMatching(predicate) {
    this.list.forEach((t) => {
      if (predicate(t)) t.done = true;
    });
    this.list = this.list.filter((t) => !t.done);
  }
}

export function tweenObject(target, propsFrom, propsTo, duration, manager, onComplete, tag) {
  manager.cancelMatching((t) => t.tag === tag);
  const tw = new Tween({
    duration,
    from: propsFrom,
    to: propsTo,
    onUpdate: (v) => {
      for (const k of Object.keys(v)) target[k] = v[k];
    },
    onComplete,
  });
  tw.tag = tag;
  manager.add(tw);
  return tw;
}
