// A stand-in for late.js: the callback of the late regions is kept for the snapshot to call with the towns.
export const onLate = (f) => { globalThis.__orthoAmerica = f; };
export const isLate = () => false;
export const ensurePlace = async () => {};
export const lateRegion = () => null;
