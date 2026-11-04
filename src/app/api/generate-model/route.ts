import { NextRequest, NextResponse } from 'next/server';
import { execFile } from 'child_process';
import path from 'path';
import fs from 'fs';
import { Document, NodeIO } from '@gltf-transform/core';
import Anthropic from '@anthropic-ai/sdk';

const OUTPUT_DIR = path.join(process.cwd(), 'public/assets/generated');

// ── Blender Detection ──
const BLENDER_PATHS = [
  'C:/Program Files/Blender Foundation/Blender 5.0/blender.exe',
  'C:/Program Files/Blender Foundation/Blender 4.2/blender.exe',
  'C:/Program Files/Blender Foundation/Blender 4.1/blender.exe',
  '/usr/bin/blender', '/usr/local/bin/blender',
  '/Applications/Blender.app/Contents/MacOS/Blender',
];

function findBlender(): string | null {
  for (const p of BLENDER_PATHS) {
    try { if (fs.existsSync(p)) return p; } catch {}
  }
  return null;
}

// ── Node.js Fallback: GLB Generation ──
function createBoxPositions(w: number, h: number, d: number): Float32Array {
  const x = w/2, y = h/2, z = d/2;
  return new Float32Array([
    -x,-y,z, x,-y,z, x,y,z, -x,-y,z, x,y,z, -x,y,z,
    x,-y,-z, -x,-y,-z, -x,y,-z, x,-y,-z, -x,y,-z, x,y,-z,
    -x,y,z, x,y,z, x,y,-z, -x,y,z, x,y,-z, -x,y,-z,
    -x,-y,-z, x,-y,-z, x,-y,z, -x,-y,-z, x,-y,z, -x,-y,z,
    x,-y,z, x,-y,-z, x,y,-z, x,-y,z, x,y,-z, x,y,z,
    -x,-y,-z, -x,-y,z, -x,y,z, -x,-y,-z, -x,y,z, -x,y,-z,
  ]);
}

function createCylPositions(r: number, h: number, seg: number): Float32Array {
  const v: number[] = []; const hh = h/2;
  for (let i = 0; i < seg; i++) {
    const a1 = (i/seg)*Math.PI*2, a2 = ((i+1)/seg)*Math.PI*2;
    const x1 = Math.cos(a1)*r, z1 = Math.sin(a1)*r, x2 = Math.cos(a2)*r, z2 = Math.sin(a2)*r;
    v.push(x1,-hh,z1, x2,-hh,z2, x2,hh,z2, x1,-hh,z1, x2,hh,z2, x1,hh,z1);
    v.push(0,hh,0, x1,hh,z1, x2,hh,z2);
    v.push(0,-hh,0, x2,-hh,z2, x1,-hh,z1);
  }
  return new Float32Array(v);
}

function computeNormals(pos: Float32Array): Float32Array {
  const n = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 9) {
    const ax=pos[i+3]-pos[i], ay=pos[i+4]-pos[i+1], az=pos[i+5]-pos[i+2];
    const bx=pos[i+6]-pos[i], by=pos[i+7]-pos[i+1], bz=pos[i+8]-pos[i+2];
    let nx=ay*bz-az*by, ny=az*bx-ax*bz, nz=ax*by-ay*bx;
    const l = Math.sqrt(nx*nx+ny*ny+nz*nz)||1; nx/=l; ny/=l; nz/=l;
    for (let j=0;j<3;j++){n[i+j*3]=nx;n[i+j*3+1]=ny;n[i+j*3+2]=nz;}
  }
  return n;
}

type P = { positions: Float32Array; color: [number,number,number]; translation: [number,number,number]; metallic?: number; roughness?: number };
const box = (w:number,h:number,d:number,pos:[number,number,number],c:[number,number,number],m=0.3,r=0.5): P => ({positions:createBoxPositions(w,h,d),color:c,translation:pos,metallic:m,roughness:r});
const cyl = (radius:number,h:number,pos:[number,number,number],c:[number,number,number],m=0.3,r=0.5,s=16): P => ({positions:createCylPositions(radius,h,s),color:c,translation:pos,metallic:m,roughness:r});

const C = {
  steel:[160,165,175] as [number,number,number], dark:[55,60,68] as [number,number,number],
  alum:[195,200,210] as [number,number,number], rubber:[20,20,25] as [number,number,number],
  yellow:[230,190,30] as [number,number,number], red:[210,35,35] as [number,number,number],
  blue:[35,75,190] as [number,number,number], orange:[255,140,0] as [number,number,number],
  white:[235,237,240] as [number,number,number], wood:[155,115,65] as [number,number,number],
  screen:[10,20,50] as [number,number,number], green:[30,180,60] as [number,number,number],
  cardboard:[185,160,115] as [number,number,number],
  pink:[230,100,150] as [number,number,number], purple:[130,60,180] as [number,number,number],
  black:[30,30,35] as [number,number,number], gray:[130,135,140] as [number,number,number],
  brown:[140,90,50] as [number,number,number], cyan:[40,190,200] as [number,number,number],
};

