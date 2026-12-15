/**
 * 3D Studio Hardware Renderer
 * ---------------------------
 * Lightweight, zero-dependency 3D perspective & Phong-lit polygon engine
 * for rendering historical computing & AI hardware in real time.
 */

export class Scene3D {
  constructor(width, height, fov = 560) {
    this.width = width;
    this.height = height;
    this.fov = fov;
    this.cx = width < 900 ? width * 0.5 : width * 0.56;
    this.cy = width < 900 ? height * 0.42 : height * 0.48;
    this.faces = [];
    this.lines = [];
    this.points = [];
    this.rotX = 0.35;
    this.rotY = -0.45;
    this.camDist = 5.2;

    // Studio key light (normalized)
    this.lightDir = normalize({ x: -0.45, y: -0.75, z: -0.48 });
  }

  setCamera(rotX, rotY, camDist = 5.2) {
    this.rotX = rotX;
    this.rotY = rotY;
    this.camDist = camDist;
  }

  transform(v) {
    // Rotate Y then X
    const cosY = Math.cos(this.rotY);
    const sinY = Math.sin(this.rotY);
    const x1 = v.x * cosY - v.z * sinY;
    const z1 = v.x * sinY + v.z * cosY;

    const cosX = Math.cos(this.rotX);
    const sinX = Math.sin(this.rotX);
    const y2 = v.y * cosX - z1 * sinX;
    const z2 = v.y * sinX + z1 * cosX;

    return { x: x1, y: y2, z: z2 + this.camDist };
  }

  project(tv) {
    const z = Math.max(0.25, tv.z);
    const scale = this.fov / z;
    return {
      sx: this.cx + tv.x * scale,
      sy: this.cy + tv.y * scale,
      scale,
      z,
    };
  }

  pushFace(verts, baseRgb, alpha = 1, emissive = 0, stroke = null) {
    const tVerts = verts.map((v) => this.transform(v));
    const avgZ = tVerts.reduce((acc, v) => acc + v.z, 0) / tVerts.length;
    if (avgZ < 0.5) return;

    // Compute face normal in view space
    const a = {
      x: tVerts[1].x - tVerts[0].x,
      y: tVerts[1].y - tVerts[0].y,
      z: tVerts[1].z - tVerts[0].z,
    };
    const b = {
      x: tVerts[2].x - tVerts[0].x,
      y: tVerts[2].y - tVerts[0].y,
      z: tVerts[2].z - tVerts[0].z,
    };
    const n = normalize({
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x,
    });

    const diff = Math.max(0, -(n.x * this.lightDir.x + n.y * this.lightDir.y + n.z * this.lightDir.z));
    const rim = Math.pow(1 - Math.abs(n.z), 2) * 0.22;
    const shade = Math.min(1.25, 0.26 + diff * 0.78 + rim + emissive);

    const pVerts = tVerts.map((v) => this.project(v));
    this.faces.push({
      z: avgZ,
      pVerts,
      color: `rgba(${Math.min(255, Math.round(baseRgb[0] * shade))}, ${Math.min(
        255,
        Math.round(baseRgb[1] * shade)
      )}, ${Math.min(255, Math.round(baseRgb[2] * shade))}, ${alpha})`,
      stroke,
    });
  }

  pushLine(v1, v2, color, width = 1.5) {
    const t1 = this.transform(v1);
    const t2 = this.transform(v2);
    if (t1.z < 0.28 || t2.z < 0.28) return;
    const p1 = this.project(t1);
    const p2 = this.project(t2);
    this.faces.push({
      isLine: true,
      z: (t1.z + t2.z) * 0.5,
      p1,
      p2,
      color,
      width,
    });
  }

  pushGlowDot(v, radius, color) {
    const tv = this.transform(v);
    if (tv.z < 0.28) return;
    const pv = this.project(tv);
    this.faces.push({
      isDot: true,
      z: tv.z,
      pv,
      radius: Math.min(42, radius * (pv.scale / 120)),
      color,
    });
  }

