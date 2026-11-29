// Everything Lullock shows, drawn on one canvas: a deepening night sky, twinkling stars
// that come out as the scene dims, and the mandala itself — six soft petals, each with
// its own small motif, turning slowly round a crescent moon. The breathing cue is one
// slow circle that grows as you breathe in and shrinks as you breathe out.
import {
  BREATHS,
  PETAL_COUNT,
  SKY_BOTTOM_END,
  SKY_BOTTOM_START,
  SKY_TOP_END,
  SKY_TOP_START,
} from './config.js';
import { PHASE_BREATHING, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE } from './world.js';
import { breathPhase } from './audio.js';

const WEDGE_GAP = 0.045;
const TWO_PI = Math.PI * 2;

/** Mix two rgb colours by `amount` (0 is the first, 1 the second). */
function mix(a, b, amount) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * amount),
    Math.round(a[1] + (b[1] - a[1]) * amount),
    Math.round(a[2] + (b[2] - a[2]) * amount),
  ];
}

function rgb(color, alpha = 1) {
  return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;
}

/** The mandala's geometry for a canvas of this size. */
function layout(width, height) {
  const radius = Math.min(width, height) * 0.3;
  return {
    cx: width / 2,
    cy: height * 0.5,
    radius,
    inner: radius * 0.34,
    ring: radius * 1.08,
  };
}