// ── Prompt Parser: extract color, size, count ──
type PromptMods = { color: [number,number,number] | null; scale: number; count: number };

const COLOR_MAP: Record<string, [number,number,number]> = {
  '빨간': C.red, '빨간색': C.red, 'red': C.red, '레드': C.red,
  '파란': C.blue, '파란색': C.blue, 'blue': C.blue, '블루': C.blue,
  '노란': C.yellow, '노란색': C.yellow, 'yellow': C.yellow, '옐로': C.yellow,
  '초록': C.green, '초록색': C.green, 'green': C.green, '그린': C.green,
  '주황': C.orange, '주황색': C.orange, 'orange': C.orange, '오렌지': C.orange,
  '흰': C.white, '흰색': C.white, 'white': C.white, '화이트': C.white,
  '검정': C.black, '검은': C.black, '검은색': C.black, 'black': C.black, '블랙': C.black,
  '회색': C.gray, 'gray': C.gray, '그레이': C.gray,
  '분홍': C.pink, '분홍색': C.pink, 'pink': C.pink, '핑크': C.pink,
  '보라': C.purple, '보라색': C.purple, 'purple': C.purple, '퍼플': C.purple,
  '갈색': C.brown, 'brown': C.brown, '브라운': C.brown,
  '하늘': C.cyan, '하늘색': C.cyan, 'cyan': C.cyan, '시안': C.cyan,
};

const SIZE_MAP: Record<string, number> = {
  '작은': 0.6, '소형': 0.6, 'small': 0.6, '미니': 0.5,
  '큰': 1.5, '대형': 1.8, 'large': 1.5, 'big': 1.5,
  '초대형': 2.5, '거대한': 2.5, 'huge': 2.5,
};

function parsePromptMods(prompt: string): PromptMods {
  const lower = prompt.toLowerCase();
  let color: [number,number,number] | null = null;
  let scale = 1;
  let count = 1;

  for (const [kw, c] of Object.entries(COLOR_MAP)) {
    if (lower.includes(kw)) { color = c; break; }
  }
  for (const [kw, s] of Object.entries(SIZE_MAP)) {
    if (lower.includes(kw)) { scale = s; break; }
  }
  const countMatch = lower.match(/(\d+)\s*개/);
  if (countMatch) count = Math.min(10, Math.max(1, parseInt(countMatch[1])));

  return { color, scale, count };
}

// ── Node.js Model Generators ──
const nodeGenerators: Record<string, { fn: (m: PromptMods)=>P[]; label: string }> = {};

function reg(keywords: string[], fn: (m: PromptMods)=>P[], label: string) {
  for (const kw of keywords) nodeGenerators[kw] = { fn, label };
}

reg(['conveyor','belt','컨베이어'], (m) => {
  const accent = m.color || C.blue; // 프레임 색상 = 지정 색상 or 기본 파랑
  const p: P[] = [];
  for (const y of [-0.28,0.28]) p.push(box(3,0.12,0.04,[0,0.42,y],accent,0.7,0.35));
  for (const x of [-1.2,1.2]) for (const z of [-0.24,0.24]) { p.push(box(0.04,0.34,0.04,[x,0.17,z],C.dark,0.8,0.3)); p.push(box(0.08,0.01,0.08,[x,0.005,z],C.dark,0.8,0.3)); }
  p.push(box(2.85,0.015,0.52,[0,0.465,0],C.rubber,0,0.9));
  for (const x of [-1.4,1.4]) p.push(cyl(0.08,0.56,[x,0.42,0],C.alum,0.85,0.25));
  for (const x of [-1,-0.6,-0.2,0.2,0.6,1]) p.push(cyl(0.04,0.54,[x,0.39,0],C.alum,0.85,0.25));
  for (const z of [-0.3,0.3]) p.push(box(2.6,0.06,0.015,[0,0.52,z],accent,0.7,0.3));
  p.push(box(0.12,0.15,0.2,[1.5,0.35,0],C.dark,0.8,0.3));
  p.push(box(0.12,0.08,0.1,[-1.4,-0.38,0.52],C.white,0.2,0.5));
  return p;
}, '컨베이어 벨트');

reg(['tank','vessel','탱크'], (m) => { const accent = m.color || C.steel;
  const p: P[] = [];
  p.push(cyl(0.45,1.2,[0,0.75,0],accent,0.6,0.35,24));
  p.push(cyl(0.46,0.02,[0,1.36,0],C.dark,0.7,0.3,24));
  p.push(cyl(0.46,0.02,[0,0.14,0],C.dark,0.7,0.3,24));
  p.push(cyl(0.1,0.06,[0,1.4,0],C.dark,0.7,0.3));
  p.push(cyl(0.035,0.3,[0.3,1.3,0],C.dark,0.7,0.3));
  p.push(cyl(0.06,0.04,[-0.45,0.3,0],C.red,0.1,0.6));
  p.push(cyl(0.05,0.02,[0.46,0.9,0],C.white,0.1,0.5));
  for (let i=0;i<4;i++){const a=(i/4)*Math.PI*2; p.push(box(0.06,0.12,0.06,[Math.cos(a)*0.35,0.06,Math.sin(a)*0.35],C.dark,0.8,0.3));}
  return p;
}, '산업용 탱크');