  pushBox(cx, cy, cz, w, h, d, rgb, alpha = 1, emissive = 0, stroke = null) {
    const hw = w / 2;
    const hh = h / 2;
    const hd = d / 2;
    const v = [
      { x: cx - hw, y: cy - hh, z: cz - hd },
      { x: cx + hw, y: cy - hh, z: cz - hd },
      { x: cx + hw, y: cy + hh, z: cz - hd },
      { x: cx - hw, y: cy + hh, z: cz - hd },
      { x: cx - hw, y: cy - hh, z: cz + hd },
      { x: cx + hw, y: cy - hh, z: cz + hd },
      { x: cx + hw, y: cy + hh, z: cz + hd },
      { x: cx - hw, y: cy + hh, z: cz + hd },
    ];
    const quads = [
      [0, 1, 2, 3],
      [5, 4, 7, 6],
      [4, 0, 3, 7],
      [1, 5, 6, 2],
      [4, 5, 1, 0],
      [3, 2, 6, 7],
    ];
    for (const q of quads) {
      this.pushFace([v[q[0]], v[q[1]], v[q[2]], v[q[3]]], rgb, alpha, emissive, stroke);
    }
  }

  pushCylinder(cx, cy, cz, radius, height, segments, rgb, axis = 'y', angleOffset = 0, emissive = 0) {
    const hh = height / 2;
    const top = [];
    const bot = [];
    for (let i = 0; i < segments; i++) {
      const a = angleOffset + (i / segments) * Math.PI * 2;
      const c = Math.cos(a) * radius;
      const s = Math.sin(a) * radius;
      if (axis === 'y') {
        top.push({ x: cx + c, y: cy - hh, z: cz + s });
        bot.push({ x: cx + c, y: cy + hh, z: cz + s });
      } else {
        top.push({ x: cx + c, y: cy + s, z: cz - hh });
        bot.push({ x: cx + c, y: cy + s, z: cz + hh });
      }
    }
    this.pushFace(top, rgb, 1, emissive);
    this.pushFace([...bot].reverse(), rgb, 1, emissive);
    for (let i = 0; i < segments; i++) {
      const next = (i + 1) % segments;
      this.pushFace([top[i], top[next], bot[next], bot[i]], rgb, 1, emissive);
    }
  }

  pushGear(cx, cy, cz, radius, thickness, teeth, angle, rgb) {
    this.pushCylinder(cx, cy, cz, radius * 0.84, thickness, 16, rgb, 'z', angle, 0.05);
    for (let i = 0; i < teeth; i++) {
      const a = angle + (i / teeth) * Math.PI * 2;
      const tx = cx + Math.cos(a) * radius * 0.94;
      const ty = cy + Math.sin(a) * radius * 0.94;
      this.pushBox(tx, ty, cz, 0.14, 0.14, thickness * 0.95, rgb, 1, 0.06);
    }
    // Center axle
    this.pushCylinder(cx, cy, cz, radius * 0.22, thickness * 1.45, 10, [180, 185, 195], 'z', angle);
  }

