// The organisations that run or use the network, each with its own console. `roles` lists the website accounts that land on it.
export const ORGS = [
  { id: 'village', icon: '🏡', color: '#1a8a4a', roles: ['village'] },
  { id: 'lab', icon: '🧪', color: '#7a3fb0', roles: ['lab'] },
  { id: 'validators', icon: '🛡️', color: '#10264a', roles: [] },
  { id: 'cartenz', icon: '⚙️', color: '#0f7b88', roles: ['cartenz'] },
  { id: 'government', icon: '🏛️', color: '#c8102e', roles: ['government'] },
  { id: 'soe', icon: '🏢', color: '#c27c0e', roles: ['soe'] }
]
export const ORG_IDS = ORGS.map((o) => o.id)
// Where each account lands after signing in.
export const HOME_OF_ROLE = { cartenz: '/org/cartenz', government: '/org/government', soe: '/org/soe', village: '/org/village', lab: '/org/lab' }
