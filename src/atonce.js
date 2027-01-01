// Work that is written as a generator, with pauses, done in one go.
export const atOnce = w => { let r; do r = w.next(); while (!r.done); return r.value; };
