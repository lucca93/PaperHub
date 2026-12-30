// Form of an event and of an answer. Only writing aids, the meaning of the fields is in the header of ereignisse.mjs.
export const E = (id, scene, regions, from, title, text, options, more) =>
    Object.assign({ id, scene, regions, from, to: 99, once: false, when: null, weight: 1, gap: 3, title, text, options }, more || {})
export const O = (text, more) => Object.assign({ text, need: null, cost: null, test: null, good: null, bad: null }, more)
