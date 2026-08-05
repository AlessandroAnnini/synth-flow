/**
 * Web MIDI input - notes + absolute CC, port-aware for dual controllers.
 * Best practices: secure context, user-gesture permission, sysex off,
 * note-on vel 0 = note-off, statechange hot-plug, stuck-note cleanup.
 */

export type MidiPortInfo = { id: string; name: string }

export type MidiCcMessage = {
  portId: string
  channel: number
  cc: number
  value: number
}

export type MidiHandlers = {
  noteOn: (midi: number, velocity: number, portId: string) => void
  noteOff: (midi: number, portId: string) => void
  allNotesOff: () => void
  controlChange: (msg: MidiCcMessage) => void
}

export type MidiRoleIds = {
  keyboardPortId: string | null
  controlPortId: string | null
}

export type MidiSession = {
  disconnect: () => void
  listInputs: () => MidiPortInfo[]
  setRoles: (roles: MidiRoleIds) => void
  getRoles: () => MidiRoleIds
}

export function midiSupported(): boolean {
  return typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator
}

export type ParsedMidi =
  | { type: 'noteOn'; midi: number; velocity: number }
  | { type: 'noteOff'; midi: number }
  | { type: 'allNotesOff' }
  | { type: 'cc'; channel: number; cc: number; value: number }
  | null

/** Pure parse of a raw MIDI packet (no port). */
export function parseMidiBytes(data: Uint8Array): ParsedMidi {
  if (data.length < 1) return null
  const status = data[0]!
  const cmd = status & 0xf0
  const channel = status & 0x0f
  const d1 = data[1] ?? 0
  const d2 = data[2] ?? 0

  if (cmd === 0xb0) {
    if (d1 === 123) return { type: 'allNotesOff' }
    return { type: 'cc', channel, cc: d1, value: d2 }
  }
  if (cmd === 0x90) {
    if (d2 > 0) return { type: 'noteOn', midi: d1, velocity: d2 / 127 }
    return { type: 'noteOff', midi: d1 }
  }
  if (cmd === 0x80) return { type: 'noteOff', midi: d1 }
  return null
}

/**
 * Decide whether a port should deliver notes and/or CC given role assignment.
 * - Both roles null + 1 input → notes + CC
 * - Both roles null + many inputs → notes + CC on all (until user assigns)
 * - keyboard only → notes; control only → CC; same port for both → notes + CC
 */
export function portMessageKinds(
  portId: string,
  roles: MidiRoleIds,
  inputCount: number,
): { notes: boolean; cc: boolean } {
  const { keyboardPortId, controlPortId } = roles
  if (!keyboardPortId && !controlPortId) {
    return { notes: true, cc: true }
  }
  const isKb = keyboardPortId === portId
  const isCtrl = controlPortId === portId
  if (isKb && isCtrl) return { notes: true, cc: true }
  if (isKb) return { notes: true, cc: false }
  if (isCtrl) return { notes: false, cc: true }
  // Assigned roles exist but this port is neither - ignore
  if (keyboardPortId || controlPortId) {
    // If only one role set, other ports: allow the unset kind from unassigned?
    // Spec: ignore ports that aren't the assigned role when roles are set.
    return { notes: false, cc: false }
  }
  void inputCount
  return { notes: true, cc: true }
}

export function dispatchParsed(
  parsed: ParsedMidi,
  portId: string,
  kinds: { notes: boolean; cc: boolean },
  handlers: MidiHandlers,
): void {
  if (!parsed) return
  if (parsed.type === 'allNotesOff') {
    if (kinds.notes) handlers.allNotesOff()
    return
  }
  if (parsed.type === 'cc') {
    if (!kinds.cc) return
    handlers.controlChange({
      portId,
      channel: parsed.channel,
      cc: parsed.cc,
      value: parsed.value,
    })
    return
  }
  if (!kinds.notes) return
  if (parsed.type === 'noteOn') {
    handlers.noteOn(parsed.midi, parsed.velocity, portId)
  } else if (parsed.type === 'noteOff') {
    handlers.noteOff(parsed.midi, portId)
  }
}

export async function connectMidiInputs(
  handlers: MidiHandlers,
  onInputsChanged?: (inputs: MidiPortInfo[]) => void,
): Promise<MidiSession> {
  if (!midiSupported()) {
    throw new Error('Web MIDI is not supported in this browser')
  }

  const access = await navigator.requestMIDIAccess({ sysex: false })
  const bound = new Map<string, (e: MIDIMessageEvent) => void>()
  let roles: MidiRoleIds = { keyboardPortId: null, controlPortId: null }

  const listInputs = (): MidiPortInfo[] =>
    [...access.inputs.values()]
      .filter((i) => i.state === 'connected')
      .map((i) => ({ id: i.id, name: i.name || i.id }))

  const attach = (input: MIDIInput) => {
    if (bound.has(input.id)) return
    const onmsg = (e: MIDIMessageEvent) => {
      if (!e.data) return
      const parsed = parseMidiBytes(e.data)
      const kinds = portMessageKinds(input.id, roles, listInputs().length)
      dispatchParsed(parsed, input.id, kinds, handlers)
    }
    input.addEventListener('midimessage', onmsg)
    bound.set(input.id, onmsg)
  }

  const detach = (input: MIDIInput) => {
    const onmsg = bound.get(input.id)
    if (!onmsg) return
    input.removeEventListener('midimessage', onmsg)
    bound.delete(input.id)
  }

  for (const input of access.inputs.values()) attach(input)
  onInputsChanged?.(listInputs())

  const onState = (ev: MIDIConnectionEvent) => {
    const port = ev.port
    if (!port || port.type !== 'input') return
    if (port.state === 'connected') attach(port as MIDIInput)
    if (port.state === 'disconnected') {
      detach(port as MIDIInput)
      handlers.allNotesOff()
    }
    onInputsChanged?.(listInputs())
  }
  access.addEventListener('statechange', onState)

  return {
    listInputs,
    setRoles: (next) => {
      roles = next
    },
    getRoles: () => roles,
    disconnect: () => {
      access.removeEventListener('statechange', onState)
      for (const input of access.inputs.values()) detach(input)
      handlers.allNotesOff()
    },
  }
}

/** @deprecated test helper - prefer parseMidiBytes + dispatchParsed */
export function _parseMidiMessage(
  data: Uint8Array,
  handlers: {
    noteOn: (midi: number, velocity: number) => void
    noteOff: (midi: number) => void
    allNotesOff: () => void
    controlChange?: (msg: MidiCcMessage) => void
  },
  portId = 'test',
): void {
  const parsed = parseMidiBytes(data)
  dispatchParsed(parsed, portId, { notes: true, cc: true }, {
    noteOn: (m, v) => handlers.noteOn(m, v),
    noteOff: (m) => handlers.noteOff(m),
    allNotesOff: () => handlers.allNotesOff(),
    controlChange: (msg) => handlers.controlChange?.(msg),
  })
}
