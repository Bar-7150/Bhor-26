export interface Point2D {
  x: number;
  y: number;
}

export type FlipCorner = 'bottom' | 'top';
export type FlipDirection = 'next' | 'prev';

export interface FoldGeometry {
  /** Reflected outer corner position P in spread coords (left page [-W, 0], right page [0, W]) */
  pointer: Point2D;
  /** Midpoint M on the fold crease line */
  midpoint: Point2D;
  /** Unit normal vector pointing from original corner toward P */
  normal: Point2D;
  /** Angle of normal in radians */
  angleRad: number;
  /** Polygon (in spread coords) for the unpeeled portion of the turning page */
  unpeeledPoly: Point2D[];
  /** Polygon (in spread coords) for the visible folded-over back face */
  foldedPoly: Point2D[];
  /** CSS rotation in degrees for the back face around its anchored outer corner */
  backRotationDeg: number;
  /** Crease line endpoints inside the turning page rect (for drop shadow / highlight) */
  creaseStart: Point2D;
  creaseEnd: Point2D;
  /** Normalized progress 0..1 */
  progress: number;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function clipPolygonHalfPlane(
  poly: Point2D[],
  origin: Point2D,
  normal: Point2D,
  keepPositive: boolean
): Point2D[] {
  if (poly.length === 0) return [];
  const sign = keepPositive ? 1 : -1;
  const evalPoint = (p: Point2D) => ((p.x - origin.x) * normal.x + (p.y - origin.y) * normal.y) * sign;

  const out: Point2D[] = [];
  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const fa = evalPoint(a);
    const fb = evalPoint(b);
    const aIn = fa >= -1e-4;
    const bIn = fb >= -1e-4;

    if (aIn) out.push(a);
    if (aIn !== bIn) {
      const denom = fa - fb;
      if (Math.abs(denom) > 1e-6) {
        const t = clamp(fa / denom, 0, 1);
        out.push({
          x: a.x + t * (b.x - a.x),
          y: a.y + t * (b.y - a.y),
        });
      }
    }
  }
  return out;
}

function reflectPoint(p: Point2D, origin: Point2D, normal: Point2D): Point2D {
  const dot = (p.x - origin.x) * normal.x + (p.y - origin.y) * normal.y;
  return {
    x: p.x - 2 * dot * normal.x,
    y: p.y - 2 * dot * normal.y,
  };
}

function clampToSpineConstraints(
  p: Point2D,
  width: number,
  height: number,
  corner: FlipCorner
): Point2D {
  const anchorSame = { x: 0, y: corner === 'bottom' ? height : 0 };
  const anchorOpp = { x: 0, y: corner === 'bottom' ? 0 : height };
  const maxSame = width;
  const maxOpp = Math.hypot(width, height);

  let x = p.x;
  let y = p.y;

  // Constraint 1: distance to same-side spine corner <= page width
  const dx1 = x - anchorSame.x;
  const dy1 = y - anchorSame.y;
  const dist1 = Math.hypot(dx1, dy1);
  if (dist1 > maxSame && dist1 > 1e-6) {
    const scale = maxSame / dist1;
    x = anchorSame.x + dx1 * scale;
    y = anchorSame.y + dy1 * scale;
  }

  // Constraint 2: distance to opposite spine corner <= page diagonal
  const dx2 = x - anchorOpp.x;
  const dy2 = y - anchorOpp.y;
  const dist2 = Math.hypot(dx2, dy2);
  if (dist2 > maxOpp && dist2 > 1e-6) {
    const scale = maxOpp / dist2;
    x = anchorOpp.x + dx2 * scale;
    y = anchorOpp.y + dy2 * scale;
  }

  return { x, y };
}

/**
 * Computes the animated trajectory point P along a natural curved page-peel arc
 * for progress t in [0, 1].
 */
