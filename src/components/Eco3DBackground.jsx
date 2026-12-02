import { useEffect, useRef } from 'react';

// Golden ratio icosahedron vertices & faces for true 3D projection
const PHI = (1 + Math.sqrt(5)) / 2;
const RAW_VERTS = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map(([x, y, z]) => {
  const len = Math.hypot(x, y, z);
  return [x / len, y / len, z / len];
});

const ICO_FACES = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
];

const CUBE_VERTS = [
  [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
  [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
];

const CUBE_EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

function rotatePoint([x, y, z], ax, ay, az) {
  // Rotate around X
  const cx = Math.cos(ax);
  const sx = Math.sin(ax);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;

  // Rotate around Y
  const cy = Math.cos(ay);
  const sy = Math.sin(ay);
  const x2 = x * cy + z1 * sy;
  const z2 = -x * sy + z1 * cy;

  // Rotate around Z
  const cz = Math.cos(az);
  const sz = Math.sin(az);
  const x3 = x2 * cz - y1 * sz;
  const y3 = x2 * sz + y1 * cz;

  return [x3, y3, z2];
}

function projectPoint([x, y, z], cx, cy, scale, fov = 4.2) {
  const factor = fov / (fov - z);
  return {
    x: cx + x * scale * factor,
    y: cy + y * scale * factor,
    z,
    factor,
  };
}

export default function Eco3DBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const miniCubes = Array.from({ length: 7 }, (_, i) => ({
      bx: (i % 2 === 0 ? 0.14 : 0.84) + ((i * 0.17) % 0.16) - 0.08,
      by: 0.18 + ((i * 0.13) % 0.68),
      size: 16 + (i % 3) * 8,
      speed: 0.4 + (i % 4) * 0.18,
      phase: i * 1.1,
    }));

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = rect ? rect.width : window.innerWidth;
      height = rect ? rect.height : 560;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handlePointerMove = (e) => {
      if (!width || !height) return;
      pointer.tx = (e.clientX / width - 0.5) * 2;
      pointer.ty = (e.clientY / height - 0.5) * 2;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let t = 0;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;

      const isMobile = width < 768;
      const centerX = isMobile ? width * 0.72 : width * 0.77;
      const centerY = isMobile ? height * 0.34 : height * 0.52;
      const mainScale = Math.min(width, height) * (isMobile ? 0.24 : 0.31);

      const ax = t * 0.35 + pointer.y * 0.35;
      const ay = t * 0.52 + pointer.x * 0.45;
      const az = t * 0.18;

      // 1. Dual 3D orbital rings (circular reuse aura)
      for (let r = 0; r < 2; r += 1) {
        const ringTiltX = r === 0 ? 1.12 + pointer.y * 0.2 : -0.95 + pointer.y * 0.15;
        const ringTiltY = r === 0 ? t * 0.35 : -t * 0.28;
        const radius = r === 0 ? 1.38 : 1.62;
        const steps = 64;

        ctx.beginPath();
        for (let i = 0; i <= steps; i += 1) {
          const theta = (i / steps) * Math.PI * 2;
          const pt = rotatePoint(
            [Math.cos(theta) * radius, Math.sin(theta) * radius, 0],
            ringTiltX,
            ringTiltY,
            r * 0.8
          );
          const proj = projectPoint(pt, centerX, centerY, mainScale);
          if (i === 0) ctx.moveTo(proj.x, proj.y);
          else ctx.lineTo(proj.x, proj.y);
        }
        ctx.strokeStyle =
          r === 0 ? 'rgba(21, 128, 61, 0.22)' : 'rgba(13, 148, 136, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Orbiting glowing node on each ring
        const orbAngle = t * (r === 0 ? 0.9 : -0.7) + r * 2.1;
        const orbPt = rotatePoint(
          [Math.cos(orbAngle) * radius, Math.sin(orbAngle) * radius, 0],
          ringTiltX,
          ringTiltY,
          r * 0.8
        );
        const orbProj = projectPoint(orbPt, centerX, centerY, mainScale);
        ctx.beginPath();
        ctx.arc(orbProj.x, orbProj.y, 4.5 * orbProj.factor, 0, Math.PI * 2);
        ctx.fillStyle = r === 0 ? 'rgba(34, 197, 94, 0.65)' : 'rgba(13, 148, 136, 0.55)';
        ctx.fill();
      }

      // 2. Main 3D Eco-Icosahedron (sorted faces back-to-front)
      const transformed = RAW_VERTS.map((v) => rotatePoint(v, ax, ay, az));
      const projected = transformed.map((v) => projectPoint(v, centerX, centerY, mainScale));

      const facesWithDepth = ICO_FACES.map((face) => {
        const zAvg =
          (transformed[face[0]][2] +
            transformed[face[1]][2] +
            transformed[face[2]][2]) /
          3;
        return { face, zAvg };
      }).sort((a, b) => a.zAvg - b.zAvg);

      for (const { face, zAvg } of facesWithDepth) {
        const p0 = projected[face[0]];
        const p1 = projected[face[1]];
        const p2 = projected[face[2]];

        const depthLight = Math.max(0, Math.min(1, (zAvg + 1) / 2));
        const fillAlpha = 0.03 + depthLight * 0.11;
        const strokeAlpha = 0.08 + depthLight * 0.22;

        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.closePath();
        ctx.fillStyle = `rgba(34, 197, 94, ${fillAlpha.toFixed(3)})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(21, 128, 61, ${strokeAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      // Glowing vertices on front half
      for (const p of projected) {
        if (p.z > -0.2) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.5 * p.factor, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(21, 128, 61, 0.35)';
          ctx.fill();
        }
      }

      // 3. Floating 3D wireframe mini-cubes
      for (const cube of miniCubes) {
        const cx = cube.bx * width + pointer.x * 16;
        const cy =
          cube.by * height +
          Math.sin(t * cube.speed + cube.phase) * 14 +
          pointer.y * 12;

        const cVerts = CUBE_VERTS.map((v) =>
          projectPoint(
            rotatePoint(
              v,
              t * cube.speed + cube.phase,
              t * cube.speed * 1.2 + cube.phase,
              cube.phase
            ),
            cx,
            cy,
            cube.size
          )
        );

        ctx.beginPath();
        for (const [i, j] of CUBE_EDGES) {
          ctx.moveTo(cVerts[i].x, cVerts[i].y);
          ctx.lineTo(cVerts[j].x, cVerts[j].y);
        }
        ctx.strokeStyle = 'rgba(21, 128, 61, 0.15)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      if (!prefersReducedMotion) {
        t += 0.012;
        animId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      if (animId) window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="eco-3d-canvas"
      aria-hidden="true"
    />
  );
}
