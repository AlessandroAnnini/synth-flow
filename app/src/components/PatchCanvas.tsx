import {
  Background,
  Controls,
  ReactFlow,
  ReactFlowProvider,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useSynthStore } from '@/stores/synthStore'

function FlowInner() {
  const nodes = useSynthStore((s) => s.nodes)
  const edges = useSynthStore((s) => s.edges)
  const onNodesChange = useSynthStore((s) => s.onNodesChange)
  const onEdgesChange = useSynthStore((s) => s.onEdgesChange)
  const onConnect = useSynthStore((s) => s.onConnect)

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      fitView
      proOptions={{ hideAttribution: true }}
    >
      <Background gap={20} color="#3f3f46" />
      <Controls />
    </ReactFlow>
  )
}

export function PatchCanvas() {
  return (
    <div data-testid="patch-canvas" className="h-full min-h-0 w-full flex-1">
      <ReactFlowProvider>
        <FlowInner />
      </ReactFlowProvider>
    </div>
  )
}