reg(['robot','arm','로봇'], (m) => { const accent = m.color || C.yellow;
  const p: P[] = [];
  p.push(cyl(0.25,0.1,[0,0.05,0],C.dark,0.8,0.3,24));
  p.push(cyl(0.18,0.04,[0,0.12,0],accent,0.1,0.6,24));
  p.push(box(0.1,0.5,0.08,[0,0.45,0],accent,0.1,0.6));
  p.push(cyl(0.06,0.1,[0,0.72,0],C.dark,0.8,0.3));
  p.push(box(0.35,0.07,0.07,[0.15,0.85,0],accent,0.1,0.6));
  p.push(cyl(0.04,0.08,[0.33,0.85,0],C.dark,0.8,0.3));
  p.push(box(0.06,0.06,0.06,[0.4,0.85,0],C.dark,0.8,0.3));
  p.push(box(0.06,0.04,0.01,[0.45,0.85,-0.02],C.alum,0.85,0.25));
  p.push(box(0.06,0.04,0.01,[0.45,0.85,0.02],C.alum,0.85,0.25));
  p.push(cyl(0.5,0.003,[0,0.003,0],C.orange,0,0.6,24));
  return p;
}, '로봇 암');

reg(['panel','hmi','패널'], (m) => { const accent = m.color || C.steel;
  const p: P[] = [];
  p.push(box(0.5,1.1,0.2,[0,0.65,0],C.white,0.2,0.5));
  p.push(box(0.3,0.2,0.005,[0,0.9,-0.11],C.screen,0,0.1));
  p.push(cyl(0.012,0.01,[-0.1,1.1,-0.11],C.green,0,0.3,8));
  p.push(cyl(0.012,0.01,[-0.04,1.1,-0.11],C.orange,0,0.3,8));
  p.push(cyl(0.012,0.01,[0.02,1.1,-0.11],C.red,0,0.3,8));
  for (let i=0;i<4;i++) p.push(cyl(0.015,0.01,[-0.12+i*0.08,0.72,-0.105],C.blue,0.1,0.5,8));
  p.push(box(0.54,0.01,0.24,[0,0.005,0],C.dark,0.7,0.3));
  return p;
}, '제어 패널');

reg(['pipe','rack','배관'], (m) => { const accent = m.color || C.steel;
  const p: P[] = [];
  for (const x of [-0.9,0.9]) for (const z of [-0.15,0.15]) { p.push(box(0.05,1.2,0.05,[x,0.6,z],C.dark,0.8,0.3)); p.push(box(0.08,0.005,0.08,[x,0.002,z],C.dark,0.8,0.3)); }
  const pipes: [number,number,[number,number,number]][] = [[0.35,0.06,C.red],[0.55,0.045,C.blue],[0.75,0.035,C.yellow],[0.45,0.03,C.steel]];
  for (const [z,r,c] of pipes) { p.push(cyl(r,2,[0,z,0],c,0.5,0.4)); for (const x of [-0.85,0.85]) p.push(cyl(r+0.015,0.03,[x,z,0],C.dark,0.7,0.3)); }
  return p;
}, '배관 랙');

reg(['cone','safety','콘','안전'], (m) => { const accent = m.color || C.steel;
  const p: P[] = [];
  p.push(cyl(0.1,0.4,[0,0.2,0],C.orange,0,0.7,12));
  p.push(box(0.22,0.02,0.22,[0,0.01,0],C.rubber,0,0.9));
  return p;
}, '안전 콘');

reg(['bench','workstation','작업대'], (m) => { const accent = m.color || C.steel;
  const p: P[] = [];
  p.push(box(1.2,0.05,0.6,[0,0.87,0],C.wood,0,0.75));
  for (const [x,z] of [[-0.55,-0.25],[-0.55,0.25],[0.55,-0.25],[0.55,0.25]]) p.push(box(0.04,0.84,0.04,[x,0.42,z],C.steel,0.7,0.4));
  p.push(box(1,0.02,0.5,[0,0.25,0],C.steel,0.7,0.4));
  p.push(box(1.1,0.6,0.02,[0,1.2,0.29],C.white,0.1,0.5));
  return p;
}, '작업대');

