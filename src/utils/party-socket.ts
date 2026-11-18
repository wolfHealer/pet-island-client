import { getApiBase } from '@/api/request'
import { getToken } from '@/utils/token'
import type { Coordinates, PartyMemberStatus, PartySocketEvent } from '@/types/party'

type EventHandler = (event: PartySocketEvent) => void
type StateHandler = (connected: boolean) => void

function getPartySocketBase(): string {
  return getApiBase().replace(/^http/, 'ws')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object'
}

/** 新模块事件是 { type, event, seq, data } 信封，旧大厅事件仍是扁平 { event, ... } */
export function normalizePartySocketEvent(payload: unknown): PartySocketEvent {
  if (!isRecord(payload)) return payload as PartySocketEvent
  const data = payload.data
  if (
    typeof payload.event === 'string' &&
    typeof payload.type === 'string' &&
    isRecord(data)
  ) {
    return {
      event: payload.event,
      type: payload.type,
      seq: payload.seq,
      timestamp: payload.timestamp,
      ...data
    } as PartySocketEvent
  }
  return payload as PartySocketEvent
}

export class PartySocket {
  private task: UniApp.SocketTask | null = null
  private closedByUser = false
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null

  constructor(
    private readonly partyId: number,
    private readonly onEvent: EventHandler,
    private readonly onState?: StateHandler
  ) {}

  connect() {
    const token = getToken()
    if (!token || this.task) return
    this.closedByUser = false
    const url = `${getPartySocketBase()}/ws/parties/${this.partyId}?token=${encodeURIComponent(token)}`
    const task = uni.connectSocket({
      url,
      complete: () => {}
    }) as unknown as UniApp.SocketTask
    this.task = task

    task.onOpen(() => {
      this.onState?.(true)
      this.send({ event: 'ping' })
    })
    task.onMessage((message: { data: string | ArrayBuffer }) => {
      try {
        const payload =
          typeof message.data === 'string' ? JSON.parse(message.data) : message.data
        this.onEvent(normalizePartySocketEvent(payload))
      } catch {
        console.warn('[party-ws] invalid message', message.data)
      }
    })
    task.onError(() => {
      this.onState?.(false)
    })
    task.onClose(() => {
      this.task = null
      this.onState?.(false)
      if (!this.closedByUser) {
        this.reconnectTimer = setTimeout(() => this.connect(), 3000)
      }
    })
  }

  send(payload: Record<string, unknown>) {
    this.task?.send({
      data: JSON.stringify(payload)
    })
  }

  sendLocation(location: Coordinates) {
    this.send({ event: 'location', ...location })
  }

  sendStatus(status: PartyMemberStatus, location?: Coordinates) {
    this.send({ event: 'status', status, ...location })
  }

  close() {
    this.closedByUser = true
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this.reconnectTimer = null
    this.task?.close({})
    this.task = null
    this.onState?.(false)
  }
}
