let ws = null
let heartbeatTimer = null
let reconnectTimer = null
let onMessageHandler = null
let onStatusChange = null
let shouldReconnect = true

const HEARTBEAT_INTERVAL = 15000
const RECONNECT_INTERVAL = 3000

function setHandlers({ onMessage, onStatus }) {
  onMessageHandler = onMessage
  onStatusChange = onStatus
}

function connect(url) {
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return
  shouldReconnect = true
  if (onStatusChange) onStatusChange('Connecting')
  try { console.log('WS connecting to', url) } catch (e) {}
  ws = new WebSocket(url)
  ws.onopen = () => {
    try { console.log('WS open') } catch (e) {}
    if (onStatusChange) onStatusChange('Connected')
    startHeartbeat()
    try { ws.send(JSON.stringify({ type: 'start_stream' })) } catch (e) {}
  }
  ws.onmessage = (evt) => {
    try {
      const data = JSON.parse(evt.data)
      try { console.log('WS message keys', typeof data === 'object' ? Object.keys(data) : data) } catch (e) {}
      // basic debug info
      // console.debug('ws:onmessage', typeof data === 'object' ? Object.keys(data) : data)
      if (onMessageHandler) onMessageHandler(data)
    } catch (e) {}
  }
  ws.onclose = (evt) => {
    try { console.warn('WS close', evt && evt.code, evt && evt.reason) } catch (e) {}
    stopHeartbeat()
    if (onStatusChange) onStatusChange('Disconnected')
    if (shouldReconnect) scheduleReconnect(url)
  }
  ws.onerror = (err) => {
    try { console.error('WS error', err) } catch (e) {}
  }
}

function disconnect() {
  shouldReconnect = false
  clearTimeout(reconnectTimer)
  reconnectTimer = null
  stopHeartbeat()
  onMessageHandler = null
  if (ws) {
    if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
      try { ws.close() } catch (e) {}
    }
    ws = null
  }
  if (onStatusChange) onStatusChange('Disconnected')
}

function startHeartbeat() {
  stopHeartbeat()
  heartbeatTimer = setInterval(() => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return
    ws.send(JSON.stringify({ type: 'heartbeat', ts: Date.now() }))
  }, HEARTBEAT_INTERVAL)
}

function stopHeartbeat() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer)
    heartbeatTimer = null
  }
}

function scheduleReconnect(url) {
  if (reconnectTimer || !shouldReconnect) return
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    connect(url)
  }, RECONNECT_INTERVAL)
}

export default {
  setHandlers,
  connect,
  disconnect
}
