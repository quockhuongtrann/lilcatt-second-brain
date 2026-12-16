import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ReactFlow, ReactFlowProvider, Background, Controls, Handle, Position, MarkerType, ConnectionMode,
  useNodesState, useEdgesState, useReactFlow, addEdge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import './diagram.css';
import { STEPS } from './pipeline.js';
import { initial, load, save, pack, unpack } from './storage.js';

const VIEWS = { all: 'Everything', ingest: '1. Ingestion', query: '2. Question' };
const SIDES = { t: Position.Top, r: Position.Right, b: Position.Bottom, l: Position.Left };
const STEP_MS = 2600;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function Step({ data }) {
  return (
    <div className={`box box-${data.flow}`}>
      <strong>{data.title || 'Untitled'}</strong>
      {data.service && <small>{data.service}</small>}
      {Object.entries(SIDES).map(([id, position]) => <Handle key={id} id={id} type="source" position={position} />)}
    </div>
  );
}
const nodeTypes = { step: Step };

function Details({ node, onEdit, onDelete }) {
  if (!node) {
    return (
      <>
        <h2>How to use it</h2>
        <ul>
          <li><b>Click a box</b> to see what it does and what the exam asks about it.</li>
          <li><b>Press Play</b> to walk through the pipeline one step at a time.</li>
          <li><b>Drag boxes</b> to rearrange them. Drag from a dot to another dot to connect.</li>
          <li><b>Add box</b> for your own notes. Select a box or arrow and press Delete to remove it.</li>
        </ul>
        <p className="note">Changes are saved in this browser only. Export a file to share your version.</p>
      </>
    );
  }
  const { data } = node;
  return (
    <>
      {data.flow === 'own' ? (
        <>
          <label>Name<input value={data.title} maxLength={60} onChange={e => onEdit({ title: e.target.value })} /></label>
          <label>Notes<textarea value={data.notes} maxLength={2000} rows={8} onChange={e => onEdit({ notes: e.target.value })} /></label>
        </>
      ) : (
        <>
          <h2>{data.title}</h2>
          <p className="service">{data.service}</p>
          <p>{data.what}</p>
          <h3>In exam questions</h3>
          <ul>{data.clues.map(clue => <li key={clue}>{clue}</li>)}</ul>
          <h3>If something is wrong</h3>
          <p>{data.check}</p>
        </>
      )}
      <button onClick={onDelete}>Delete this box</button>
    </>
  );
}

