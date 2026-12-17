import { ref, computed, watch } from 'vue'
import { useChain, ACTORS, PUBKEYS, nodeOfActor } from '../stores/chain'
import { verify } from './crypto'
import { api } from './api'
import { buzz, missions } from './ui'
import { session, APPS } from './apps'
import { t } from './i18n'

const PIN = '1234' // demo PIN

// Everything an app on the phone shares: who is signed in, the PIN lock, the network pill, notices, the inbox of
// signed handover offers, and the outbox that syncs to the nearest node. Apps add their own screens on top.
export function useDeviceApp(appId, devId = 'A') {
  const c = useChain()
  const cfg = APPS[appId]
  const { me, locked, pin, pinBad } = session(devId, appId)

  const role = computed(() => ACTORS[me.value]?.role)
  const node = computed(() => (me.value ? nodeOfActor(me.value) : 'village'))
  const online = computed(() => c.s.link !== 'none')
  const busy = ref(false)

  // Lock screen
  function login(id) { me.value = id; locked.value = true; pin.value = ''; pinBad.value = false }
  function unlock() { locked.value = false; buzz(20); missions.value.signin = true }
  function key(d) {
    if (pin.value.length >= 4) return
    pin.value += d
    buzz(8)
    if (pin.value.length < 4) return
    if (pin.value === PIN) unlock()
    else { pinBad.value = true; buzz([40, 40, 40]); setTimeout(() => { pin.value = ''; pinBad.value = false }, 500) }
  }
  const backspace = () => { pin.value = pin.value.slice(0, -1) }
  const lock = () => { locked.value = true; pin.value = '' }
  const logout = () => { me.value = ''; locked.value = false }

  // Snackbar and the call to the mock API
  const notice = ref('')
  let noticeT = null
  function say(msg) { notice.value = msg; clearTimeout(noticeT); noticeT = setTimeout(() => { notice.value = '' }, 3800) }
  async function call(method, path, body) {
    busy.value = true
    try { return (await api(method, path, body)).data } catch (e) { say(t('ui.api.fail', { s: e.status })); buzz([30, 30]); return null } finally { busy.value = false }
  }

  // Airplane mode: the pill toggles the shared link; the banner offers the way back.
  const prevLink = ref('cellular')
  function toggleNet() {
    if (online.value) { prevLink.value = c.s.link; c.setLink('none') } else c.setLink(prevLink.value || 'cellular')
    buzz(12)
  }

  // Outbox: records signed on this phone that have not reached the chain yet.
  const mine = (e) => e.from === me.value || e.to === me.value
  const history = computed(() => c.s.events.filter(mine).slice().reverse())
  const waitingSync = computed(() => c.s.events.filter((e) => e.status === 'PHONE' && mine(e)).length)
  function sync() {
    busy.value = true
    setTimeout(() => { c.syncHub(node.value); busy.value = false; buzz([15, 40, 15]); missions.value.sync = true }, 600)
  }
  async function relay() { busy.value = true; await c.sendBatch(); busy.value = false }

  // Inbox: handover offers addressed to this person, with the sender's signature checked on arrival.
  const incoming = computed(() => c.s.offers.filter((o) => o.to === me.value))
  const sigOk = (o) => verify(o.sigFrom, o.id, PUBKEYS[o.from])
  const hot = ref('')
  const scanning = ref(false)
  function accept(o) { c.acceptOffer(o.id); buzz(25); missions.value.accept = true }
  function onScan(text) {
    scanning.value = false
    let o = null
    if (text) {
      const lotId = new URLSearchParams(text.split('?')[1] || '').get('lot')
      o = incoming.value.find((x) => x.lotId === lotId)
    } else o = incoming.value[0]
    if (!o) { say(t('ui.scan.none')); buzz([40, 40]); return }
    hot.value = o.id
    say(t('ui.scan.ok', { lot: o.lotId }))
    buzz(30)
    missions.value.scan = true
  }

  // Lots this person currently holds, newest first.
  const held = computed(() => c.lotIds.filter((id) => !c.lots[id][0].attack && c.ownerOf(id) === me.value).reverse())

  watch(() => me.value, () => { hot.value = '' })
  return { cfg, devId, me, locked, pin, pinBad, role, node, online, busy, login, unlock, key, backspace, lock, logout, notice, say, call, prevLink, toggleNet, history, waitingSync, sync, relay, incoming, sigOk, hot, scanning, accept, onScan, held }
}