reg(['cabinet','electric','캐비닛'], (m) => { const accent = m.color || C.steel;
  const p: P[] = [];
  p.push(box(0.6,1.5,0.3,[0,0.85,0],[180,185,190],0.3,0.45));
  p.push(box(0.015,0.12,0.025,[0.2,0.85,-0.16],C.dark,0.8,0.3));
  p.push(box(0.12,0.08,0.003,[0,1.4,-0.155],C.orange,0,0.6));
  p.push(box(0.64,0.1,0.34,[0,0.05,0],C.dark,0.8,0.3));
  return p;
}, '전기 캐비닛');

reg(['pallet','stack','팔레트','박스'], (m) => { const accent = m.color || C.steel;
  const p: P[] = [];
  for (let i=0;i<2;i++) { for (const x of [-0.2,0,0.2]) p.push(box(0.18,0.015,0.4,[x,i*0.2+0.09,0],C.wood,0,0.8)); for (const x of [-0.18,0,0.18]) for (const z of [-0.15,0,0.15]) p.push(box(0.05,0.07,0.05,[x,i*0.2+0.045,z],C.wood,0,0.8)); }
  p.push(box(0.35,0.3,0.3,[0,0.5,0],C.cardboard,0,0.85));
  return p;
}, '적재 팔레트');

reg(['agv','무인운반'], (m) => { const accent = m.color || C.steel;
  const p: P[] = [];
  p.push(box(0.8,0.12,0.5,[0,0.1,0],C.dark,0.7,0.3));
  p.push(box(0.7,0.06,0.45,[0,0.2,0],accent,0.1,0.6));
  for (const [x,z] of [[-0.3,-0.2],[-0.3,0.2],[0.3,-0.2],[0.3,0.2]]) p.push(cyl(0.06,0.04,[x,0.04,z],C.rubber,0,0.9,12));
  p.push(cyl(0.015,0.06,[0,0.26,0],C.green,0,0.3,8));
  p.push(box(0.15,0.04,0.1,[0.3,0.25,0],C.screen,0,0.1));
  return p;
}, 'AGV 무인운반차');

reg(['crane','크레인','호이스트'], (m) => { const accent = m.color || C.steel;
  const p: P[] = [];
  p.push(box(2,0.08,0.1,[0,1.5,0],C.yellow,0.1,0.6));
  p.push(box(0.3,0.15,0.12,[0,1.42,0],C.dark,0.7,0.3));
  p.push(cyl(0.008,0.8,[0,1.0,0],C.dark,0.8,0.3,8));
  p.push(cyl(0.04,0.03,[0,0.6,0],C.red,0.1,0.6));
  for (const x of [-0.9,0.9]) { p.push(box(0.06,0.06,0.14,[x,1.47,0],C.dark,0.7,0.3)); p.push(cyl(0.04,0.12,[x,1.47,0],C.steel,0.6,0.4)); }
  return p;
}, '크레인');

reg(['cnc','선반','밀링'], (m) => { const accent = m.color || C.steel;
  const p: P[] = [];
  p.push(box(1.2,0.3,0.8,[0,0.15,0],C.dark,0.6,0.45));
  p.push(box(1.1,0.9,0.75,[0,0.65,0],C.steel,0.4,0.5));
  p.push(box(1,0.08,0.7,[0,1.15,0],C.dark,0.7,0.35));
  p.push(box(0.3,0.15,0.03,[-0.45,-0.39,0.75],C.white,0.1,0.5));
  p.push(box(0.25,0.1,0.005,[-0.45,-0.395,0.77],C.screen,0,0.1));
  p.push(cyl(0.02,0.015,[-0.25,-0.39,0.65],C.red,0.1,0.6,12));
  p.push(box(0.05,0.3,0.06,[0.5,0.15,0],C.dark,0.8,0.3));
  return p;
}, 'CNC 공작기계');

reg(['press','프레스'], (m) => { const accent = m.color || C.steel;
  const p: P[] = [];
  p.push(box(0.8,0.2,0.6,[0,0.1,0],C.dark,0.6,0.45));
  for (const x of [-0.35,0.35]) p.push(box(0.08,1.2,0.08,[x,0.7,0],C.steel,0.7,0.4));
  p.push(box(0.8,0.15,0.6,[0,1.3,0],C.dark,0.7,0.35));
  p.push(cyl(0.15,0.4,[0,1.0,0],C.steel,0.6,0.4,16));
  p.push(box(0.5,0.08,0.4,[0,0.6,0],C.steel,0.5,0.5));
  p.push(cyl(0.02,0.015,[-0.45,-0.35,0.5],C.red,0.1,0.6,12));
  return p;
}, '프레스');

reg(['welder','용접기'], (m) => { const accent = m.color || C.steel;
  const p: P[] = [];
  p.push(box(0.4,0.5,0.3,[0,0.3,0],accent,0.1,0.6));
  p.push(cyl(0.08,0.02,[0,0.55,0],C.dark,0.7,0.3,16));
  p.push(cyl(0.01,0.6,[0.15,0.6,0],C.dark,0.8,0.3,8));
  p.push(box(0.35,0.04,0.25,[0,0.04,0],C.dark,0.7,0.3));
  for (const [x,z] of [[-0.12,-0.08],[0.12,-0.08],[0.12,0.08],[-0.12,0.08]]) p.push(cyl(0.03,0.04,[x,0.02,z],C.rubber,0,0.9,8));
  p.push(box(0.12,0.06,0.08,[0,-0.17,0.55],C.screen,0,0.1));
  return p;
}, '용접기');

