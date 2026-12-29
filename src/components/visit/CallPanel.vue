<template>
  <div class="card mb-4">
    <div class="card-body">
      <div v-if="message" class="alert alert-warning" role="alert">{{ message }}</div>

      <div class="call-screen mb-3">
        <video ref="remote" autoplay playsinline></video>
        <div v-if="!showRemoteVideo" class="call-cover">{{ coverText }}</div>
        <video v-show="mode === 'video'" ref="local" class="call-self" autoplay playsinline muted></video>
      </div>

      <div class="btn-group mb-3">
        <button
          v-for="item in modes"
          :key="item.value"
          type="button"
          class="btn btn-sm"
          :class="item.value === mode ? 'btn-primary' : 'btn-outline-primary'"
          :disabled="switching"
          @click="setMode(item.value)"
        >
          <i class="bx" :class="item.icon"></i> {{ item.text }}
        </button>
      </div>
      <small class="text-muted ms-3">Slow internet? Choose audio or chat. The visit continues.</small>

      <div ref="chat" class="chat-box border rounded p-3 mb-3">
        <p v-if="!messages.length" class="text-muted mb-0">No messages yet.</p>
        <div v-for="item in messages" :key="item.id" class="mb-2" :class="{ 'text-end': item.mine }">
          <span class="d-inline-block rounded px-3 py-2 text-start" :class="item.mine ? 'bg-label-primary' : 'bg-label-secondary'">
            <span v-if="item.body">{{ item.body }}</span>
            <button v-if="item.has_file" type="button" class="btn btn-sm btn-link p-0 ms-2" @click="openFile(item)">Open file</button>
            <small class="d-block">{{ formatTime(item.created_at) }}</small>
          </span>
        </div>
      </div>

      <form class="d-flex gap-2" @submit.prevent="send(null)">
        <input v-model="text" class="form-control" placeholder="Write a message" aria-label="Message" maxlength="2000" />
        <label class="btn btn-outline-secondary mb-0" title="Send a file">
          <i class="bx bx-paperclip"></i>
          <input type="file" class="d-none" accept=".pdf,.jpg,.jpeg,.png" @change="sendFile" />
        </label>
        <button type="submit" class="btn btn-primary" :disabled="!text.trim() || sending">Send</button>
      </form>
    </div>
  </div>
</template>

<script>
import api, { readError } from '@/api'
import { formatTime } from '@/time'

