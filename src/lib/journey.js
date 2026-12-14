import { ref } from 'vue'

// Kept outside the component so the journey survives opening the verifier and coming back.
export const stage = ref(0)
export const lot = ref('')
export const storyStep = ref(0)
export const storyLot = ref('')