/** One petal's motif, drawn small at the wedge's middle. */
function drawMotif(context, motif, x, y, size, color) {
  context.save();
  context.translate(x, y);
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineWidth = Math.max(1.5, size * 0.07);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  if (motif === 'star') {
    context.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i * TWO_PI) / 5;
      const px = Math.cos(angle) * size;
      const py = Math.sin(angle) * size;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
      const inner = angle + Math.PI / 5;
      context.lineTo(Math.cos(inner) * size * 0.45, Math.sin(inner) * size * 0.45);
    }
    context.closePath();
    context.fill();
  } else if (motif === 'moon') {
    context.beginPath();
    context.arc(0, 0, size, Math.PI * 0.35, Math.PI * 1.65);
    context.arc(size * 0.45, -size * 0.2, size * 0.85, Math.PI * 1.5, Math.PI * 0.5, true);
    context.closePath();
    context.fill();
  } else if (motif === 'leaf') {
    context.beginPath();
    context.moveTo(0, -size);
    context.quadraticCurveTo(size * 0.9, -size * 0.2, 0, size);
    context.quadraticCurveTo(-size * 0.9, -size * 0.2, 0, -size);
    context.fill();
    context.beginPath();
    context.moveTo(0, -size * 0.7);
    context.lineTo(0, size * 0.7);
    context.strokeStyle = 'rgba(20, 24, 40, 0.5)';
    context.stroke();
  } else if (motif === 'wave') {
    context.beginPath();
    for (let i = 0; i <= 24; i += 1) {
      const px = -size + (i / 24) * size * 2;
      const py = Math.sin((i / 24) * Math.PI * 2) * size * 0.35;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.stroke();
    context.beginPath();
    for (let i = 0; i <= 24; i += 1) {
      const px = -size + (i / 24) * size * 2;
      const py = size * 0.45 + Math.sin((i / 24) * Math.PI * 2 + 1.2) * size * 0.3;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.stroke();
  } else if (motif === 'feather') {
    context.beginPath();
    context.ellipse(0, 0, size * 0.45, size, 0.5, 0, TWO_PI);
    context.fill();
    context.beginPath();
    context.moveTo(-size * 0.2, -size * 0.8);
    context.lineTo(size * 0.35, size * 0.9);
    context.strokeStyle = 'rgba(20, 24, 40, 0.45)';
    context.stroke();
  } else {
    // spiral
    context.beginPath();
    for (let i = 0; i <= 60; i += 1) {
      const t = (i / 60) * Math.PI * 3.2;
      const r = size * (i / 60);
      const px = Math.cos(t) * r;
      const py = Math.sin(t) * r;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.stroke();
  }
  context.restore();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  let stars = [];
  let starSeed = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { width, height };
  }

  function setStars(seed) {
    starSeed = seed;
    stars = [];
    let value = seed >>> 0;
    const next = () => {
      value = (value + 0x6d2b79f5) >>> 0;
      let v = value;
      v = Math.imul(v ^ (v >>> 15), v | 1);
      v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
      return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
    };
    for (let i = 0; i < 110; i += 1) {
      stars.push({
        x: next(),
        y: next() * 0.85,
        size: 0.6 + next() * 1.6,
        speed: 0.4 + next() * 1.2,
        phase: next() * TWO_PI,
      });
    }
  }

  function drawSky(width, height, dim) {
    const top = mix(SKY_TOP_START, SKY_TOP_END, dim);
    const bottom = mix(SKY_BOTTOM_START, SKY_BOTTOM_END, dim);
    const gradient = context.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, rgb(top));
    gradient.addColorStop(1, rgb(bottom));
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  }

  function drawStars(width, height, time, dim) {
    for (const star of stars) {
      const twinkle = 0.5 + 0.5 * Math.sin(time * star.speed + star.phase);
      const alpha = (0.25 + 0.55 * twinkle) * (0.55 + 0.45 * dim);
      context.fillStyle = `rgba(235, 238, 255, ${alpha.toFixed(3)})`;
      context.beginPath();
      context.arc(star.x * width, star.y * height, star.size, 0, TWO_PI);
      context.fill();
    }
  }

  function drawPetal(shape, angle, dim, isSelected, justSettled) {
    const { cx, cy, radius, inner } = shape;
    const half = Math.PI / PETAL_COUNT - WEDGE_GAP;
    const midRadius = (inner + radius) / 2;
    const midX = cx + Math.cos(angle) * midRadius;
    const midY = cy + Math.sin(angle) * midRadius;
    const alpha = 0.92 - dim * 0.35;
    context.save();
    context.globalAlpha = alpha;
    context.beginPath();
    context.arc(cx, cy, radius, angle - half, angle + half);
    context.arc(cx, cy, inner, angle + half, angle - half, true);
    context.closePath();
    context.fillStyle = shape.petalColor;
    context.fill();
    if (justSettled) {
      context.globalAlpha = alpha * (1 - shape.settleFlash);
      context.fillStyle = '#ffffff';
      context.fill();
    }
    context.globalAlpha = alpha;
    drawMotif(context, shape.motif, midX, midY, radius * 0.16, 'rgba(24, 28, 48, 0.55)');
    context.restore();
    if (isSelected) {
      context.save();
      context.beginPath();
      context.arc(cx, cy, radius + 6, angle - half, angle + half);
      context.arc(cx, cy, inner - 6, angle + half, angle - half, true);
      context.closePath();
      context.strokeStyle = 'rgba(240, 235, 255, 0.75)';
      context.lineWidth = 2;
      context.stroke();
      context.restore();
    }
  }

  function drawMandala(world, width, height, time) {
    const { cx, cy, radius, inner, ring } = layout(width, height);
    const dim = world.dim();
    context.save();
    context.beginPath();
    context.arc(cx, cy, ring, 0, TWO_PI);
    context.strokeStyle = `rgba(220, 224, 245, ${0.22 - dim * 0.08})`;
    context.lineWidth = 1;
    context.stroke();
    context.restore();
    for (const petal of world.state.petals) {
      const flash = world.state.justSettled === petal.index ? 1 - world.state.justSettledAge / 1.2 : 0;
      drawPetal(
        {
          cx, cy, radius, inner,
          petalColor: petal.color,
          motif: petal.motif,
          settleFlash: Math.max(0, flash),
        },
        world.drawnAngle(petal),
        dim,
        world.state.selected === petal.index && !petal.settled,
        world.state.justSettled === petal.index,
      );
    }
    // The crescent moon at the centre.
    context.save();
    context.beginPath();
    context.arc(cx, cy, inner * 0.62, Math.PI * 0.3, Math.PI * 1.7);
    context.arc(cx + inner * 0.28, cy - inner * 0.14, inner * 0.52, Math.PI * 1.55, Math.PI * 0.45, true);
    context.closePath();
    context.fillStyle = `rgba(244, 238, 214, ${0.95 - dim * 0.25})`;
    context.fill();
    context.restore();
  }

  function drawText(text, x, y, size, color, weight = 400) {
    context.save();
    context.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = color;
    context.fillText(text, x, y);
    context.restore();
  }

  function drawProgressDots(world, width, height) {
    const dim = world.dim();
    const dotGap = 22;
    const startX = width / 2 - ((PETAL_COUNT - 1) * dotGap) / 2;
    const y = height - 34;
    for (let i = 0; i < PETAL_COUNT; i += 1) {
      context.beginPath();
      context.arc(startX + i * dotGap, y, 4, 0, TWO_PI);
      context.fillStyle = i < world.state.placed
        ? `rgba(235, 230, 255, ${0.9 - dim * 0.3})`
        : `rgba(235, 230, 255, ${0.28 - dim * 0.1})`;
      context.fill();
    }
  }

  function drawTitle(world, width, height) {
    const dim = world.dim();
    drawText('Lullock', width / 2, height * 0.09, 54, `rgba(240, 236, 250, ${0.95 - dim * 0.2})`, 400);
    drawText('a bedtime puzzle that dims you to sleep', width / 2, height * 0.09 + 42, 17, `rgba(210, 214, 235, ${0.75 - dim * 0.15})`);
    drawText('Drag a petal round until it settles. Six petals, then breathe.', width / 2, height - 84, 16, 'rgba(205, 210, 232, 0.8)');
    drawText('Click a petal to choose it · arrow keys turn it gently · M mutes', width / 2, height - 58, 13, 'rgba(190, 196, 222, 0.55)');
    drawText('click or press Space to begin', width / 2, height - 118, 15, 'rgba(232, 230, 248, 0.85)');
  }

  function drawPlayHint(world, width, height) {
    const remaining = PETAL_COUNT - world.state.placed;
    const message = remaining === PETAL_COUNT
      ? 'Drag the glowing petal round until it settles into place'
      : remaining === 1
        ? 'One petal left — turn it gently into place'
        : `${remaining} petals still turning`;
    drawText(message, width / 2, height - 84, 16, 'rgba(205, 210, 232, 0.8)');
    drawText('drag to turn · click a petal to choose it · M mutes', width / 2, height - 58, 13, 'rgba(190, 196, 222, 0.55)');
  }

  function drawBreathing(world, width, height) {
    const { phase, inhaling } = breathPhase(world.state.breathTime);
    const dim = world.dim();
    const base = Math.min(width, height) * 0.2;
    const radius = base * (inhaling ? 0.75 + 0.45 * phase : 1.2 - 0.45 * phase);
    const cx = width / 2;
    const cy = height * 0.46;
    context.save();
    context.beginPath();
    context.arc(cx, cy, radius, 0, TWO_PI);
    context.fillStyle = `rgba(190, 200, 235, ${0.16 + 0.1 * (inhaling ? phase : 1 - phase)})`;
    context.fill();
    context.beginPath();
    context.arc(cx, cy, radius, 0, TWO_PI);
    context.strokeStyle = `rgba(235, 232, 250, ${0.8 - dim * 0.2})`;
    context.lineWidth = 1.5;
    context.stroke();
    context.restore();
    drawText(inhaling ? 'breathe in' : 'breathe out', cx, cy, 22, `rgba(240, 238, 252, ${0.9 - dim * 0.2})`);
    drawText(
      `breath ${Math.min(world.state.breathsDone + 1, BREATHS)} of ${BREATHS}`,
      cx,
      cy + radius + 42,
      15,
      'rgba(205, 210, 232, 0.7)',
    );
  }

  function drawNight(width, height) {
    drawText('good night', width / 2, height * 0.26, 52, 'rgba(240, 238, 252, 0.92)', 400);
    drawText('the mandala is whole. sleep well.', width / 2, height * 0.26 + 46, 17, 'rgba(210, 214, 235, 0.75)');
    drawText('press R or click to play again', width / 2, height * 0.26 + 92, 15, 'rgba(200, 206, 230, 0.65)');
  }

  /** Paint one frame of the session. */
  function draw(world) {
    const { width, height } = resize();
    const dim = world.dim();
    const time = world.state.time;
    drawSky(width, height, dim);
    drawStars(width, height, time, dim);
    const phase = world.state.phase;
    if (phase === PHASE_TITLE || phase === PHASE_PLAY) {
      drawMandala(world, width, height, time);
      drawProgressDots(world, width, height);
      if (phase === PHASE_TITLE) drawTitle(world, width, height);
      else drawPlayHint(world, width, height);
    } else if (phase === PHASE_BREATHING) {
      // The mandala steps aside: only the sky, the stars and the slow circle remain.
      drawBreathing(world, width, height);
    } else if (phase === PHASE_NIGHT) {
      drawMandala(world, width, height, time);
      drawNight(width, height);
    }
  }

  return { draw, setStars, layout, starSeed: () => starSeed };
}
