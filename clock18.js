// v28.3: the planner's clock counts work, not seconds. Every device explores the
// same number of layouts and finds the same plan; a slow phone only takes longer.
// One "ms" here is RATE units of work (on a computer close to a real ms).
// weights are microseconds per call measured on a computer (cpu profile);
// 800 of them make one planner ms: on a computer the search takes as long as
// before (checked on all 39 reference sets: same results, same time)
const RATE=+(globalThis.process?.env?.DBG_RATE||800);
let work=0;
export const COUNT18=globalThis.process?.env?.DBG_CLOCK?new Map():null;
export const tick18=(n,name)=>{work+=n;if(COUNT18)COUNT18.set(name,(COUNT18.get(name)||0)+1)};
export const now18=()=>work/RATE;