const SYNC_MS = 2000
const randomId = () => Math.random().toString(36).slice(2) + Date.now().toString(36)
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export default {
  name: 'CallPanel',
  props: {
    visitId: { type: [Number, String], required: true },
    isDoctor: { type: Boolean, required: true }
  },
  emits: ['status'],
  data() {
    return {
      mode: 'chat',
      modes: [
        { value: 'video', text: 'Video', icon: 'bx-video' },
        { value: 'audio', text: 'Audio', icon: 'bx-microphone' },
        { value: 'chat', text: 'Chat only', icon: 'bx-chat' }
      ],
      other: null,
      connected: false,
      messages: [],
      text: '',
      message: '',
      sending: false,
      switching: false
    }
  },
  computed: {
    showRemoteVideo() {
      return this.connected && Boolean(this.other) && this.other.mode === 'video'
    },
    coverText() {
      const name = this.isDoctor ? 'patient' : 'doctor'
      if (!this.other) return `Waiting for the ${name}...`
      if (this.other.mode === 'chat') return `The ${name} is using chat only.`
      if (!this.connected) return 'Connecting...'
      return `Audio call. The camera of the ${name} is off.`
    }
  },
  created() {
    // These are browser objects, so they are kept out of data().
    this.peer = randomId()
    this.pc = null
    this.stream = null
    this.callId = ''
    this.offeredTo = ''
    this.outgoing = null
    this.badChecks = 0
    this.stopped = false
  },
  async mounted() {
    await this.setMode('video')
    this.loop()
  },
  beforeUnmount() {
    this.stopped = true
    this.stopTracks()
    if (this.pc) this.pc.close()
  },
  methods: {
    formatTime,
    stopTracks() {
      if (this.stream) this.stream.getTracks().forEach((track) => track.stop())
      this.stream = null
    },
    async setMode(mode) {
      this.switching = true
      this.stopTracks()
      try {
        if (mode !== 'chat') {
          this.stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: mode === 'video' ? { width: 640, height: 480 } : false
          })
        }
        this.mode = mode
      } catch (error) {
        this.switching = false
        this.message = mode === 'video' ? 'The camera is not available.' : 'The microphone is not available. You can use chat.'
        return this.setMode(mode === 'video' ? 'audio' : 'chat')
      }
      // The page may be closed while the browser asks for permission.
      if (this.stopped) return this.stopTracks()
      this.$refs.local.srcObject = this.stream
      this.badChecks = 0
      this.applyTracks()
      this.switching = false
    },
    // Changes what is sent without starting a new call.
    applyTracks() {
      if (!this.pc) return
      this.pc.getTransceivers().forEach((item) => {
        const kind = item.receiver.track.kind
        const track = this.stream ? this.stream.getTracks().find((one) => one.kind === kind) : null
        item.sender.replaceTrack(track || null)
      })
    },
    newConnection(id) {
      if (this.pc) this.pc.close()
      this.callId = id
      this.connected = false
      const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] })
      const remote = new MediaStream()
      this.$refs.remote.srcObject = remote
      pc.ontrack = (event) => remote.addTrack(event.track)
      pc.onconnectionstatechange = () => {
        if (pc !== this.pc) return
        this.connected = pc.connectionState === 'connected'
        // The doctor side calls again after a lost connection.
        if (pc.connectionState === 'failed') this.offeredTo = ''
      }
      this.pc = pc
      return pc
    },
    async finishDescription(pc, description) {
      await pc.setLocalDescription(description)
      // Wait for the network addresses, but not longer than 2.5 seconds.
      await Promise.race([
        wait(2500),
        new Promise((resolve) => {
          pc.onicegatheringstatechange = () => pc.iceGatheringState === 'complete' && resolve()
        })
      ])
      return pc.localDescription.sdp
    },
    async makeOffer(to) {
      this.offeredTo = to
      const pc = this.newConnection(randomId())
      const id = this.callId
      pc.addTransceiver('audio', { direction: 'sendrecv' })
      pc.addTransceiver('video', { direction: 'sendrecv' })
      this.applyTracks()
      const sdp = await this.finishDescription(pc, await pc.createOffer())
      this.outgoing = { id, to, type: 'offer', sdp }
    },
    async makeAnswer(offer) {
      const pc = this.newConnection(offer.id)
      await pc.setRemoteDescription({ type: 'offer', sdp: this.fixSdp(offer.sdp) })
      pc.getTransceivers().forEach((item) => {
        item.direction = 'sendrecv'
      })
      this.applyTracks()
      const sdp = await this.finishDescription(pc, await pc.createAnswer())
      this.outgoing = { id: offer.id, to: this.other.peer, type: 'answer', sdp }
    },
    // Laravel removes the last line break, but the browser needs it.
    fixSdp: (sdp) => `${sdp.trim()}\r\n`,
    async handleSignal(signal) {
      if (this.isDoctor) {
        if (this.other && this.other.peer !== this.offeredTo) return this.makeOffer(this.other.peer)
        const isAnswer = signal && signal.type === 'answer' && signal.id === this.callId
        if (isAnswer && this.pc.signalingState === 'have-local-offer') {
          await this.pc.setRemoteDescription({ type: 'answer', sdp: this.fixSdp(signal.sdp) })
        }
        return undefined
      }
      const isNewOffer = signal && signal.type === 'offer' && signal.to === this.peer && signal.id !== this.callId
      return isNewOffer && this.other ? this.makeAnswer(signal) : undefined
    },
    async sync() {
      const signal = this.outgoing
      const last = this.messages[this.messages.length - 1]
      const { data } = await api.post(`/visits/${this.visitId}/sync`, {
        peer: this.peer,
        mode: this.mode,
        after: last ? last.id : 0,
        signal
      })
      if (this.stopped) return
      if (signal === this.outgoing) this.outgoing = null

      const result = data.data
      this.other = result.other
      if (result.messages.length) {
        this.messages.push(...result.messages)
        this.$nextTick(() => {
          this.$refs.chat.scrollTop = this.$refs.chat.scrollHeight
        })
      }
      this.$emit('status', result.status)
      await this.handleSignal(result.signal)
    },
    async loop() {
      let count = 0
      while (!this.stopped) {
        try {
          await this.sync()
          if (this.message === 'Connection problem. Trying again...') this.message = ''
          count += 1
          if (count % 3 === 0) await this.checkQuality()
        } catch (error) {
          this.message = 'Connection problem. Trying again...'
        }
        await wait(SYNC_MS)
      }
    },
    // Three bad checks in a row change the call from video to audio.
    async checkQuality() {
      if (!this.connected || this.mode !== 'video') return
      const stats = await this.pc.getStats()
      let lost = 0
      stats.forEach((item) => {
        if (item.type === 'remote-inbound-rtp' && item.kind === 'video') lost = item.fractionLost || 0
      })
      this.badChecks = lost > 0.1 ? this.badChecks + 1 : 0
      if (this.badChecks >= 3) {
        await this.setMode('audio')
        this.message = 'Your internet is slow, so the call changed to audio.'
      }
    },
    async send(file) {
      const body = new FormData()
      if (file) body.append('file', file)
      else body.append('body', this.text)
      this.sending = true
      try {
        await api.post(`/visits/${this.visitId}/messages`, body)
        if (!file) this.text = ''
      } catch (error) {
        const { message, fields } = readError(error)
        this.message = message || Object.values(fields)[0][0]
      } finally {
        this.sending = false
      }
    },
    async sendFile(event) {
      const input = event.target
      if (input.files.length) await this.send(input.files[0])
      input.value = ''
    },
    async openFile(item) {
      try {
        const { data } = await api.get(`/messages/${item.id}/file`, { responseType: 'blob' })
        const url = URL.createObjectURL(data)
        window.open(url, '_blank')
        setTimeout(() => URL.revokeObjectURL(url), 60000)
      } catch (error) {
        this.message = 'The file could not be opened.'
      }
    }
  }
}
</script>