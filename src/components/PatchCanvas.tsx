import { useCallback, useMemo, useRef } from 'react'
import {
  Background,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type NodeProps,
  type NodeTypes,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { CanvasControls } from '@/components/CanvasControls'
import { AudioCableEdge } from '@/components/edges/AudioCableEdge'
import { AttNode } from '@/components/nodes/AttNode'
import { ENVNode } from '@/components/nodes/ENVNode'
import { LFONode } from '@/components/nodes/LFONode'
import { MixNode } from '@/components/nodes/MixNode'
import { NoiseNode } from '@/components/nodes/NoiseNode'
import { OUTNode } from '@/components/nodes/OUTNode'
import { ScopeNode } from '@/components/nodes/ScopeNode'
import { VCANode } from '@/components/nodes/VCANode'
import { VCFNode } from '@/components/nodes/VCFNode'
import { VCONode } from '@/components/nodes/VCONode'
import type { VcfCurveModel } from '@/lib/audioEngine'
import { useSynthStore, isValidConnection } from '@/stores/synthStore'
import type { ModuleType, SynthNode } from '@/types'

const edgeTypes = { audioCable: AudioCableEdge }

type CanvasProps = {
  onTriggerEnv: (id: string) => void
  getSpectrum?: (nodeId: string) => Float32Array | null
  getSampleRate?: () => number
  getVcfCurveModel?: (nodeId: string) => VcfCurveModel | null
}

function FlowInner({
  onTriggerEnv,
  getSpectrum,
  getSampleRate,
  getVcfCurveModel,
}: CanvasProps) {
  const nodes = useSynthStore((s) => s.nodes)
  const edges = useSynthStore((s) => s.edges)
  const onNodesChange = useSynthStore((s) => s.onNodesChange)
  const onEdgesChange = useSynthStore((s) => s.onEdgesChange)
  const onConnect = useSynthStore((s) => s.onConnect)
  const addNode = useSynthStore((s) => s.addNode)
  const { screenToFlowPosition } = useReactFlow()
  const triggerRef = useRef(onTriggerEnv)
  triggerRef.current = onTriggerEnv
  const spectrumRef = useRef(getSpectrum)
  spectrumRef.current = getSpectrum
  const sampleRateRef = useRef(getSampleRate)
  sampleRateRef.current = getSampleRate
  const curveRef = useRef(getVcfCurveModel)
  curveRef.current = getVcfCurveModel

  const stableGetSpectrum = useCallback(
    (nodeId: string) => spectrumRef.current?.(nodeId) ?? null,
    [],
  )
  const stableGetSampleRate = useCallback(
    () => sampleRateRef.current?.() ?? 44100,
    [],
  )
  const stableGetVcfCurveModel = useCallback(
    (nodeId: string) => curveRef.current?.(nodeId) ?? null,
    [],
  )

  const nodeTypes: NodeTypes = useMemo(
    () => ({
      vco: VCONode,
      noise: NoiseNode,
      mix: MixNode,
      att: AttNode,
      vcf: (props: NodeProps) => (
        <VCFNode
          {...(props as NodeProps<SynthNode>)}
          getVcfCurveModel={stableGetVcfCurveModel}
        />
      ),
      vca: VCANode,
      out: OUTNode,
      lfo: LFONode,
      env: (props: NodeProps) => (
        <ENVNode
          {...(props as NodeProps<SynthNode>)}
          onTrigger={(id) => triggerRef.current(id)}
        />
      ),
      scope: (props: NodeProps) => (
        <ScopeNode
          {...(props as NodeProps<SynthNode>)}
          getSpectrum={stableGetSpectrum}
          getSampleRate={stableGetSampleRate}
        />
      ),
    }),
    [stableGetSpectrum, stableGetSampleRate, stableGetVcfCurveModel],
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
      isValidConnection={(c) => isValidConnection(c, nodes, edges)}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      onDragOver={onDragOver}
      onDrop={onDrop}
      fitView
      proOptions={{ hideAttribution: true }}
      defaultEdgeOptions={{ type: 'audioCable' }}
    >
      <Background gap={20} color="var(--border)" />
      <CanvasControls />
    </ReactFlow>
  )
}

export function PatchCanvas({
  onTriggerEnv,
  getSpectrum,
  getSampleRate,
  getVcfCurveModel,
}: CanvasProps) {
  return (
    <div
      data-testid="patch-canvas"
      className="h-full min-h-0 w-full flex-1 bg-canvas"
    >
      <ReactFlowProvider>
        <FlowInner
          onTriggerEnv={onTriggerEnv}
          getSpectrum={getSpectrum}
          getSampleRate={getSampleRate}
          getVcfCurveModel={getVcfCurveModel}
        />
      </ReactFlowProvider>
    </div>
  )
}
