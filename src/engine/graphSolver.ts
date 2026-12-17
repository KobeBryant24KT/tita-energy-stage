import {
  GraphAdjacency,
  LevelDef,
  StairDirection,
  Vec3Tuple,
  ViewDirection,
  WorldTileNode,
} from '../types/game';

export const VIEW_ORDER: ViewDirection[] = ['NE', 'NW', 'SW', 'SE'];

export const VIEW_LABELS: Record<ViewDirection, { short: string; name: string; azimuth: number }> = {
  NE: { short: 'NE', name: '东北视角', azimuth: Math.PI / 4 },
  NW: { short: 'NW', name: '西北视角', azimuth: -Math.PI / 4 },
  SW: { short: 'SW', name: '西南视角', azimuth: (-3 * Math.PI) / 4 },
  SE: { short: 'SE', name: '东南视角', azimuth: (3 * Math.PI) / 4 },
};

export function getViewSigns(view: ViewDirection): { sx: number; sz: number } {
  switch (view) {
    case 'NE':
      return { sx: 1, sz: 1 };
    case 'NW':
      return { sx: -1, sz: 1 };
    case 'SW':
      return { sx: -1, sz: -1 };
    case 'SE':
      return { sx: 1, sz: -1 };
  }
}

/**
 * Rotates a local offset (x, y, z) around +Y by rotSteps * 90 degrees
 * using Three.js right-handed rotation convention:
 * x' = x * cos(theta) + z * sin(theta)
 * z' = -x * sin(theta) + z * cos(theta)
 */
export function rotateOffsetY(x: number, y: number, z: number, rotSteps: number): Vec3Tuple {
  const step = ((rotSteps % 4) + 4) % 4;
  switch (step) {
    case 0:
      return { x, y, z };
    case 1:
      return { x: z, y, z: -x };
    case 2:
      return { x: -x, y, z: -z };
    case 3:
      return { x: -z, y, z: x };
    default:
      return { x, y, z };
  }
}

export function rotateStairDir(dir: StairDirection | undefined, rotSteps: number): StairDirection | undefined {
  if (!dir) return undefined;
  const order: StairDirection[] = ['px', 'nz', 'nx', 'pz']; // +90deg around +Y rotates +X -> -Z -> -X -> +Z
  const idx = order.indexOf(dir);
  if (idx === -1) return dir;
  const step = ((rotSteps % 4) + 4) % 4;
  return order[(idx + step) % 4];
}

export function getStairDelta(dir: StairDirection): { dx: number; dz: number } {
  switch (dir) {
    case 'px':
      return { dx: 1, dz: 0 };
    case 'nx':
      return { dx: -1, dz: 0 };
    case 'pz':
      return { dx: 0, dz: 1 };
    case 'nz':
      return { dx: 0, dz: -1 };
  }
}

/**
 * Computes exact world positions of all walkable tiles for the current state
 * of cranks and activated switches.
 */
export function buildWorldNodes(
  level: LevelDef,
  crankRots: Record<string, number>,
  activeSwitches: Record<string, boolean>,
): WorldTileNode[] {
  const nodes: WorldTileNode[] = [];

  for (const t of level.staticTiles) {
    nodes.push({
      id: t.id,
      worldX: t.x,
      worldY: t.y,
      worldZ: t.z,
      kind: t.kind ?? 'normal',
      stairDir: t.stairDir,
      switchId: t.switchId,
      groupKey: 'static',
      localX: t.x,
      localY: t.y,
      localZ: t.z,
    });
  }

  for (const crank of level.cranks) {
    const rot = crankRots[crank.id] ?? crank.initialRot;
    for (const t of crank.tiles) {
      const r = rotateOffsetY(t.x, t.y, t.z, rot);
      nodes.push({
        id: t.id,
        worldX: Math.round(crank.pivot.x + r.x),
        worldY: Math.round(crank.pivot.y + r.y),
        worldZ: Math.round(crank.pivot.z + r.z),
        kind: t.kind ?? 'normal',
        stairDir: rotateStairDir(t.stairDir, rot),
        switchId: t.switchId,
        groupKey: `crank:${crank.id}`,
        localX: t.x,
        localY: t.y,
        localZ: t.z,
      });
    }
  }

  for (const elev of level.elevators) {
    const isActive = Boolean(activeSwitches[elev.switchId]);
    const ox = isActive ? elev.offsetWhenActive.x : 0;
    const oy = isActive ? elev.offsetWhenActive.y : 0;
    const oz = isActive ? elev.offsetWhenActive.z : 0;
    for (const t of elev.tiles) {
      nodes.push({
        id: t.id,
        worldX: t.x + ox,
        worldY: t.y + oy,
        worldZ: t.z + oz,
        kind: t.kind ?? 'normal',
        stairDir: t.stairDir,
        switchId: t.switchId,
        groupKey: `elev:${elev.id}`,
        localX: t.x,
        localY: t.y,
        localZ: t.z,
      });
    }
  }

  return nodes;
}

