/**
 * Gull Britannia: (the lead; owner, 12 December 2026: "make people's movement more natural and less stunted") how a
 * person walks and runs. The figure had a pendulum for each leg (the hip swung through a sine, the stance leg straight,
 * the arms two rigid sticks) and a bob that rose as the legs spread, so at every step both feet left the ground and
 * slid; a run was the same stride at 275 steps a minute.
 *
 * Here each foot is planted: from the heel's strike it stays where it was put while the body passes over it (the
 * foot rolls from the heel to the toe), then swings through with the knee bent. The legs are solved to their ankles
 * (two links of equal length), the pelvis rides at the height the legs can reach, lowest as the weight changes feet
 * and highest over the standing leg, and the hips, shoulders, arms and elbows answer the legs as a walker's do.
 * A run has a shorter stance, both feet off the ground between, a longer stride, the heel high behind and the elbows
 * bent. A stride of nothing is standing still, so a walker stops and starts without a jump.
 *
 * `GAIT_GLSL` is the working, in the scalar part of GLSL that is also JavaScript (tests/gull/gait.test.ts runs these
 * very lines): it reads `gPh` (the gait's phase, radians: one turn a stride, the right heel striking at 0), `gS` (the
 * stride, metres of the figure at its built stature: two steps) and `gRun` (0 walking, 1 running), and leaves the
 * joints' angles (radians; a positive turn about x swings a hanging limb forward), `gRise` (the pelvis above its
 * standing height, m: a walker's never above it, a runner's 3 cm at most, from the toe) and the trunk's turns. Figures: a comfortable adult walk is a stride of about
 * 1.4 m at 1.35 m/s, 115 steps a minute, the stance about 62 per cent of the cycle, the pelvis rising and falling
 * 4 to 5 cm, the knee bending about 60 degrees in the swing; a run at 3.2 m/s about 170 steps a minute (E: the usual
 * textbook figures for level walking, stated from memory rather than from a source fetched for this file).
 */

/** The leg and the foot as the figure is built (src/render/people.ts PERSON; m). */
export const LEG = {
  /** Hip to knee, and knee to ankle. */
  link: 0.4,
  /** The ankle above the sole. */
  ankle: 0.07,
  /** The sole behind the ankle (the heel) and ahead of it (the toe). */
  heel: 0.08,
  toe: 0.16,
  /** The hip standing. */
  hip: 0.87,
  /** A foot's vertices are those of the shin's part below this height at rest. */
  footTop: 0.075,
  /** The elbow's height at rest: an arm's vertices below it are the forearm's. */
  elbow: 1.1,
} as const;

/** A stride (m, two steps) for a speed over the ground (m/s) and the person's scale: longer and quicker together. */
export function strideFor(speed: number, scale = 1, run = false): number {
  if (speed < 0.06) return 0;
  const s = STRIDE.k * Math.sqrt(speed * scale);
  return Math.min(s, (run ? STRIDE.maxRun : STRIDE.maxWalk) * scale);
}

/** stride = k √(speed × scale): 1.42 m at 1.35 m/s (114 steps a minute), 2.18 m at 3.2 m/s (176). */
export const STRIDE = { k: 1.22, maxWalk: 1.7, maxRun: 2.35 } as const;

const f = (x: number) => x.toFixed(4);

/** A runner's knee (radians of bend): at the strike, as the toe leaves, and how much more in the middle of the stance. */
const RUN = { strike: 0.28, off: 0.7, give: 0.5 } as const;

