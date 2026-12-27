export const SIP_SECONDS = 6.5;
/** The pattern has finished gathering into the bean. */
export const GATHERED = 1.75;
/** The bean leaves the middle, then lands as the o. */
export const LEAVE = 2.1;
export const LAND = 2.78;
/** Letters spring up around the bean, nearest first. */
export const pop = (rank: number) => LAND + 0.03 + rank * 0.075;
export const SHINE = 3.7;
/** One last ripple runs through the bean. */
export const RIPPLE = 4.7;
