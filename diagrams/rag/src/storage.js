import { NODES, EDGES } from './pipeline.js';

const KEY = 'aip-c01-rag-diagram';
const INFO = new Map(NODES.map(n => [n.id, n]));
const FLOW_OF = new Map(EDGES.map(e => [e.id, e.data.flow]));
const SIDES = ['t', 'r', 'b', 'l'];

const text = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');

const toNode = (id, position, own) =>
  ({ id, type: 'step', position, data: INFO.get(id) ?? { flow: 'own', title: own.title, notes: own.notes } });

export const initial = () => ({
  nodes: NODES.map(n => toNode(n.id, { ...n.position })),
  edges: EDGES.map(e => ({ ...e })),
});

// Only layout and your own boxes are stored; built-in text always comes from pipeline.js.
export const pack = (nodes, edges) => ({
  version: 1,
  nodes: nodes.map(({ id, position, data }) => ({
    id, x: Math.round(position.x), y: Math.round(position.y),
    ...(INFO.has(id) ? {} : { title: data.title, notes: data.notes }),
  })),
  edges: edges.map(({ source, target, sourceHandle, targetHandle }) => ({ source, target, sourceHandle, targetHandle })),
});

// Imported files come from other people, so keep only the fields and shapes expected.
export function unpack(saved) {
  if (saved?.version !== 1 || !Array.isArray(saved.nodes) || !Array.isArray(saved.edges)) throw new Error('not a diagram');
  const ids = new Set();
  const nodes = [];
  for (const n of saved.nodes.slice(0, 200)) {
    const id = text(n?.id, 60);
    if (!id || ids.has(id) || !Number.isFinite(n.x) || !Number.isFinite(n.y)) continue;
    ids.add(id);
    nodes.push(toNode(id, { x: n.x, y: n.y }, { title: text(n.title, 60), notes: text(n.notes, 2000) }));
  }
  const edges = new Map();
  for (const e of saved.edges.slice(0, 400)) {
    if (!ids.has(e?.source) || !ids.has(e.target) || !SIDES.includes(e.sourceHandle) || !SIDES.includes(e.targetHandle)) continue;
    const id = `${e.source}-${e.target}`;
    const { source, target, sourceHandle, targetHandle } = e;
    edges.set(id, { id, source, target, sourceHandle, targetHandle, data: { flow: FLOW_OF.get(id) ?? 'own' } });
  }
  return { nodes, edges: [...edges.values()] };
}

export function load() {
  try { return unpack(JSON.parse(localStorage.getItem(KEY))); } catch { return initial(); }
}

export function save(nodes, edges) {
  try { localStorage.setItem(KEY, JSON.stringify(pack(nodes, edges))); } catch {}
}
