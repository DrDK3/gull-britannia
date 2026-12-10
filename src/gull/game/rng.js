/** A small seeded random number generator (mulberry32), so a mission plays the same way from the same seed. */
export class Rng {
    s;
    constructor(seed = 1) {
        this.s = seed >>> 0 || 1;
    }
    next() {
        let t = (this.s += 0x6d2b79f5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    range(a, b) {
        return a + (b - a) * this.next();
    }
    pick(arr) {
        return arr[Math.floor(this.next() * arr.length)];
    }
}