function Diagram() {
  const [start] = useState(load);
  const [nodes, setNodes, onNodesChange] = useNodesState(start.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(start.edges);
  const [view, setView] = useState('all');
  const [selected, setSelected] = useState(null);
  const [step, setStep] = useState(null); // index into the walkthrough, or null
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState('');
  const { fitView, screenToFlowPosition, deleteElements } = useReactFlow();
  const canvas = useRef(null);
  const file = useRef(null);

  const path = view === 'all' ? [...STEPS.ingest, ...STEPS.query] : STEPS[view];
  const current = step === null ? null : path[step];

  useEffect(() => {
    const timer = setTimeout(() => save(nodes, edges), 300);
    return () => clearTimeout(timer);
  }, [nodes, edges]);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (step >= path.length - 1) setPlaying(false);
      else setStep(step + 1);
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, step, path.length]);

  // On a narrow screen the whole diagram is tiny, so follow the walkthrough.
  useEffect(() => {
    if (current && canvas.current.clientWidth < 700)
      fitView({ nodes: [{ id: current }], maxZoom: 1, duration: reducedMotion ? 0 : 500 });
  }, [current, fitView]);

  const unselect = () => {
    setSelected(null);
    setNodes(list => list.map(n => n.selected ? { ...n, selected: false } : n));
  };
  const stop = () => { setPlaying(false); setStep(null); };
  const refit = () => requestAnimationFrame(() => fitView({ padding: '4%', duration: reducedMotion ? 0 : 500 }));

  function play() {
    if (playing) return setPlaying(false);
    if (step === null || step >= path.length - 1) setStep(0);
    unselect();
    setPlaying(true);
  }

  function move(by) {
    setPlaying(false);
    unselect();
    setStep(s => Math.min(path.length - 1, Math.max(0, s === null ? 0 : s + by)));
  }

  // What is drawn: the stored diagram plus highlighting for the view and walkthrough.
  const shownNodes = useMemo(() => nodes.map(n => {
    const { flow } = n.data;
    const dim = view !== 'all' && flow !== 'own' && flow !== 'both' && flow !== view;
    return { ...n, className: [dim && 'dim', n.id === current && 'current'].filter(Boolean).join(' ') };
  }), [nodes, view, current]);

  const shownEdges = useMemo(() => edges.map(e => {
    const dim = view !== 'all' && e.data?.flow !== 'own' && e.data?.flow !== view;
    const active = current && e.target === current && e.source === path[step - 1];
    return {
      ...e,
      animated: !reducedMotion && !dim,
      markerEnd: { type: MarkerType.ArrowClosed },
      className: [dim && 'dim', active && 'current'].filter(Boolean).join(' '),
    };
  }), [edges, view, current, step]);

  const shownId = current ?? selected;
  const shown = nodes.find(n => n.id === shownId);

  function addBox() {
    const box = canvas.current.getBoundingClientRect();
    const position = screenToFlowPosition({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
    const id = `own-${Date.now().toString(36)}`;
    stop();
    setNodes(list => [
      ...list.map(n => ({ ...n, selected: false })),
      { id, type: 'step', position, selected: true, data: { flow: 'own', title: 'My box', notes: '' } },
    ]);
    setSelected(id);
  }

  function reset() {
    if (!confirm('Restore the original diagram? Your boxes and layout will be lost.')) return;
    const fresh = initial();
    stop();
    setSelected(null);
    setNodes(fresh.nodes);
    setEdges(fresh.edges);
    refit();
  }

  function exportFile() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(pack(nodes, edges), null, 2)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'rag-pipeline.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importFile(event) {
    const [picked] = event.target.files;
    event.target.value = '';
    if (!picked) return;
    try {
      const next = unpack(JSON.parse(await picked.text()));
      stop();
      setSelected(null);
      setNodes(next.nodes);
      setEdges(next.edges);
      setMessage('');
      refit();
    } catch {
      setMessage('That file is not a diagram exported from this page.');
    }
  }

  return (
    <>
      <div className="toolbar">
        <div role="group" aria-label="Which flow">
          {Object.entries(VIEWS).map(([id, label]) =>
            <button key={id} aria-pressed={view === id} onClick={() => { stop(); setView(id); }}>{label}</button>)}
        </div>
        <div role="group" aria-label="Walkthrough">
          <button onClick={() => move(-1)} disabled={!step}>Back</button>
          <button className="primary" onClick={play}>{playing ? 'Pause' : 'Play'}</button>
          <button onClick={() => move(1)} disabled={step === path.length - 1}>Next</button>
          {step !== null && <button onClick={stop}>Stop ({step + 1}/{path.length})</button>}
        </div>
        <div role="group" aria-label="Edit">
          <button onClick={addBox}>Add box</button>
          <button onClick={exportFile}>Export</button>
          <button onClick={() => file.current.click()}>Import</button>
          <button onClick={reset}>Reset</button>
          <input ref={file} type="file" accept=".json,application/json" onChange={importFile} hidden />
        </div>
      </div>
      {message && <p className="message" role="alert">{message}</p>}
      <div className="work">
        <div className="canvas" ref={canvas}>
          <ReactFlow
            nodes={shownNodes}
            edges={shownEdges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={c => c.source !== c.target && setEdges(list =>
              addEdge({ ...c, id: `${c.source}-${c.target}`, data: { flow: 'own' } }, list))}
            onNodeClick={(_, node) => { stop(); setSelected(node.id); }}
            onPaneClick={() => setSelected(null)}
            connectionMode={ConnectionMode.Loose}
            deleteKeyCode={['Delete', 'Backspace']}
            colorMode="dark"
            minZoom={.2}
            fitView
            fitViewOptions={{ padding: '4%' }}
          >
            <Background />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
        <aside aria-live="polite">
          <Details
            node={shown}
            onEdit={patch => setNodes(list => list.map(n => n.id === shownId ? { ...n, data: { ...n.data, ...patch } } : n))}
            onDelete={() => { stop(); setSelected(null); deleteElements({ nodes: [{ id: shownId }] }); }}
          />
        </aside>
      </div>
    </>
  );
}

createRoot(document.getElementById('app')).render(<ReactFlowProvider><Diagram /></ReactFlowProvider>);