/**
 * Checks whether two nodes can physically connect in 3D grid space.
 */
function arePhysicallyConnected(a: WorldTileNode, b: WorldTileNode): boolean {
  const dx = b.worldX - a.worldX;
  const dy = b.worldY - a.worldY;
  const dz = b.worldZ - a.worldZ;
  const manhattanHoriz = Math.abs(dx) + Math.abs(dz);

  // Flat to flat
  if (a.kind !== 'stair' && b.kind !== 'stair') {
    return dy === 0 && manhattanHoriz === 1;
  }

  // Stair to flat / stair
  if (a.kind === 'stair' && a.stairDir) {
    const sd = getStairDelta(a.stairDir);
    // High exit at (dx=sd.dx, dy=0, dz=sd.dz)
    if (dx === sd.dx && dz === sd.dz && dy === 0) return true;
    // Low entry at (dx=-sd.dx, dy=-1, dz=-sd.dz)
    if (dx === -sd.dx && dz === -sd.dz && dy === -1) return true;
  }

  if (b.kind === 'stair' && b.stairDir) {
    const sd = getStairDelta(b.stairDir);
    // a is at b's high exit -> a - b = (sd.dx, 0, sd.dz) -> b - a = (-sd.dx, 0, -sd.dz)
    if (dx === -sd.dx && dz === -sd.dz && dy === 0) return true;
    // a is at b's low entry -> a - b = (-sd.dx, -1, -sd.dz) -> b - a = (sd.dx, 1, sd.dz)
    if (dx === sd.dx && dz === sd.dz && dy === 1) return true;
  }

  return false;
}

/**
 * Builds the full movement graph (physical + optical-illusion connections)
 * for the current aligned isometric view.
 *
 * When `isViewAligned` is false (user is mid-orbit), only physical edges are active,
 * creating the authentic feeling of bridges snapping together only when aligned!
 */
