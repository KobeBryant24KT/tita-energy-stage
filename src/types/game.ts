export type ViewDirection = 'NE' | 'NW' | 'SW' | 'SE';

export type StairDirection = 'px' | 'nx' | 'pz' | 'nz';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface TileDef {
  id: string;
  x: number;
  y: number;
  z: number;
  kind?: 'normal' | 'start' | 'goal' | 'switch' | 'stair';
  stairDir?: StairDirection;
  switchId?: string;
  accentColor?: number;
}

export interface CrankMechanismDef {
  id: string;
  pivot: Vec3Tuple;
  initialRot: 0 | 1 | 2 | 3; // Multiples of +90 deg around Y axis
  tiles: TileDef[]; // Coordinates relative to pivot
  accentColor?: number;
}

export interface ElevatorGroupDef {
  id: string;
  switchId: string;
  offsetWhenActive: Vec3Tuple;
  tiles: TileDef[];
}

export interface DecorPropDef {
  type: 'pillar' | 'arch' | 'obelisk' | 'planter';
  x: number;
  y: number;
  z: number;
  height?: number;
  rotY?: number;
}

export interface LevelDef {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  hint: string;
  initialView: ViewDirection;
  palette: {
    skyTop: string;
    skyBottom: string;
    fogColor: string;
    stoneLight: number;
    stoneWarm: number;
    stoneTrim: number;
    accent: number;
  };
  staticTiles: TileDef[];
  cranks: CrankMechanismDef[];
  elevators: ElevatorGroupDef[];
  decor: DecorPropDef[];
}

export interface WorldTileNode {
  id: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  kind: NonNullable<TileDef['kind']>;
  stairDir?: StairDirection;
  switchId?: string;
  /** Group identifier: 'static' | `crank:${id}` | `elev:${id}` */
  groupKey: string;
  /** Original local offset for parenting meshes */
  localX: number;
  localY: number;
  localZ: number;
}

export interface GraphEdge {
  toId: string;
  type: 'physical' | 'optical';
  /** Midpoint world position on from-side and to-side for seamless illusion walk */
  seamFrom?: Vec3Tuple;
  seamTo?: Vec3Tuple;
}

export type GraphAdjacency = Map<string, GraphEdge[]>;

export interface GameProgress {
  unlockedLevel: number;
  bestSteps: Record<number, number>;
}
