/* Freehand drawing. A stroke is tied to the nearest word (or to the picture) and measured in that
   anchor's own unit, so a circle drawn around a word stays on it when the text size or the screen changes. */
import { change, list, newId } from "./marks.js";

const NS = "http://www.w3.org/2000/svg";

const path = (pts, a) => {
  const at = (i) => [a.x + (pts[i] / 100) * a.u, a.y + (pts[i + 1] / 100) * a.u];
  let [x, y] = at(0);
  let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
  if (pts.length === 2) return `${d}l.01 0`;
  for (let i = 2; i < pts.length; i += 2) {
    const [nx, ny] = at(i);
    d += `Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + nx) / 2).toFixed(1)} ${((y + ny) / 2).toFixed(1)}`;
    [x, y] = [nx, ny];
  }
  return `${d}L${x.toFixed(1)} ${y.toFixed(1)}`;
};

export class Ink {
  /* anchorAt(x, y) -> name of the anchor nearest a point; anchorBox(name) -> {x, y, u} inside the host */
  constructor(host, page, { anchorAt, anchorBox, onChange }) {
    Object.assign(this, { host, page, anchorAt, anchorBox, onChange, color: "1", width: 2.5, on: false });
    this.svg = document.createElementNS(NS, "svg");
    this.svg.setAttribute("class", "ink");
    this.svg.setAttribute("aria-hidden", "true");
    host.append(this.svg);
    this.watch = new ResizeObserver(() => this.draw());
    this.watch.observe(host);
    host.addEventListener("pointerdown", (e) => this.down(e));
    this.draw();
  }

  strokes() { return list(this.page).filter((m) => m.k === "ink"); }

  make(m, a) {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", path(m.pts, a));
    p.setAttribute("class", `pen pen-${m.c}`);
    p.setAttribute("stroke-width", m.w);
    p.dataset.id = m.id;
    return p;
  }

  draw() {
    this.svg.replaceChildren();
    for (const m of this.strokes()) {
      const a = this.anchorBox(m.at);
      if (a) this.svg.append(this.make(m, a));
    }
  }

  local(e) {
    const r = this.host.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  down(e) {
    if (!this.on || e.button !== 0 || !e.isPrimary || e.target.closest("button, a, textarea, input")) return;
    e.preventDefault();
    const pts = [this.local(e)];
    const live = document.createElementNS(NS, "path");
    live.setAttribute("class", `pen pen-${this.color}`);
    live.setAttribute("stroke-width", this.width);
    this.svg.append(live);
    const zero = { x: 0, y: 0, u: 100 };
    const show = () => live.setAttribute("d", path(pts.flat(), zero));
    show();
    const move = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      for (const c of ev.getCoalescedEvents?.() || [ev]) {
        const p = this.local(c);
        const q = pts[pts.length - 1];
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 2.5) pts.push(p);
      }
      show();
    };
    const end = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      live.remove();
      if (ev.type === "pointercancel") return;      // two fingers: the reader is scrolling
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const at = this.anchorAt((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2);
      const a = this.anchorBox(at);
      if (!a) return;
      const m = { id: newId(), k: "ink", at, c: this.color, w: this.width, pts: pts.flatMap(([x, y]) => [Math.round(((x - a.x) / a.u) * 100), Math.round(((y - a.y) / a.u) * 100)]) };
      const undo = change(this.page, [m]);
      this.onChange?.(undo);
      this.draw();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }

  /* id of the stroke under a point, if any */
  hit(x, y) {
    const pt = this.svg.createSVGPoint();
    pt.x = x; pt.y = y;
    for (const p of [...this.svg.children].reverse()) {
      const w = p.getAttribute("stroke-width");
      p.style.strokeWidth = 16;
      const yes = p.isPointInStroke(pt);
      p.style.strokeWidth = "";
      if (yes && w) return p.dataset.id;
    }
    return null;
  }

  destroy() { this.watch.disconnect(); }
}
