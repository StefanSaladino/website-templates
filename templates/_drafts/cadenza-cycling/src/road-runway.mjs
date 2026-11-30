// Viewport-normalized native scroll runway. Clock progress is independent of this geometry.
export const ROAD_START=.99;
export const SPEED_BASE=.98;
export const SPEED_SPAN=.09;
export const RUNWAY=4;
export function speedPosition(travel){return (travel-SPEED_BASE)/SPEED_SPAN}
export function roadParallax(travel){const p=Math.min(1,Math.max(0,(travel-ROAD_START)/(RUNWAY-1-ROAD_START)));return -24*p*p*(3-2*p)}