export function getFlipArcPoint(
  progress: number,
  width: number,
  height: number,
  direction: FlipDirection,
  corner: FlipCorner
): Point2D {
  const t = clamp(progress, 0, 1);
  // Ease-in-out cubic for silky StPageFlip deceleration
  const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const baseY = corner === 'bottom' ? height : 0;
  const liftDir = corner === 'bottom' ? -1 : 1;
  // Gentle vertical lift mid-turn creates the authentic diagonal peel triangle
  const lift = Math.sin(eased * Math.PI) * height * 0.22 * liftDir;

  if (direction === 'next') {
    const raw = {
      x: width - eased * (2 * width),
      y: baseY + lift,
    };
    return clampToSpineConstraints(raw, width, height, corner);
  }

  const raw = {
    x: -width + eased * (2 * width),
    y: baseY + lift,
  };
  return clampToSpineConstraints(raw, width, height, corner);
}

/**
 * Computes exact perpendicular-bisector fold polygons and back-face rotation
 * in spread coordinates where spine is x = 0, left page is [-W, 0], right page is [0, W].
 */
export function computeFoldGeometry(
  rawPointer: Point2D,
  width: number,
  height: number,
  direction: FlipDirection,
  corner: FlipCorner
): FoldGeometry | null {
  const pointer = clampToSpineConstraints(rawPointer, width, height, corner);
  const startCorner: Point2D = {
    x: direction === 'next' ? width : -width,
    y: corner === 'bottom' ? height : 0,
  };

  const dx = pointer.x - startCorner.x;
  const dy = pointer.y - startCorner.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1.5) return null;

  const normal: Point2D = { x: dx / dist, y: dy / dist };
  const midpoint: Point2D = {
    x: (startCorner.x + pointer.x) * 0.5,
    y: (startCorner.y + pointer.y) * 0.5,
  };

  const pageRect: Point2D[] =
    direction === 'next'
      ? [
          { x: 0, y: 0 },
          { x: width, y: 0 },
          { x: width, y: height },
          { x: 0, y: height },
        ]
      : [
          { x: -width, y: 0 },
          { x: 0, y: 0 },
          { x: 0, y: height },
          { x: -width, y: height },
        ];

  // Unpeeled part stays on the starting side; peeled part reflects across the crease
  const unpeeledPoly = clipPolygonHalfPlane(pageRect, midpoint, normal, true);
  const peeledSourcePoly = clipPolygonHalfPlane(pageRect, midpoint, normal, false);
  const foldedPoly = peeledSourcePoly.map((pt) => reflectPoint(pt, midpoint, normal));

  const angleRad = Math.atan2(normal.y, normal.x);
  const backRotationDeg =
    direction === 'next'
      ? ((angleRad - Math.PI) * 2 * 180) / Math.PI
      : (angleRad * 2 * 180) / Math.PI;

  // Approximate crease segment from intersection points on pageRect
  const creasePoints = unpeeledPoly.filter((pt) => {
    const d = Math.abs((pt.x - midpoint.x) * normal.x + (pt.y - midpoint.y) * normal.y);
    return d < 0.75;
  });

  const creaseStart = creasePoints[0] ?? midpoint;
  const creaseEnd = creasePoints[creasePoints.length - 1] ?? midpoint;

  const progress = clamp(
    direction === 'next'
      ? (width - pointer.x) / (2 * width)
      : (pointer.x + width) / (2 * width),
    0,
    1
  );

  return {
    pointer,
    midpoint,
    normal,
    angleRad,
    unpeeledPoly,
    foldedPoly,
    backRotationDeg,
    creaseStart,
    creaseEnd,
    progress,
  };
}

export function polyToClipPath(
  poly: Point2D[],
  offsetX: number,
  offsetY: number,
  boxW: number,
  boxH: number
): string {
  if (poly.length < 3 || boxW <= 0 || boxH <= 0) {
    return 'polygon(0% 0%, 0% 0%, 0% 0%)';
  }
  const coords = poly
    .map((pt) => {
      const px = (((pt.x - offsetX) / boxW) * 100).toFixed(2);
      const py = (((pt.y - offsetY) / boxH) * 100).toFixed(2);
      return `${px}% ${py}%`;
    })
    .join(', ');
  return `polygon(${coords})`;
}
