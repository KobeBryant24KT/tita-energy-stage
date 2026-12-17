import { LevelDef } from '../types/game';

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    code: 'CHAPTER I',
    title: '初见视界',
    subtitle: '旋转黄铜轮盘，跨越视差之桥',
    hint: '点击或拖动中央的黄铜轮盘，将石桥旋转 90° 后，东北视角下远端高台会自动衔接。',
    initialView: 'NE',
    palette: {
      skyTop: '#BFD4E6',
      skyBottom: '#F2E6D8',
      fogColor: '#E5DFD7',
      stoneLight: 0xede6da,
      stoneWarm: 0xd9c2ad,
      stoneTrim: 0xc29e7e,
      accent: 0xd49a45,
    },
    staticTiles: [
      { id: 'l1-start', x: 0, y: 0, z: 0, kind: 'start' },
      { id: 'l1-s1', x: 1, y: 0, z: 0 },
      { id: 'l1-s2', x: 2, y: 0, z: 0 },

      // Elevated wing aligned with (2, 0, 3) along NE (1, 1, 1) * 2 -> (4, 2, 6)
      { id: 'l1-h1', x: 4, y: 2, z: 6 },
      { id: 'l1-h2', x: 4, y: 2, z: 5 },
      { id: 'l1-h3', x: 5, y: 2, z: 5 },
      { id: 'l1-goal', x: 6, y: 2, z: 5, kind: 'goal' },
    ],
    cranks: [
      {
        id: 'l1-crank-1',
        pivot: { x: 2, y: 0, z: 2 },
        initialRot: 0, // Runs along X: (1,0,2),(2,0,2),(3,0,2) -> rotate to 1 or 3 to connect Z
        tiles: [
          { id: 'l1-c1-a', x: -1, y: 0, z: 0 },
          { id: 'l1-c1-b', x: 0, y: 0, z: 0 },
          { id: 'l1-c1-c', x: 1, y: 0, z: 0 },
        ],
      },
    ],
    elevators: [],
    decor: [
      { type: 'pillar', x: 0, y: 0, z: 0, height: 3.5 },
      { type: 'pillar', x: 4, y: 2, z: 6, height: 4.5 },
      { type: 'obelisk', x: 6, y: 2, z: 4, height: 1.8 },
      { type: 'arch', x: 1, y: 0, z: 0, rotY: Math.PI / 2 },
    ],
  },

  {
    id: 2,
    code: 'CHAPTER II',
    title: '视差回廊',
    subtitle: '转动观察视角，令浮岛在空中合拢',
    hint: '按 A / ← 或拖拽空白天空切换至「西北视角 (NW)」，错位的双岛便会合为通路，再踩下金色机关升起终点。',
    initialView: 'NE',
    palette: {
      skyTop: '#A8C4DC',
      skyBottom: '#EBD7CB',
      fogColor: '#DDD5D2',
      stoneLight: 0xebe3da,
      stoneWarm: 0xd4b2a7,
      stoneTrim: 0xb0867c,
      accent: 0x3b8c9c,
    },
    staticTiles: [
      { id: 'l2-start', x: 0, y: 0, z: 0, kind: 'start' },
      { id: 'l2-a1', x: 0, y: 0, z: 1 },
      { id: 'l2-a2', x: 0, y: 0, z: 2 },

      // Aligned in NW (-1, 1, 1) from (0, 0, 2) step -X + 2*(-1,1,1) = (-3, 2, 4)
      { id: 'l2-b1', x: -3, y: 2, z: 4 },
      { id: 'l2-b2', x: -3, y: 2, z: 3 },
      { id: 'l2-sw1', x: -3, y: 2, z: 2, kind: 'switch', switchId: 'sw-l2' },
      { id: 'l2-b3', x: -4, y: 2, z: 2 },

      // Final wing at y=2
      { id: 'l2-f1', x: -4, y: 2, z: 0 },
      { id: 'l2-goal', x: -3, y: 2, z: 0, kind: 'goal' },
    ],
    cranks: [],
    elevators: [
      {
        id: 'l2-elev-1',
        switchId: 'sw-l2',
        offsetWhenActive: { x: 0, y: 2, z: 0 },
        tiles: [{ id: 'l2-e1', x: -4, y: 0, z: 1 }],
      },
    ],
    decor: [
      { type: 'pillar', x: 0, y: 0, z: 2, height: 3.5 },
      { type: 'pillar', x: -3, y: 2, z: 4, height: 4.5 },
      { type: 'pillar', x: -3, y: 2, z: 0, height: 4.5 },
      { type: 'arch', x: -3, y: 2, z: 3, rotY: 0 },
      { type: 'planter', x: -1, y: 0, z: 0 },
    ],
  },

  {
    id: 3,
    code: 'CHAPTER III',
    title: '双轴错位',
    subtitle: '机械与视角的双重交响',
    hint: '先旋转近处轮盘踩下机关使东侧神坛升起，再切换至「东南视角 (SE)」，最后旋转高台轮盘直达终点。',
    initialView: 'NE',
    palette: {
      skyTop: '#96B8CE',
      skyBottom: '#F0DEC4',
      fogColor: '#DED7CE',
      stoneLight: 0xefe7db,
      stoneWarm: 0xdcc5a1,
      stoneTrim: 0xb89669,
      accent: 0xc97b42,
    },
    staticTiles: [
      { id: 'l3-start', x: 0, y: 0, z: 0, kind: 'start' },
      { id: 'l3-a1', x: 1, y: 0, z: 0 },
      { id: 'l3-a2', x: 2, y: 0, z: 0 },
      { id: 'l3-sw1', x: 3, y: 0, z: 3, kind: 'switch', switchId: 'sw-l3' },

      // Goal Wing
      { id: 'l3-g1', x: 6, y: 2, z: -4 },
      { id: 'l3-goal', x: 5, y: 2, z: -4, kind: 'goal' },
    ],
    cranks: [
      {
        id: 'l3-crank-1',
        pivot: { x: 3, y: 0, z: 1 },
        initialRot: 1, // Starts along X: (2,0,1)..(4,0,1), rotate to 0/2 for Z: (3,0,0)..(3,0,2)
        tiles: [
          { id: 'l3-c1-a', x: 0, y: 0, z: -1 },
          { id: 'l3-c1-b', x: 0, y: 0, z: 0 },
          { id: 'l3-c1-c', x: 0, y: 0, z: 1 },
        ],
      },
      {
        id: 'l3-crank-2',
        pivot: { x: 6, y: 2, z: -2 },
        initialRot: 1, // Rotate to 0/2 to bridge (6,2,0) <-> (6,2,-4)
        tiles: [
          { id: 'l3-c2-a', x: 0, y: 0, z: -1 },
          { id: 'l3-c2-b', x: 0, y: 0, z: 0 },
          { id: 'l3-c2-c', x: 0, y: 0, z: 1 },
        ],
      },
    ],
    elevators: [
      {
        id: 'l3-elev-1',
        switchId: 'sw-l3',
        offsetWhenActive: { x: 0, y: 2, z: 0 },
        // When active at y=2: (6,2,1) aligns with (3,0,3) in SE (+1, -1)! (3,0,3)+(1,0,0)+2*(1,1,-1)=(6,2,1)
        tiles: [
          { id: 'l3-e1-a', x: 6, y: 0, z: 1 },
          { id: 'l3-e1-b', x: 6, y: 0, z: 0 },
        ],
      },
    ],
    decor: [
      { type: 'pillar', x: 0, y: 0, z: 0, height: 3.5 },
      { type: 'pillar', x: 3, y: 0, z: 3, height: 3.5 },
      { type: 'pillar', x: 5, y: 2, z: -4, height: 5.0 },
      { type: 'obelisk', x: 6, y: 2, z: -5, height: 2.0 },
    ],
  },

  {
    id: 4,
    code: 'CHAPTER IV',
    title: '潘洛斯阶梯',
    subtitle: '循着东北、西北、西南三重视界向上攀登',
    hint: '在东北视角跨上第一层 -> 旋转石桥 -> 切至「西北视角 (NW)」踩下机关 -> 切至「西南视角 (SW)」登顶。',
    initialView: 'NE',
    palette: {
      skyTop: '#8FA7C7',
      skyBottom: '#E7CFD6',
      fogColor: '#D6CBD4',
      stoneLight: 0xede6ea,
      stoneWarm: 0xc9b4c7,
      stoneTrim: 0x9b809b,
      accent: 0x628bc4,
    },
    staticTiles: [
      // Tier 0 (y=0)
      { id: 'l4-start', x: 0, y: 0, z: 0, kind: 'start' },
      { id: 'l4-t0-a', x: 1, y: 0, z: 0 },
      { id: 'l4-t0-b', x: 2, y: 0, z: 0 },
      { id: 'l4-t0-c', x: 2, y: 0, z: 1 },

      // Tier 1 (y=2), NE seam: (2,0,1) -> (4,2,4)
      { id: 'l4-t1-a', x: 4, y: 2, z: 4 },
      { id: 'l4-t1-b', x: 4, y: 2, z: 5 },
      { id: 'l4-t1-c', x: 0, y: 2, z: 5 },

      // Tier 2 (y=4), NW seam: (0,2,5) -> (-3,4,7)
      { id: 'l4-t2-a', x: -3, y: 4, z: 7 },
      { id: 'l4-t2-b', x: -3, y: 4, z: 6 },
      { id: 'l4-sw1', x: -3, y: 4, z: 5, kind: 'switch', switchId: 'sw-l4' },
      { id: 'l4-t2-c', x: -3, y: 4, z: 4 },

      // Tier 3 (y=6), SW seam: (-3,4,4) -> (-5,6,1)
      { id: 'l4-t3-a', x: -5, y: 6, z: 0 },
      { id: 'l4-goal', x: -4, y: 6, z: 0, kind: 'goal' },
    ],
    cranks: [
      {
        id: 'l4-crank-1',
        pivot: { x: 2, y: 2, z: 5 },
        initialRot: 1, // Rotate to 0/2 to span (1,2,5)..(3,2,5)
        tiles: [
          { id: 'l4-c1-a', x: -1, y: 0, z: 0 },
          { id: 'l4-c1-b', x: 0, y: 0, z: 0 },
          { id: 'l4-c1-c', x: 1, y: 0, z: 0 },
        ],
      },
    ],
    elevators: [
      {
        id: 'l4-elev-1',
        switchId: 'sw-l4',
        offsetWhenActive: { x: 0, y: 2, z: 0 },
        tiles: [{ id: 'l4-e1', x: -5, y: 4, z: 1 }],
      },
    ],
    decor: [
      { type: 'pillar', x: 0, y: 0, z: 0, height: 3.5 },
      { type: 'pillar', x: 4, y: 2, z: 4, height: 4.5 },
      { type: 'pillar', x: -3, y: 4, z: 7, height: 5.5 },
      { type: 'pillar', x: -4, y: 6, z: 0, height: 7.0 },
      { type: 'arch', x: 4, y: 2, z: 5, rotY: 0 },
    ],
  },

  {
    id: 5,
    code: 'CHAPTER V',
    title: '星象仪之谜',
    subtitle: '一柄直角拐桥，两段时空呼应',
    hint: '将 L 型拐桥转至朝向后方（0°）踩下第一枚机关；再将拐桥转至朝向前方（90°）踏上东桥踩下第二枚机关；最后切至「西北视角 (NW)」登上圣坛。',
    initialView: 'NE',
    palette: {
      skyTop: '#7EA8B8',
      skyBottom: '#E9DCCB',
      fogColor: '#D6D4CC',
      stoneLight: 0xede8dc,
      stoneWarm: 0xb9cfc8,
      stoneTrim: 0x7e9e97,
      accent: 0xd19438,
    },
    staticTiles: [
      { id: 'l5-start', x: 0, y: 0, z: 0, kind: 'start' },
      { id: 'l5-a1', x: 1, y: 0, z: 0 },

      // Branch 1 via L-crank rot=0 -> (2,0,-1) -> (2,0,-2)
      { id: 'l5-sw1', x: 2, y: 0, z: -2, kind: 'switch', switchId: 'sw-l5-a' },

      // Branch 2 via L-crank rot=1 -> (2,0,1) -> (2,0,2)
      { id: 'l5-b1', x: 2, y: 0, z: 2 },
    ],
    cranks: [
      {
        id: 'l5-crank-1',
        pivot: { x: 2, y: 0, z: 0 },
        initialRot: 2, // Start facing away: (2,0,0),(3,0,0),(2,0,1)
        tiles: [
          { id: 'l5-c1-center', x: 0, y: 0, z: 0 },
          { id: 'l5-c1-arm1', x: -1, y: 0, z: 0 },
          { id: 'l5-c1-arm2', x: 0, y: 0, z: -1 },
        ],
      },
    ],
    elevators: [
      {
        id: 'l5-elev-east',
        switchId: 'sw-l5-a',
        offsetWhenActive: { x: 0, y: -2, z: 0 },
        // Starts at y=4, lowers to y=2 so (4,2,5) aligns with (2,0,2) in NE
        tiles: [
          { id: 'l5-ee-1', x: 4, y: 4, z: 5 },
          { id: 'l5-ee-2', x: 4, y: 4, z: 4 },
          { id: 'l5-ee-3', x: 4, y: 4, z: 3 },
          { id: 'l5-sw2', x: 5, y: 4, z: 3, kind: 'switch', switchId: 'sw-l5-b' },
        ],
      },
      {
        id: 'l5-elev-goal',
        switchId: 'sw-l5-b',
        offsetWhenActive: { x: 0, y: 2, z: 0 },
        // Starts at y=2, rises to y=4 so (1,4,5) aligns with (4,2,3) in NW
        tiles: [
          { id: 'l5-eg-1', x: 1, y: 2, z: 5 },
          { id: 'l5-goal', x: 0, y: 2, z: 5, kind: 'goal' },
        ],
      },
    ],
    decor: [
      { type: 'pillar', x: 0, y: 0, z: 0, height: 3.5 },
      { type: 'pillar', x: 2, y: 0, z: -2, height: 3.5 },
      { type: 'pillar', x: 2, y: 0, z: 2, height: 3.5 },
      { type: 'obelisk', x: 1, y: 0, z: -1, height: 1.6 },
    ],
  },

  {
    id: 6,
    code: 'CHAPTER VI',
    title: '终极悖论',
    subtitle: '三重视角与双轴机关的浮空圣殿',
    hint: '① 东北视角旋转近处直桥踩下机关；② 切至「西北视角 (NW)」登上中央升台并旋转 L 型高桥（180°）；③ 切至「西南视角 (SW)」抵达至高王座。',
    initialView: 'NE',
    palette: {
      skyTop: '#6B7FA6',
      skyBottom: '#E8C5B0',
      fogColor: '#CFC1BC',
      stoneLight: 0xf1eae1,
      stoneWarm: 0xd9b39c,
      stoneTrim: 0x9c7468,
      accent: 0xe0a24b,
    },
    staticTiles: [
      { id: 'l6-start', x: 0, y: 0, z: 0, kind: 'start' },
      { id: 'l6-a1', x: 1, y: 0, z: 0 },
      { id: 'l6-a2', x: 2, y: 0, z: 0 },

      // East Terrace (y=2), NE seam: (2,0,3) -> (4,2,6)
      { id: 'l6-e1', x: 4, y: 2, z: 6 },
      { id: 'l6-e2', x: 4, y: 2, z: 5 },
      { id: 'l6-e3', x: 3, y: 2, z: 5 },
      { id: 'l6-sw1', x: 3, y: 2, z: 4, kind: 'switch', switchId: 'sw-l6' },

      // Crown Sanctuary (y=6), SW seam: (-1,4,3) -> (-3,6,0)
      { id: 'l6-c1', x: -3, y: 6, z: 0 },
      { id: 'l6-c2', x: -3, y: 6, z: -1 },
      { id: 'l6-goal', x: -2, y: 6, z: -1, kind: 'goal' },
    ],
    cranks: [
      {
        id: 'l6-crank-1',
        pivot: { x: 2, y: 0, z: 2 },
        initialRot: 0, // Rotate to 1/3 to bridge (2,0,0) -> (2,0,3)
        tiles: [
          { id: 'l6-c1-a', x: -1, y: 0, z: 0 },
          { id: 'l6-c1-b', x: 0, y: 0, z: 0 },
          { id: 'l6-c1-c', x: 1, y: 0, z: 0 },
        ],
      },
      {
        id: 'l6-crank-2',
        pivot: { x: 0, y: 4, z: 3 },
        initialRot: 0, // Starts as (0,4,3),(0,4,2),(1,4,3); rotate 180° (rot=2) -> (0,4,3),(0,4,4),(-1,4,3)
        tiles: [
          { id: 'l6-c2-center', x: 0, y: 0, z: 0 },
          { id: 'l6-c2-arm1', x: 0, y: 0, z: -1 },
          { id: 'l6-c2-arm2', x: 1, y: 0, z: 0 },
        ],
      },
    ],
    elevators: [
      {
        id: 'l6-elev-1',
        switchId: 'sw-l6',
        offsetWhenActive: { x: 0, y: 2, z: 0 },
        // Rises from y=2 to y=4 -> (0,4,6) aligns with (3,2,4) in NW!
        tiles: [
          { id: 'l6-el-1', x: 0, y: 2, z: 6 },
          { id: 'l6-el-2', x: 0, y: 2, z: 5 },
        ],
      },
    ],
    decor: [
      { type: 'pillar', x: 0, y: 0, z: 0, height: 3.5 },
      { type: 'pillar', x: 4, y: 2, z: 6, height: 4.5 },
      { type: 'pillar', x: -2, y: 6, z: -1, height: 7.5 },
      { type: 'arch', x: 4, y: 2, z: 5, rotY: 0 },
      { type: 'obelisk', x: -3, y: 6, z: -2, height: 2.2 },
    ],
  },
];