/** See the header. Scalars only; every name begins with `g`. */
export const GAIT_GLSL = /* glsl */ `
  float gA = smoothstep(0.0, 0.45, gS);
  // The stance's share of the cycle (less at a long stride), where the flat foot is at the strike (in strides ahead
  // of the hip), the foot's pitch at the strike (toe up) and at its leaving (heel up), when the heel begins to rise,
  // and the ankle's lift in the swing.
  float gSF = mix(0.62 - 0.04 * smoothstep(1.2, 1.7, gS), 0.36, gRun);
  float gF0 = mix(0.25, 0.136, gRun);
  float gPon = mix(0.31, 0.1, gRun) * gA;
  float gPoff = mix(mix(0.8, 1.12, smoothstep(0.9, 1.7, gS)), 1.05, gRun) * gA;
  float gHeel = mix(gSF - 0.17, 0.12, gRun);
  float gLift = mix(0.06, 0.24, gRun) * gA;
  float gUR = fract(gPh / 6.2831853);
  float gUL = fract(gUR + 0.5);
  // The ankle at the heel's strike and at the toe's leaving, ahead of the hip and above the ground.
  float gA1x = gS * gF0 - ${f(LEG.heel)} + ${f(LEG.heel)} * cos(gPon) - ${f(LEG.ankle)} * sin(gPon);
  float gA1y = ${f(LEG.heel)} * sin(gPon) + ${f(LEG.ankle)} * cos(gPon);
  float gA0x = gS * (gF0 - gSF) + ${f(LEG.toe)} - ${f(LEG.toe)} * cos(gPoff) + ${f(LEG.ankle)} * sin(gPoff);
  float gA0y = ${f(LEG.ankle)} * cos(gPoff) + ${f(LEG.toe)} * sin(gPoff);
  float gSwM = -gS * (1.0 - gSF);
${['R', 'L'].map(plant).join('')}
  // The pelvis rides on the leg that struck last. Walking: that knee gives a little under the weight and straightens
  // as the body passes over the foot, and by the other heel's strike the pelvis is down where the new leg can reach.
  float gUl = gUR < 0.5 ? gUR : gUL;
  float gLx = gUR < 0.5 ? gSxR : gSxL;
  float gLy = gUR < 0.5 ? gSyR : gSyL;
  float gR0 = ${f(LEG.link * 2)} * cos(0.035 * gA);
  float gHsW = gA1y + sqrt(max(0.01, gR0 * gR0 - gA1x * gA1x));
  float gFlexA = gA * (0.07 + 0.2 * smoothstep(0.0, 0.12, gUl) * (1.0 - smoothstep(0.12, 0.32, gUl)));
  // By the other heel's strike (half a stride on) this knee has bent as far as brings the pelvis down to where the new
  // leg can reach; it begins gently, since a nearly straight leg shortens very little as it starts to bend.
  float gP5 = -gPoff * smoothstep(gHeel, gSF, 0.5);
  float gX5 = gS * (gF0 - 0.5) - ${f(LEG.ankle)} * sin(gP5) + ${f(LEG.toe)} * (1.0 - cos(gP5));
  float gY5 = ${f(LEG.ankle)} * cos(gP5) - ${f(LEG.toe)} * sin(gP5);
  float gFlex5 = 2.0 * acos(min(1.0, sqrt(gX5 * gX5 + (gHsW - gY5) * (gHsW - gY5)) / ${f(LEG.link * 2)}));
  float gT5 = clamp((gUl - 0.3) / 0.2, 0.0, 1.0);
  float gFlexW = gUl < 0.3 ? gFlexA : mix(0.0756 * gA, gFlex5, gT5 * gT5);
  float gRw = ${f(LEG.link * 2)} * cos(0.5 * gFlexW);
  float gHw = gLy + sqrt(max(0.01, gRw * gRw - gLx * gLx));
  // Running: the knee is a little bent at the strike, gives at once and deeply through the short stance, and
  // straightens fast at the last as the toe pushes off (still bent as it leaves); the body is thrown up from the toe
  // and comes down a little lower on the other foot.
  float gTr = clamp(gUl / gSF, 0.0, 1.0);
  float gTs = max(0.0, sin(3.14159265 * gTr));
  float gRr = ${f(LEG.link * 2)} * cos(0.5 * gA * (mix(${f(RUN.strike)}, ${f(RUN.off)}, gTr) + ${f(RUN.give / 2)} * (gTs + sqrt(gTs))));
  float gRr1 = ${f(LEG.link * 2)} * cos(${f(RUN.strike / 2)} * gA);
  float gRr2 = ${f(LEG.link * 2)} * cos(${f(RUN.off / 2)} * gA);
  float gHsR = gA1y + sqrt(max(0.01, gRr1 * gRr1 - gA1x * gA1x));
  float gHtR = gA0y + sqrt(max(0.01, gRr2 * gRr2 - gA0x * gA0x));
  float gFl = clamp((gUl - gSF) / (0.5 - gSF), 0.0, 1.0);
  float gHrun = gUl < gSF ? gLy + sqrt(max(0.01, gRr * gRr - gLx * gLx)) : mix(gHtR, gHsR, gFl) + (gHtR - gHsR + 0.03 * gA) * gFl * (1.0 - gFl);
  float gH = mix(gHw, gHrun, gRun);
  // The farthest a swinging leg reaches is what it reaches at its strike.
  float gRs = mix(gR0, gRr1, gRun);
${['R', 'L'].map(swing).join('')}
  float gRise = gH - ${f(LEG.hip)};
${['R', 'L'].map(reach).join('')}
  // The trunk: the hips turn with the leading leg and the shoulders against them; the body leans a little over the
  // standing leg and into its going.
  float gStep = min(1.0, gS / 1.4);
  float gTwist = gA * gStep * mix(0.08, 0.13, gRun) * cos(6.2831853 * gUR);
  float gRoll = -gA * 0.035 * sin(6.2831853 * (gUR - 0.05));
  float gLean = gA * mix(0.03 + 0.035 * gStep, 0.2, gRun);
  // The arms swing against the legs from the shoulder, the elbow bending as the hand comes forward.
  float gSwing = gStep * mix(0.36, 0.6, gRun);
  float gArmR = gA * (-gSwing * cos(6.2831853 * gUR) - 0.04 + 0.25 * gRun);
  float gArmL = gA * (gSwing * cos(6.2831853 * gUR) - 0.04 + 0.25 * gRun);
  float gElbR = gA * mix(0.2 + 0.34 * (0.5 - 0.5 * cos(6.2831853 * gUR)), 1.35 + 0.3 * (0.5 - 0.5 * cos(6.2831853 * gUR)), gRun);
  float gElbL = gA * mix(0.2 + 0.34 * (0.5 + 0.5 * cos(6.2831853 * gUR)), 1.35 + 0.3 * (0.5 + 0.5 * cos(6.2831853 * gUR)), gRun);
`;

