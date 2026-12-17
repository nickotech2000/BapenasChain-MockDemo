import { reactive } from 'vue'

// The vehicle IoT gateway's local rule engine and the sensor states it shares with the driver's phone.
// The gateway signs its readings with its own device key (in the store). Rules only raise alerts here;
// a person (or a rule set to auto-report) turns an alert into a signed issue record on the chain.
export const doors = reactive({}) // lotId -> 'closed' | 'open'
export const paired = reactive({}) // carrierId -> true once the driver's phone is paired with the gateway
export const raised = reactive({}) // `${lot}:${code}` -> true once an alert became an on-chain issue

export const FIRMWARE = '2.4.1'

// Alerts for the latest reading. `code` is the on-chain issue code when the alert can be recorded.
export function alertsOf(readings, door) {
  const r = readings.at(-1)
  const out = []
  if (r) {
    if (r.tempC > 35) out.push({ k: 'temp', code: 'tempExcursion', sev: 'high', v: r.tempC })
    if (r.shockG > 0.27) out.push({ k: 'shock', sev: 'low', v: r.shockG })
    if (r.battery < 20) out.push({ k: 'battery', sev: 'med', v: r.battery })
    if (!r.cov) out.push({ k: 'gap', sev: 'low', via: r.via })
  }
  if (door === 'open') out.push({ k: 'door', sev: 'med' })
  return out
}

export const doorOf = (lot) => doors[lot] || 'closed'
export const setDoor = (lot, v) => { doors[lot] = v }

// Uplink path used by the latest reading, for the diagram.
export function uplinkOf(readings) {
  const r = readings.at(-1)
  if (!r) return 'idle'
  return r.via
}
