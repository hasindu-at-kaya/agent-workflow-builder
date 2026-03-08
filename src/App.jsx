import { useCallback, useMemo, useState } from 'react'
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  useReactFlow,
  useEdgesState,
  useNodesState,
} from 'reactflow'
import 'reactflow/dist/style.css'
import './App.css'

const nodeTemplates = [
  {
    kind: 'start',
    label: 'Start',
    description: 'Entry point for every workflow',
    color: '#0ea5a4',
  },
  {
    kind: 'agent',
    label: 'Agent',
    description: 'Mock decision making node',
    color: '#f59e0b',
  },
  {
    kind: 'tool',
    label: 'Tool',
    description: 'External action or API call',
    color: '#3b82f6',
  },
  {
    kind: 'condition',
    label: 'Condition',
    description: 'Branch by mock rule',
    color: '#ef4444',
  },
  {
    kind: 'output',
    label: 'Output',
    description: 'Final response to user',
    color: '#8b5cf6',
  },
]

const initialNodes = [
  {
    id: '1',
    type: 'default',
    position: { x: 100, y: 90 },
    data: { label: 'Start', kind: 'start', description: 'Workflow begins here' },
  },
  {
    id: '2',
    type: 'default',
    position: { x: 360, y: 90 },
    data: { label: 'Agent', kind: 'agent', description: 'Chooses next step' },
  },
  {
    id: '3',
    type: 'default',
    position: { x: 620, y: 90 },
    data: { label: 'Output', kind: 'output', description: 'Returns final message' },
  },
]

const initialEdges = [
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e2-3', source: '2', target: '3' },
]

let nodeId = 4

const templateByKind = Object.fromEntries(nodeTemplates.map((template) => [template.kind, template]))

function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)
  const [selectedNodeId, setSelectedNodeId] = useState('2')
  const { screenToFlowPosition } = useReactFlow()

  const styledNodes = useMemo(
    () =>
      nodes.map((node) => {
        const template = templateByKind[node.data.kind] ?? nodeTemplates[1]

        return {
          ...node,
          style: {
            background: '#ffffff',
            border: `2px solid ${template.color}`,
            borderRadius: 12,
            boxShadow: '0 8px 20px rgba(10, 15, 35, 0.08)',
            color: '#0f172a',
            width: 190,
            fontWeight: 600,
          },
        }
      }),
    [nodes],
  )

  const selectedNode = nodes.find((node) => node.id === selectedNodeId)

  const onConnect = useCallback(
    (params) => {
      setEdges((currentEdges) =>
        addEdge(
          {
            ...params,
            animated: true,
            style: { stroke: '#0f172a', strokeWidth: 2 },
          },
          currentEdges,
        ),
      )
    },
    [setEdges],
  )

  const onDragStart = (event, template) => {
    event.dataTransfer.setData('application/reactflow', JSON.stringify(template))
    event.dataTransfer.effectAllowed = 'move'
  }

  const onDragOver = useCallback((event) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback(
    (event) => {
      event.preventDefault()
      const rawTemplate = event.dataTransfer.getData('application/reactflow')

      if (!rawTemplate) {
        return
      }

      const template = JSON.parse(rawTemplate)
      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY })
      const newNode = {
        id: `${nodeId++}`,
        type: 'default',
        position,
        data: {
          label: `${template.label} ${nodeId - 4}`,
          kind: template.kind,
          description: template.description,
        },
      }

      setNodes((currentNodes) => currentNodes.concat(newNode))
      setSelectedNodeId(newNode.id)
    },
    [screenToFlowPosition, setNodes],
  )

  const updateSelectedNode = (field, value) => {
    if (!selectedNode) {
      return
    }

    setNodes((currentNodes) =>
      currentNodes.map((node) =>
        node.id === selectedNode.id
          ? {
              ...node,
              data: {
                ...node.data,
                [field]: value,
              },
            }
          : node,
      ),
    )
  }

  const resetDemo = () => {
    setNodes(initialNodes)
    setEdges(initialEdges)
    setSelectedNodeId('2')
  }

  const clearCanvas = () => {
    setNodes([])
    setEdges([])
    setSelectedNodeId('')
  }

  return (
    <div className="workflow-layout">
      <aside className="panel left-panel">
        <h1>Workflow Builder</h1>
        <p className="muted">Drag nodes into the canvas, then connect them.</p>

        <div className="template-list">
          {nodeTemplates.map((template) => (
            <div
              key={template.kind}
              className="template-item"
              draggable
              onDragStart={(event) => onDragStart(event, template)}
            >
              <div className="dot" style={{ backgroundColor: template.color }} />
              <div>
                <strong>{template.label}</strong>
                <p>{template.description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="actions">
          <button onClick={resetDemo}>Load demo</button>
          <button className="secondary" onClick={clearCanvas}>
            Clear canvas
          </button>
        </div>
      </aside>

      <main className="canvas-area">
        <ReactFlow
          nodes={styledNodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onNodeClick={(_, node) => setSelectedNodeId(node.id)}
          fitView
        >
          <MiniMap pannable zoomable />
          <Controls />
          <Background gap={24} size={1.2} color="#dbeafe" />
        </ReactFlow>
      </main>

      <aside className="panel right-panel">
        <h2>Inspector</h2>
        {!selectedNode && <p className="muted">Select a node to edit mock settings.</p>}

        {selectedNode && (
          <div className="inspector-form">
            <label htmlFor="node-title">Title</label>
            <input
              id="node-title"
              value={selectedNode.data.label}
              onChange={(event) => updateSelectedNode('label', event.target.value)}
            />

            <label htmlFor="node-description">Description</label>
            <textarea
              id="node-description"
              rows={4}
              value={selectedNode.data.description}
              onChange={(event) => updateSelectedNode('description', event.target.value)}
            />

            <div className="node-meta">
              <span>Node id: {selectedNode.id}</span>
              <span>Type: {selectedNode.data.kind}</span>
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}

export default App
