import { useCallback, useMemo, useRef } from 'react'
import {
  Background,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type NodeProps,
  type NodeTypes,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { AudioCableEdge } from '@/components/edges/AudioCableEdge'
import { ENVNode } from '@/components/nodes/ENVNode'
import { VCANode } from '@/components/nodes/VCANode'
import { VCFNode } from '@/components/nodes/VCFNode'
import { VCONode } from '@/components/nodes/VCONode'
import { useSynthStore } from '@/stores/synthStore'
import type { ModuleType } from '@/types'

const edgeTypes = { audioCable: AudioCableEdge }

type CanvasProps = {
  onTriggerEnv: (id: string) => void
}

function FlowInner({ onTriggerEnv }: CanvasProps) {
  const nodes = useSynthStore((s) => s.nodes)
  const edges = useSynthStore((s) => s.edges)
  const onNodesChange = useSynthStore((s) => s.onNodesChange)
  const onEdgesChange = useSynthStore((s) => s.onEdgesChange)
  const onConnect = useSynthStore((s) => s.onConnect)
  const addNode = useSynthStore((s) => s.addNode)
  const { screenToFlowPosition } = useReactFlow()
  const triggerRef = useRef(onTriggerEnv)
  triggerRef.current = onTriggerEnv

  const nodeTypes: NodeTypes = useMemo(
    () => ({
      vco: VCONode,
      vcf: VCFNode,
      vca: VCANode,
      env: (props: NodeProps) => (
        <ENVNode
          {...(props as NodeProps<import('@/types').SynthNode>)}
          onTrigger={(id) => triggerRef.current(id)}
        />
      ),

    }),
    [],
  )

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const type = e.dataTransfer.getData('application/synth-module') as ModuleType
      if (!type) return
      const position = screenToFlowPosition({ x: e.clientX, y: e.clientY })
      addNode(type, position)
    },
    [addNode, screenToFlowPosition],
  )

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      onDragOver={onDragOver}
      onDrop={onDrop}
      fitView
      proOptions={{ hideAttribution: true }}
      defaultEdgeOptions={{ type: 'audioCable' }}
    >
      <Background gap={20} color="#3f3f46" />
      <Controls />
    </ReactFlow>
  )
}

export function PatchCanvas({ onTriggerEnv }: CanvasProps) {
  return (
    <div data-testid="patch-canvas" className="h-full min-h-0 w-full flex-1">
      <ReactFlowProvider>
        <FlowInner onTriggerEnv={onTriggerEnv} />
      </ReactFlowProvider>
    </div>
  )
}
