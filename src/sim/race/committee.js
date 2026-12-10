import { startSequence } from '../course/judge';
import { cross } from '../course/geometry';
export const DEFAULT_COMMITTEE = {
    sequence: 'five-minute',
    prepFlag: 'P',
    prepFlagAfterRecall: 'U',
    generalRecall: { enabled: true, minBoats: 3, fraction: 0.3 },
    firstSubstituteS: 60,
    finishWindowS: 900,
    timeLimitS: 5400,
    maxRecalls: 3,
};
export class RaceCommittee {
    opts;
    attempt = 1;
    /** Signals of the current attempt (warning … start), for the course judges. */
    signals;
    log = [];
    flags = new Set();
    /** Boats disqualified under 30.3 (this attempt) or 30.4 (all attempts). */
    ufd = new Set();
    bfd = new Set();
    entries;
    firstFinish;
    finished = false;
    abandoned = false;
    xUp = false;
    fsDownAt;
    signalIdx = 0;
    triangle;
    lastT = 0;
    constructor(opts, entries, startLine, firstMark) {
        this.opts = opts;
        this.entries = entries;
        this.signals = startSequence(opts.startAt, opts.sequence);
        this.triangle = [startLine[0], startLine[1], firstMark];
    }
    get startTime() {
        return this.signals[this.signals.length - 1].t;
    }
    get prepFlag() {
        return this.attempt === 1 ? this.opts.prepFlag : this.opts.prepFlagAfterRecall;
    }
    /** True when the start of this attempt uses rule 30.3 or 30.4 (no individual recall). */
    get triangleRule() {
        return this.prepFlag !== 'P';
    }
    /** Is a point inside the starting triangle (line ends and first mark)? */
    inTriangle(p) {
        const [a, b, c] = this.triangle;
        const s1 = Math.sign(cross(a, b, p));
        const s2 = Math.sign(cross(b, c, p));
        const s3 = Math.sign(cross(c, a, p));
        return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0);
    }
    emit(t, name, sounds, long = false) {
        const s = { t, name, sounds, long, attempt: this.attempt };
        this.log.push(s);
        return s;
    }
    /**
     * Advance to time t. `status` describes every boat after this step; `hulls` gives their hull reference
     * points (for the U/black-flag triangle). Returns signals made in this step; a 'general-recall' means the
     * caller must restart the course judges with the new `signals`.
     */
    update(t, status, hulls) {
        const out = [];
        this.lastT = t;
        if (this.finished || this.abandoned)
            return out;
        // Starting sequence of the current attempt.
        while (this.signalIdx < this.signals.length && t >= this.signals[this.signalIdx].t - 1e-9) {
            const sig = this.signals[this.signalIdx++];
            switch (sig.name) {
                case 'warning':
                    this.flags.add('class');
                    out.push(this.emit(t, 'warning', 1));
                    break;
                case 'preparatory':
                    this.flags.add(this.prepFlag);
                    out.push(this.emit(t, 'preparatory', 1));
                    break;
                case 'one-minute':
                    // A one-minute sequence has no warning or preparatory signal: the class flag goes up now.
                    this.flags.add('class');
                    this.flags.delete(this.prepFlag);
                    out.push(this.emit(t, 'one-minute', 1, true));
                    break;
                case 'start': {
                    this.flags.delete('class');
                    out.push(this.emit(t, 'start', 1));
                    const ocs = status.filter((s) => s.ocs && !this.ufd.has(s.id) && !this.bfd.has(s.id));
                    const n = this.entries.length;
                    const gr = this.opts.generalRecall;
                    if (gr.enabled && this.attempt <= this.opts.maxRecalls && ocs.length >= Math.max(gr.minBoats, Math.ceil(gr.fraction * n))) {
                        this.flags.add('first-substitute');
                        out.push(this.emit(t, 'general-recall', 2));
                        this.fsDownAt = t + this.opts.firstSubstituteS;
                    }
                    else if (ocs.length > 0 && !this.triangleRule) {
                        this.flags.add('X');
                        this.xUp = true;
                        out.push(this.emit(t, 'individual-recall', 1));
                    }
                    break;
                }
            }
        }
        // U / black flag: the triangle in the last minute before the start.
        if (this.triangleRule && !this.recalling && t <= this.startTime + 1e-9 && t >= this.startTime - 60 - 1e-9) {
            for (const s of status) {
                if (this.ufd.has(s.id) || this.bfd.has(s.id))
                    continue;
                if (hulls(s.id).some((p) => this.inTriangle(p)))
                    (this.prepFlag === 'black' ? this.bfd : this.ufd).add(s.id);
            }
        }
        // X flag down when every OCS boat has returned, or four minutes after the start.
        if (this.xUp && (t >= this.startTime + 240 - 1e-9 || status.every((s) => !s.ocs))) {
            this.xUp = false;
            this.flags.delete('X');
            out.push(this.emit(t, 'x-down', 0));
        }
        // First Substitute down; the new warning signal one minute later.
        if (this.fsDownAt !== undefined && t >= this.fsDownAt - 1e-9) {
            this.flags.delete('first-substitute');
            out.push(this.emit(t, 'first-substitute-down', 1));
            const lead = this.opts.sequence === 'five-minute' ? 300 : this.opts.sequence === 'three-minute' ? 180 : 60;
            const nextStart = Math.round(t + 60 + lead);
            this.fsDownAt = undefined;
            this.attempt += 1;
            this.ufd.clear(); // a U-flag disqualification does not stand if the race is restarted (30.3)
            this.signals = startSequence(nextStart, this.opts.sequence);
            this.signalIdx = 0;
        }
        // Finishing.
        if (this.firstFinish === undefined) {
            const f = status.filter((s) => s.finished && s.finishTime !== undefined).map((s) => s.finishTime);
            if (f.length)
                this.firstFinish = Math.min(...f);
        }
        const windowClosed = this.firstFinish !== undefined && t >= this.firstFinish + this.opts.finishWindowS;
        const limit = t >= this.startTime + this.opts.timeLimitS;
        const allDone = t > this.startTime && status.every((s) => s.finished || s.retired || this.bfd.has(s.id) || this.ufd.has(s.id));
        if (this.signalIdx >= this.signals.length && this.fsDownAt === undefined && (windowClosed || limit || allDone))
            this.finished = true;
        return out;
    }
    /** Is a general recall in progress (from the recall to the next warning signal)? */
    get recalling() {
        return this.fsDownAt !== undefined || (this.attempt > 1 && this.signalIdx === 0);
    }
    /** Abandon the race (e.g. the user stops it). */
    abandon() {
        this.abandoned = true;
    }
    /** Time of the next scheduled signal of the starting sequence (or undefined). */
    nextSignal(t = this.lastT) {
        return this.signals.find((s) => s.t > t + 1e-9);
    }
    /** Results under Appendix A low point (A4, A5.2), for the boats' current status. */
    results(status) {
        const n = this.entries.length;
        const dnfPoints = n + 1;
        const fin = status
            .filter((s) => s.finished && !this.ufd.has(s.id) && !this.bfd.has(s.id))
            .sort((a, b) => a.finishTime - b.finishTime);
        const rows = fin.map((s, i) => ({ place: i + 1, id: s.id, code: 'FIN', points: i + 1, finishTime: s.finishTime, elapsed: s.finishTime - this.startTime }));
        for (const s of status) {
            if (rows.some((r) => r.id === s.id))
                continue;
            let code;
            if (this.bfd.has(s.id))
                code = 'BFD';
            else if (this.ufd.has(s.id))
                code = 'UFD';
            else if (s.retired)
                code = 'RET';
            else if (!s.started)
                code = s.wasOcs ? 'OCS' : 'DNS';
            else
                code = 'DNF';
            rows.push({ place: null, id: s.id, code, points: dnfPoints });
        }
        return rows;
    }
}