// ── 가구/인테리어 ──
reg(['desk','책상','테이블'], (m) => { const accent = m.color || C.wood;
  const p: P[] = [];
  p.push(box(1.2,0.04,0.6,[0,0.74,0],accent,0,0.75));
  for (const [x,z] of [[-0.55,-0.26],[-0.55,0.26],[0.55,-0.26],[0.55,0.26]])
    p.push(box(0.04,0.72,0.04,[x,0.36,z],accent,0,0.8));
  return p;
}, '책상');

reg(['chair','의자'], (m) => { const accent = m.color || C.wood;
  const p: P[] = [];
  p.push(box(0.42,0.04,0.42,[0,0.45,0],accent,0,0.75));
  for (const [x,z] of [[-0.17,-0.17],[-0.17,0.17],[0.17,-0.17],[0.17,0.17]])
    p.push(box(0.035,0.45,0.035,[x,0.22,z],accent,0,0.8));
  p.push(box(0.42,0.5,0.04,[0,0.7,-0.19],accent,0,0.75));
  return p;
}, '의자');

reg(['sofa','소파'], (m) => { const accent = m.color || [90,100,160] as [number,number,number];
  const p: P[] = [];
  p.push(box(1.6,0.2,0.6,[0,0.2,0],accent,0,0.9));
  p.push(box(1.6,0.4,0.12,[0,0.5,-0.24],accent,0,0.9));
  for (const x of [-0.76,0.76]) p.push(box(0.12,0.35,0.6,[x,0.38,0],accent,0,0.9));
  p.push(box(1.64,0.04,0.64,[0,0.02,0],C.dark,0.1,0.9));
  return p;
}, '소파');

reg(['shelf','선반','책장'], (m) => { const accent = m.color || C.wood;
  const p: P[] = [];
  p.push(box(0.02,1.6,0.3,[-0.49,0.8,0],accent,0,0.8));
  p.push(box(0.02,1.6,0.3,[0.49,0.8,0],accent,0,0.8));
  for (const y of [0.02,0.4,0.78,1.18,1.58])
    p.push(box(0.98,0.03,0.3,[0,y,0],accent,0,0.8));
  return p;
}, '선반');

reg(['box','cube','큐브','상자'], (m) => { const accent = m.color || C.cardboard;
  return [box(0.5*m.scale,0.5*m.scale,0.5*m.scale,[0,0.25*m.scale,0],accent,0,0.85)];
}, '박스');

reg(['sphere','ball','공','구'], (m) => { const accent = m.color || C.blue;
  return [cyl(0.3*m.scale,0.6*m.scale,[0,0.3*m.scale,0],accent,0.1,0.6,24)];
}, '구');

reg(['wall','fence','담장','벽'], (m) => { const accent = m.color || C.white;
  const p: P[] = [];
  p.push(box(2,1.2,0.1,[0,0.6,0],accent,0,0.7));
  p.push(box(2.1,0.06,0.14,[0,1.23,0],accent,0,0.6));
  return p;
}, '벽체');

reg(['door','문'], (m) => { const accent = m.color || C.brown;
  const p: P[] = [];
  p.push(box(0.9,2.0,0.06,[0,1.0,0],accent,0,0.75));
  p.push(box(0.94,2.04,0.04,[0,1.02,0],[50,40,30],0,0.8));
  p.push(cyl(0.025,0.12,[0.38,1.0,-0.04],C.yellow,0.9,0.1,12));
  return p;
}, '문');

reg(['machine','equipment','기계'], (m) => { const accent = m.color || C.steel;
  const p: P[] = [];
  p.push(box(0.9,0.2,0.7,[0,0.1,0],C.dark,0.6,0.45));
  p.push(box(0.8,0.7,0.6,[0,0.55,0],C.steel,0.4,0.5));
  p.push(box(0.7,0.1,0.5,[0,0.95,0],C.dark,0.7,0.35));
  p.push(box(0.82,0.72,0.02,[0,0.55,-0.32],C.yellow,0.1,0.6));
  p.push(box(0.15,0.1,0.03,[-0.35,-0.32,0.7],C.white,0.1,0.5));
  p.push(cyl(0.02,0.015,[-0.2,-0.33,0.65],C.red,0.1,0.6,8));
  p.push(cyl(0.1,0.2,[0.3,0.25,0],C.dark,0.8,0.3));
  return p;
}, '산업 기계');

