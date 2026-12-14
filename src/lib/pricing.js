import { reactive } from 'vue'
// Illustrative price assumptions per coconut (copra-equivalent, USD). Not market data: edit them in the Value page.
// Rule of thumb used: about 5,500 mature nuts make 1 tonne of copra; a 40 ft container carries about 24 tonnes of copra.
export const EUR_PER_USD = 0.92
export const NUTS_PER_TONNE = 5500
export const NUTS_PER_CONTAINER = NUTS_PER_TONNE * 24
export const KG_PER_NUT = 0.6

// Price of one coconut at each custody step, and the transport cost to reach the next step.
export const STAGES = [
  { k: 'farm', price: 0.1, haul: 0.004 },
  { k: 'collector', price: 0.12, haul: 0.006 },
  { k: 'mill', price: 0.19, haul: 0.005 },
  { k: 'warehouse', price: 0.2, haul: 0.008 },
  { k: 'port', price: 0.215, haul: 0.021 }, // haul = sea freight share to the buyer port
  { k: 'buyer', price: 0.25, haul: 0 }
]

export const money = (usd, cur = 'USD', digits = 3) => {
  const v = cur === 'EUR' ? usd * EUR_PER_USD : usd
  return (cur === 'EUR' ? '€' : '$') + v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}
export const nutsOfKg = (kg) => Math.round(kg / KG_PER_NUT)

// Shared, editable copy used by the Value page, the lot passport and the fair-share bar.
export const stages = reactive(STAGES.map((s) => ({ ...s })))