/** One leg's foot: its pitch (toe up), and where its ankle is while it is planted. */
function plant(X: string): string {
  const u = `gU${X}`;
  return `
  float gSt${X} = step(${u}, gSF);
  float gSw${X} = clamp((${u} - gSF) / (1.0 - gSF), 0.0, 1.0);
  float gP${X} = mix(mix(-gPoff, gPon, smoothstep(0.15, 0.9, gSw${X})), gPon * (1.0 - smoothstep(0.0, 0.1, ${u})) - gPoff * smoothstep(gHeel, gSF, ${u}), gSt${X});
  // Planted: on the heel while the toe is up, on the toe once the heel is.
  float gFf${X} = gS * (gF0 - ${u});
  float gSx${X} = gFf${X} - ${f(LEG.ankle)} * sin(gP${X}) + (gP${X} > 0.0 ? ${f(LEG.heel)} * (cos(gP${X}) - 1.0) : ${f(LEG.toe)} * (1.0 - cos(gP${X})));
  float gSy${X} = ${f(LEG.ankle)} * cos(gP${X}) + (gP${X} > 0.0 ? ${f(LEG.heel)} * sin(gP${X}) : -${f(LEG.toe)} * sin(gP${X}));
`;
}

/**
 * One leg's ankle in the swing, and so its ankle: from where it left to where it will land, as fast at each end as the
 * ground it leaves and meets. A walker's foot is carried just over the ground; a runner's hangs from the hip, the
 * heel thrown up behind, and comes down with the body. Neither is put further off than the leg reaches at its strike
 * (the knee would straighten and then snap back as the foot landed).
 */
function swing(X: string): string {
  return `
  float gC${X} = gSw${X} * gSw${X};
  float gD${X} = gC${X} * gSw${X};
  float gWx${X} = (2.0 * gD${X} - 3.0 * gC${X} + 1.0) * gA0x + (gD${X} - 2.0 * gC${X} + gSw${X}) * gSwM + (3.0 * gC${X} - 2.0 * gD${X}) * gA1x + (gD${X} - gC${X}) * gSwM;
  float gWg${X} = mix(gA0y, gA1y, gSw${X}) + gLift * sin(3.14159265 * gSw${X} * (2.0 - gSw${X}));
  float gWh${X} = gH - mix(gHtR - gA0y, gHsR - gA1y, gSw${X}) + gLift * sin(3.14159265 * gSw${X});
  float gWc${X} = ${f(LEG.ankle)} * cos(gP${X}) + max(-${f(LEG.toe)} * sin(gP${X}), ${f(LEG.heel)} * sin(gP${X})) + 0.012 * gA * sin(3.14159265 * gSw${X});
  float gWy${X} = max(max(mix(gWg${X}, gWh${X}, gRun), gWc${X}), gH - sqrt(max(0.01, gRs * gRs - gWx${X} * gWx${X})));
  float gAx${X} = mix(gWx${X}, gSx${X}, gSt${X});
  float gAy${X} = mix(gWy${X}, gSy${X}, gSt${X});
`;
}

/** One leg's hip and knee, reaching its ankle from the pelvis. */
function reach(X: string): string {
  return `
  float gDy${X} = gH - gAy${X};
  float gAl${X} = acos(min(1.0, sqrt(gAx${X} * gAx${X} + gDy${X} * gDy${X}) / ${f(LEG.link * 2)}));
  float gHip${X} = atan(gAx${X}, gDy${X}) + gAl${X};
  float gKnee${X} = -2.0 * gAl${X};
  float gFoot${X} = gP${X} - gHip${X} - gKnee${X};
`;
}