// ── 일상 / 기타 오브젝트 ──
reg(['shoe','신발','운동화','구두','슬리퍼','boots','부츠','sneaker'], (m) => {
  const accent = m.color || C.white; const p: P[] = [];
  // sole
  p.push(box(0.30,0.04,0.11,[0,0.02,0],C.rubber,0,0.95));
  // upper body
  p.push(box(0.18,0.08,0.10,[-0.02,0.09,0],accent,0.05,0.75));
  // toe box
  p.push(box(0.10,0.06,0.10,[0.10,0.07,0],accent,0.05,0.75));
  // heel counter
  p.push(box(0.08,0.10,0.10,[-0.11,0.10,0],accent,0.05,0.75));
  // midsole stripe
  p.push(box(0.30,0.02,0.11,[0,0.05,0],C.white,0,0.8));
  return p;
}, '신발');

reg(['car','차','자동차','vehicle','트럭','버스','sedan'], (m) => {
  const accent = m.color || C.red; const p: P[] = [];
  p.push(box(1.8,0.3,0.8,[0,0.3,0],accent,0.1,0.5));
  p.push(box(1.1,0.35,0.75,[0,0.67,0],accent,0.1,0.5));
  for (const [x,z] of [[-0.6,-0.35],[-0.6,0.35],[0.6,-0.35],[0.6,0.35]]) p.push(cyl(0.2,0.15,[x,0.2,z],C.rubber,0,0.9,16));
  for (const [x,z] of [[-0.6,-0.36],[-0.6,0.36],[0.6,-0.36],[0.6,0.36]]) p.push(cyl(0.12,0.16,[x,0.2,z],C.alum,0.8,0.2,16));
  p.push(box(0.9,0.28,0.68,[0,0.67,0],C.cyan,0.05,0.05));
  return p;
}, '자동차');

reg(['person','human','사람','인형','사람형','캐릭터'], (m) => {
  const accent = m.color || [180,140,100] as [number,number,number]; const p: P[] = [];
  p.push(cyl(0.12,0.24,[0,0.12,0],[80,60,50],0,0.8,12));   // legs
  p.push(box(0.28,0.36,0.18,[0,0.5,0],accent,0,0.75));     // torso
  p.push(cyl(0.11,0.22,[0,0.9,0],[210,170,130],0,0.7,12));  // head
  p.push(box(0.08,0.3,0.08,[-0.22,0.46,0],accent,0,0.75)); // left arm
  p.push(box(0.08,0.3,0.08,[0.22,0.46,0],accent,0,0.75));  // right arm
  return p;
}, '사람');

reg(['tree','나무','식물','plant','화분','flower'], (m) => {
  const accent = m.color || C.green; const p: P[] = [];
  p.push(cyl(0.06,0.8,[0,0.4,0],C.brown,0,0.9));           // trunk
  p.push(cyl(0.35,0.5,[0,0.95,0],accent,0,0.8,12));         // canopy bottom
  p.push(cyl(0.25,0.4,[0,1.3,0],accent,0,0.8,12));          // canopy mid
  p.push(cyl(0.12,0.3,[0,1.6,0],accent,0,0.8,10));          // canopy top
  return p;
}, '나무');

reg(['lamp','light','조명','전등','street light','가로등'], (m) => {
  const accent = m.color || C.steel; const p: P[] = [];
  p.push(cyl(0.04,2.5,[0,1.25,0],accent,0.6,0.4));         // pole
  p.push(box(0.6,0.06,0.1,[0.2,2.52,0],accent,0.6,0.4));   // arm
  p.push(box(0.2,0.08,0.12,[0.5,2.48,0],C.yellow,0,0.3));  // light head
  p.push(cyl(0.12,0.04,[0,0.005,0],C.dark,0.8,0.3));       // base
  return p;
}, '조명');

reg(['monitor','screen','모니터','display','컴퓨터'], (m) => {
  const accent = m.color || C.dark; const p: P[] = [];
  p.push(box(0.56,0.36,0.04,[0,0.48,0],accent,0.5,0.4));   // screen body
  p.push(box(0.5,0.3,0.005,[0,0.48,-0.022],C.screen,0,0.05)); // display
  p.push(cyl(0.02,0.22,[0,0.27,0.03],C.dark,0.7,0.4));     // stand pole
  p.push(box(0.18,0.02,0.12,[0,0.16,0.08],C.dark,0.7,0.4)); // stand base
  return p;
}, '모니터');

reg(['phone','smartphone','폰','핸드폰','스마트폰'], (m) => {
  const accent = m.color || C.dark; const p: P[] = [];
  p.push(box(0.075,0.16,0.009,[0,0.08,0],accent,0.5,0.3));
  p.push(box(0.065,0.14,0.003,[0,0.08,-0.006],C.screen,0,0.05));
  p.push(cyl(0.005,0.003,[0,0.007,-0.005],C.dark,0,0.5,8));
  return p;
}, '스마트폰');