export function buildMovementGraph(
  nodes: WorldTileNode[],
  view: ViewDirection,
  isViewAligned: boolean,
): { adjacency: GraphAdjacency; opticalPairs: Array<{ a: WorldTileNode; b: WorldTileNode }> } {
  const adjacency: GraphAdjacency = new Map();
  const opticalPairs: Array<{ a: WorldTileNode; b: WorldTileNode }> = [];

  for (const n of nodes) {
    adjacency.set(n.id, []);
  }

  const { sx, sz } = getViewSigns(view);

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i];
      const b = nodes[j];

      if (arePhysicallyConnected(a, b)) {
        adjacency.get(a.id)!.push({ toId: b.id, type: 'physical' });
        adjacency.get(b.id)!.push({ toId: a.id, type: 'physical' });
        continue;
      }

      if (!isViewAligned) continue;
      if (a.kind === 'stair' || b.kind === 'stair') continue;

      const dx = b.worldX - a.worldX;
      const dy = b.worldY - a.worldY;
      const dz = b.worldZ - a.worldZ;

      if (dy === 0) continue;

      // Project onto view ray (sx, 1, sz)
      const px = dx - dy * sx;
      const pz = dz - dy * sz;

      // Must be an adjacent cardinal step on the projected plane
      if (Math.abs(px) + Math.abs(pz) !== 1) continue;

      // Occlusion safety check:
      // The tile visually in front/down on screen (dot with (sx, 0, sz) > 0) must be closer to camera (dy > 0).
      const frontScore = px * sx + pz * sz;
      if (frontScore * dy <= 0) continue;

      // Also ensure neither tile is occluded by another block directly in front of its top face
      const seamOffsetFromA: Vec3Tuple = { x: px * 0.5, y: 0, z: pz * 0.5 };
      const seamOffsetFromB: Vec3Tuple = { x: -px * 0.5, y: 0, z: -pz * 0.5 };

      adjacency.get(a.id)!.push({
        toId: b.id,
        type: 'optical',
        seamFrom: {
          x: a.worldX + seamOffsetFromA.x,
          y: a.worldY + 0.5,
          z: a.worldZ + seamOffsetFromA.z,
        },
        seamTo: {
          x: b.worldX + seamOffsetFromB.x,
          y: b.worldY + 0.5,
          z: b.worldZ + seamOffsetFromB.z,
        },
      });
      adjacency.get(b.id)!.push({
        toId: a.id,
        type: 'optical',
        seamFrom: {
          x: b.worldX + seamOffsetFromB.x,
          y: b.worldY + 0.5,
          z: b.worldZ + seamOffsetFromB.z,
        },
        seamTo: {
          x: a.worldX + seamOffsetFromA.x,
          y: a.worldY + 0.5,
          z: a.worldZ + seamOffsetFromA.z,
        },
      });

      opticalPairs.push({ a, b });
    }
  }

  return { adjacency, opticalPairs };
}

export interface PathStep {
  node: WorldTileNode;
  edgeType: 'physical' | 'optical';
  seamFrom?: Vec3Tuple;
  seamTo?: Vec3Tuple;
}

/**
 * Shortest-path BFS from `startId` to `targetId`.
 */
export function findPathBFS(
  nodes: WorldTileNode[],
  adjacency: GraphAdjacency,
  startId: string,
  targetId: string,
): PathStep[] | null {
  if (startId === targetId) return [];

  const nodeMap = new Map<string, WorldTileNode>();
  for (const n of nodes) nodeMap.set(n.id, n);

  const visited = new Set<string>([startId]);
  const parent = new Map<string, { prevId: string; edgeType: 'physical' | 'optical'; seamFrom?: Vec3Tuple; seamTo?: Vec3Tuple }>();
  const queue: string[] = [startId];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr === targetId) {
      const path: PathStep[] = [];
      let trace = targetId;
      while (trace !== startId) {
        const p = parent.get(trace)!;
        path.push({
          node: nodeMap.get(trace)!,
          edgeType: p.edgeType,
          seamFrom: p.seamFrom,
          seamTo: p.seamTo,
        });
        trace = p.prevId;
      }
      path.reverse();
      return path;
    }

    const edges = adjacency.get(curr) ?? [];
    for (const edge of edges) {
      if (!visited.has(edge.toId)) {
        visited.add(edge.toId);
        parent.set(edge.toId, {
          prevId: curr,
          edgeType: edge.type,
          seamFrom: edge.seamFrom,
          seamTo: edge.seamTo,
        });
        queue.push(edge.toId);
      }
    }
  }

  return null;
}

/**
 * Returns all tile IDs currently reachable from `startId`.
 */
export function getReachableTileIds(adjacency: GraphAdjacency, startId: string): Set<string> {
  const visited = new Set<string>([startId]);
  const queue = [startId];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const edge of adjacency.get(curr) ?? []) {
      if (!visited.has(edge.toId)) {
        visited.add(edge.toId);
        queue.push(edge.toId);
      }
    }
  }
  return visited;
}
