import { NODES } from '../stores/chain'

// Which store holds the full (off-chain) record of an event, following the data slide: SQLite on devices,
// PostgreSQL on nodes, MongoDB for lab reports, IoT/telemetry logs and customs manifests.
export function storeOf(e) {
  if (e.status === 'PHONE') return 'sqlite'
  if (e.type === 'ATTEST' || e.step === 'Ship' || e.step === 'Export') return 'mongo'
  return 'postgres'
}

export const tierOf = (kind) => NODES[kind]?.tier ?? 0