reg(['bottle','병','물병','water','음료'], (m) => {
  const accent = m.color || C.cyan; const p: P[] = [];
  p.push(cyl(0.05,0.22,[0,0.11,0],accent,0.05,0.3,16));    // body
  p.push(cyl(0.03,0.05,[0,0.245,0],accent,0.05,0.3,12));   // neck
  p.push(cyl(0.032,0.02,[0,0.27,0],C.dark,0.1,0.4,12));    // cap
  return p;
}, '병');

reg(['cup','mug','컵','머그','coffee','커피'], (m) => {
  const accent = m.color || C.white; const p: P[] = [];
  p.push(cyl(0.045,0.09,[0,0.045,0],accent,0.1,0.5,16));
  p.push(cyl(0.038,0.08,[0,0.04,0],[20,20,20],0,0.9,16));
  p.push(box(0.02,0.05,0.02,[0.063,0.04,0],accent,0.1,0.5));
  return p;
}, '컵');

// ── AI-based generator resolution via Claude API ──
const AI_GENERATOR_LIST = Object.keys(nodeGenerators)
  .filter((kw) => /^[a-z가-힣]/.test(kw) && kw.length >= 2)
  .join(', ');

const COLOR_NAME_MAP: Record<string, [number,number,number]> = {
  red: C.red, blue: C.blue, green: C.green, yellow: C.yellow,
  orange: C.orange, white: C.white, black: C.black, gray: C.gray,
  pink: C.pink, purple: C.purple, brown: C.brown, cyan: C.cyan,
  steel: C.steel, wood: C.wood, rubber: C.rubber, alum: C.alum,
};

async function resolveWithAI(prompt: string): Promise<{ key: string; color: [number,number,number] | null; scale: number; label: string } | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey === 'your_api_key_here') return null;

  try {
    const client = new Anthropic({ apiKey });
    const msg = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 200,
      system: `You are a 3D model selector for a digital twin editor. Given any description in any language, pick the best matching generator key and extract properties.
Available generator keys: ${AI_GENERATOR_LIST}

Respond ONLY with a single JSON object like:
{"key":"shoe","color":"red","scale":1,"label":"빨간 신발"}

Rules:
- key: must be one of the available generator keys. If nothing matches, use "box"
- color: one of [red,blue,green,yellow,orange,white,black,gray,pink,purple,brown,cyan,steel,wood,rubber,alum] or null
- scale: 0.5 to 2.5 (default 1)
- label: short descriptive name in Korean (2-6 chars)`,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = (msg.content[0] as any).text?.trim() ?? '';
    const json = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? '{}');
    if (!json.key) return null;

    const colorRgb = json.color ? (COLOR_NAME_MAP[json.color] ?? null) : null;
    return {
      key: json.key,
      color: colorRgb,
      scale: typeof json.scale === 'number' ? json.scale : 1,
      label: typeof json.label === 'string' ? json.label : prompt.trim().slice(0, 20),
    };
  } catch {
    return null;
  }
}

function findNodeGenerator(prompt: string): { fn: (m: PromptMods) => P[]; label: string } {
  const lower = prompt.toLowerCase();
  for (const [kw, gen] of Object.entries(nodeGenerators)) {
    if (lower.includes(kw)) return gen;
  }
  // 매칭 없음 → 단순 박스 fallback
  const mods = parsePromptMods(prompt);
  const baseColor = mods.color || C.steel;
  return {
    label: prompt.trim().slice(0, 30) || '오브젝트',
    fn: (m) => {
      const c = m.color || baseColor;
      const s = m.scale;
      return [box(0.5*s, 0.5*s, 0.5*s, [0, 0.25*s, 0], c, 0.1, 0.7)];
    },
  };
}

async function generateWithNodeJS(prompt: string, outputPath: string) {
  // 1. Claude AI로 프롬프트 해석 시도
  const aiResult = await resolveWithAI(prompt);

  let fn: (m: PromptMods) => P[];
  let label: string;
  let mods = parsePromptMods(prompt);

  if (aiResult) {
    // AI가 generator key를 찾음
    const gen = nodeGenerators[aiResult.key];
    fn = gen ? gen.fn : nodeGenerators['box']?.fn ?? findNodeGenerator(prompt).fn;
    label = aiResult.label;
    // AI가 지정한 색상 우선 적용
    if (aiResult.color) mods = { ...mods, color: aiResult.color };
    if (aiResult.scale !== 1) mods = { ...mods, scale: aiResult.scale };
  } else {
    // AI 없음 → 키워드 매칭 fallback
    const resolved = findNodeGenerator(prompt);
    fn = resolved.fn;
    label = resolved.label;
  }

  const parts = fn(mods);
  const doc = new Document();
  const scene = doc.createScene(label);
  const buffer = doc.createBuffer();
  for (const part of parts) {
    const posAcc = doc.createAccessor().setType('VEC3').setArray(part.positions as any).setBuffer(buffer);
    const normAcc = doc.createAccessor().setType('VEC3').setArray(computeNormals(part.positions) as any).setBuffer(buffer);
    const prim = doc.createPrimitive().setAttribute('POSITION', posAcc).setAttribute('NORMAL', normAcc);
    prim.setMaterial(doc.createMaterial().setBaseColorFactor([part.color[0]/255,part.color[1]/255,part.color[2]/255,1]).setMetallicFactor(part.metallic??0.3).setRoughnessFactor(part.roughness??0.5));
    scene.addChild(doc.createNode().setMesh(doc.createMesh().addPrimitive(prim)).setTranslation(part.translation));
  }
  const io = new NodeIO();
  const glb = await io.writeBinary(doc);
  fs.writeFileSync(outputPath, Buffer.from(glb));
  return { name: label, size: glb.byteLength, method: 'nodejs' };
}

