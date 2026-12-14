import { hash } from './crypto'

const pair = (a, b) => hash(a + b)

// Returns { root, layers } for a list of leaf hashes.
export function buildTree(leaves) {
  if (!leaves.length) return { root: hash(''), layers: [[]] }
  const layers = [leaves.slice()]
  while (layers[layers.length - 1].length > 1) {
    const cur = layers[layers.length - 1]
    const next = []
    for (let i = 0; i < cur.length; i += 2) next.push(pair(cur[i], cur[i + 1] ?? cur[i]))
    layers.push(next)
  }
  return { root: layers[layers.length - 1][0], layers }
}

// Proof = list of { hash, left } siblings from leaf to root.
export function proofFor(layers, index) {
  const proof = []
  let i = index
  for (let l = 0; l < layers.length - 1; l++) {
    const sib = i % 2 === 0 ? i + 1 : i - 1
    proof.push({ hash: layers[l][sib] ?? layers[l][i], left: sib < i })
    i = Math.floor(i / 2)
  }
  return proof
}

export function verifyProof(leaf, proof, root) {
  let h = leaf
  for (const p of proof) h = p.left ? pair(p.hash, h) : pair(h, p.hash)
  return h === root
}