  /**
   * Render a real photograph as an extruded 3D studio hardware slab
   * with perspective-subdivided texture mapping and studio specular sheen.
   */
  pushTexturedSlab(cx, cy, cz, w, h, depth, img, frameRgb = [42, 44, 52]) {
    // 3D extruded metallic chassis behind the photo
    this.pushBox(cx, cy, cz - depth * 0.5, w + 0.08, h + 0.08, depth, frameRgb, 1, 0.04, 'rgba(255,255,255,0.18)');

    if (!img || !img.complete || img.naturalWidth === 0) return;

    const cols = 6;
    const rows = 6;
    const hw = w / 2;
    const hh = h / 2;
    const zFront = cz + 0.008;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const u0 = c / cols;
        const u1 = (c + 1) / cols;
        const v0 = r / rows;
        const v1 = (r + 1) / rows;

        const x0 = cx - hw + u0 * w;
        const x1 = cx - hw + u1 * w;
        const y0 = cy - hh + v0 * h;
        const y1 = cy - hh + v1 * h;

        const p00 = this.project(this.transform({ x: x0, y: y0, z: zFront }));
        const p10 = this.project(this.transform({ x: x1, y: y0, z: zFront }));
        const p11 = this.project(this.transform({ x: x1, y: y1, z: zFront }));
        const p01 = this.project(this.transform({ x: x0, y: y1, z: zFront }));
        const avgZ = (p00.z + p10.z + p11.z + p01.z) * 0.25;

        const sx0 = u0 * img.naturalWidth;
        const sx1 = u1 * img.naturalWidth;
        const sy0 = v0 * img.naturalHeight;
        const sy1 = v1 * img.naturalHeight;

        this.faces.push({
          isTexTri: true,
          z: avgZ,
          img,
          tri: [p00, p10, p11],
          uv: [
            { x: sx0, y: sy0 },
            { x: sx1, y: sy0 },
            { x: sx1, y: sy1 },
          ],
        });
        this.faces.push({
          isTexTri: true,
          z: avgZ,
          img,
          tri: [p00, p11, p01],
          uv: [
            { x: sx0, y: sy0 },
            { x: sx1, y: sy1 },
            { x: sx0, y: sy1 },
          ],
        });
      }
    }
  }

  render(ctx) {
    this.faces.sort((a, b) => b.z - a.z);
    for (const item of this.faces) {
      if (item.isTexTri) {
        drawTexturedTriangle(ctx, item.img, item.tri, item.uv);
      } else if (item.isLine) {
        ctx.strokeStyle = item.color;
        ctx.lineWidth = item.width;
        ctx.beginPath();
        ctx.moveTo(item.p1.sx, item.p1.sy);
        ctx.lineTo(item.p2.sx, item.p2.sy);
        ctx.stroke();
      } else if (item.isDot) {
        ctx.save();
        ctx.fillStyle = item.color;
        ctx.shadowColor = item.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(item.pv.sx, item.pv.sy, Math.max(2, item.radius), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = item.color;
        ctx.beginPath();
        item.pVerts.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        });
        ctx.closePath();
        ctx.fill();
        if (item.stroke) {
          ctx.strokeStyle = item.stroke;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }
  }
}

function normalize(v) {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function drawTexturedTriangle(ctx, img, tri, uv) {
  const [p0, p1, p2] = tri;
  const [t0, t1, t2] = uv;

  // Backface cull
  const cross = (p1.sx - p0.sx) * (p2.sy - p0.sy) - (p1.sy - p0.sy) * (p2.sx - p0.sx);
  if (cross <= 0) return;

  const denom = t0.x * (t2.y - t1.y) - t1.x * t2.y + t2.x * t1.y + (t1.x - t2.x) * t0.y;
  if (Math.abs(denom) < 1e-4) return;

  const m11 = -(t0.y * (p2.sx - p1.sx) - t1.y * p2.sx + t2.y * p1.sx + (t1.y - t2.y) * p0.sx) / denom;
  const m12 = (t1.y * p2.sy + t0.y * (p1.sy - p2.sy) - t2.y * p1.sy + (t2.y - t1.y) * p0.sy) / denom;
  const m21 = (t0.x * (p2.sx - p1.sx) - t1.x * p2.sx + t2.x * p1.sx + (t1.x - t2.x) * p0.sx) / denom;
  const m22 = -(t1.x * p2.sy + t0.x * (p1.sy - p2.sy) - t2.x * p1.sy + (t2.x - t1.x) * p0.sy) / denom;
  const dx =
    (t0.x * (t2.y * p1.sx - t1.y * p2.sx) +
      t0.y * (t1.x * p2.sx - t2.x * p1.sx) +
      (t2.x * t1.y - t1.x * t2.y) * p0.sx) /
    denom;
  const dy =
    (t0.x * (t2.y * p1.sy - t1.y * p2.sy) +
      t0.y * (t1.x * p2.sy - t2.x * p1.sy) +
      (t2.x * t1.y - t1.x * t2.y) * p0.sy) /
    denom;

  // Slightly expand clip triangle from centroid to eliminate subpixel seams
  const cx = (p0.sx + p1.sx + p2.sx) / 3;
  const cy = (p0.sy + p1.sy + p2.sy) / 3;
  const expand = (p) => {
    const vx = p.sx - cx;
    const vy = p.sy - cy;
    const len = Math.hypot(vx, vy) || 1;
    return { x: p.sx + (vx / len) * 0.65, y: p.sy + (vy / len) * 0.65 };
  };
  const e0 = expand(p0);
  const e1 = expand(p1);
  const e2 = expand(p2);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(e0.x, e0.y);
  ctx.lineTo(e1.x, e1.y);
  ctx.lineTo(e2.x, e2.y);
  ctx.closePath();
  ctx.clip();

  ctx.transform(m11, m12, m21, m22, dx, dy);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}