async function generateWithBlender(blenderPath: string, prompt: string, outputPath: string) {
  const scriptPath = path.join(process.cwd(), 'scripts/blender/generate_model.py').replace(/\\/g, '/');
  const promptFile = outputPath.replace('.glb', '_prompt.txt');
  fs.writeFileSync(promptFile, prompt, 'utf8');

  return new Promise<{ name: string; size: number; method: string }>((resolve, reject) => {
    execFile(blenderPath, [
      '--background', '--factory-startup',
      '--python', scriptPath,
      '--',
      '--prompt-file', promptFile.replace(/\\/g, '/'),
      '--output', outputPath.replace(/\\/g, '/'),
    ], { timeout: 60000, encoding: 'utf8', maxBuffer: 10*1024*1024 }, (error, stdout) => {
      try { fs.unlinkSync(promptFile); } catch {}
      const line = (stdout||'').split('\n').find(l => l.includes('DTMS_RESULT:'));
      if (line) {
        const meta = JSON.parse(line.split('DTMS_RESULT:')[1]);
        const stats = fs.existsSync(outputPath) ? fs.statSync(outputPath) : { size: 0 };
        resolve({ name: meta.name, size: stats.size, method: 'blender' });
      } else {
        reject(new Error('Blender 실행 실패'));
      }
    });
  });
}

// ── API Routes ──

export async function GET() {
  const blender = findBlender();
  const available = Object.entries(nodeGenerators)
    .filter(([kw]) => /^[가-힣]/.test(kw) || kw.length > 3)
    .map(([kw, { label }]) => ({ keyword: kw, label }));

  return NextResponse.json({
    blenderInstalled: !!blender,
    blenderPath: blender,
    fallbackAvailable: true,
    availableModels: available,
    message: blender
      ? 'Blender 감지됨 — 고품질 모델 생성 가능'
      : 'Blender 미설치 — 기본 모델로 생성됩니다',
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, glbBase64, name: agentName, fromAgent } = body;

    // Handle GLB from local agent
    if (fromAgent && glbBase64) {
      if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });
      const timestamp = Date.now();
      const safeName = (prompt || 'model').replace(/[^a-zA-Z0-9가-힣_-]/g, '_').substring(0, 30);
      const fileName = `gen_${safeName}_${timestamp}.glb`;
      const outputPath = path.join(OUTPUT_DIR, fileName);
      const glbBuffer = Buffer.from(glbBase64, 'base64');
      fs.writeFileSync(outputPath, glbBuffer);
      return NextResponse.json({
        success: true, method: 'blender-local',
        asset: {
          id: `generated-${timestamp}`, name: agentName || prompt, group: 'generated',
          path: `/assets/generated/${fileName}`, defaultScale: 1, labelOffsetY: 0,
          legacyIds: [], prompt, fileSize: glbBuffer.length, createdAt: new Date().toISOString(),
        },
      });
    }

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: '프롬프트를 입력하세요.' }, { status: 400 });
    }

    if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

    const timestamp = Date.now();
    const safeName = prompt.replace(/[^a-zA-Z0-9가-힣_-]/g, '_').substring(0, 30);
    const fileName = `gen_${safeName}_${timestamp}.glb`;
    const outputPath = path.join(OUTPUT_DIR, fileName);

    const blenderPath = findBlender();
    let result: { name: string; size: number; method: string };

    if (blenderPath) {
      try {
        result = await generateWithBlender(blenderPath, prompt, outputPath);
      } catch {
        // Blender failed — fallback to Node.js
        result = await generateWithNodeJS(prompt, outputPath);
      }
    } else {
      result = await generateWithNodeJS(prompt, outputPath);
    }

    return NextResponse.json({
      success: true,
      method: result.method,
      asset: {
        id: `generated-${timestamp}`,
        name: result.name,
        group: 'generated',
        path: `/assets/generated/${fileName}`,
        defaultScale: 1,
        labelOffsetY: 0,
        legacyIds: [],
        prompt,
        fileSize: result.size,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err: any) {
    console.error('Model generation error:', err);
    return NextResponse.json({ error: err.message || '모델 생성 실패' }, { status: 500 });
  }
}
