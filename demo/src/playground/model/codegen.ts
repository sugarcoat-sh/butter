import { originDefaults } from "@sugarcoat.sh/butter";
import {
  releaseDefaults,
  type GestureConfig,
  type TransitionConfig,
} from "./config";
import {
  features,
  transitionMotion,
  type ScreenMotion,
  type Track,
} from "./motion";
import { backDirection, backPlacement, forwardDirection } from "./directions";

const number = (value: number) => String(Number(value.toFixed(4)));

/** Print a track as the shortest readable expression in `p`. */
function expression({ from, to }: Track): string {
  if (from === to) return number(from);
  if (from === 0) return to === 1 ? "p" : `${number(to)} * p`;
  if (to === 0) return from === 1 ? "1 - p" : `${number(from)} * (1 - p)`;
  const delta = to - from;
  const sign = delta < 0 ? "-" : "+";
  return `${number(from)} ${sign} ${number(Math.abs(delta))} * p`;
}

/** A track inside a template literal: constants inline, others interpolated. */
function interpolated(track: Track): string {
  return track.from === track.to
    ? number(track.from)
    : `\${${expression(track)}}`;
}

function screen(motion: ScreenMotion): string | undefined {
  const use = features(motion);
  const lines: string[] = [];
  const transforms: string[] = [];
  if (use.translate)
    transforms.push(
      `translate3d(${interpolated(motion.x)}%, ${interpolated(motion.y)}%, 0)`,
    );
  if (use.scale) transforms.push(`scale(${interpolated(motion.scale)})`);
  if (transforms.length) lines.push(`transform: \`${transforms.join(" ")}\`,`);
  if (use.opacity) lines.push(`opacity: ${expression(motion.opacity)},`);

  const style: string[] = [];
  if (use.radius)
    style.push(`borderRadius: \`${interpolated(motion.radius)}px\``);
  if (use.shadow)
    style.push(
      `boxShadow: \`0 0 48px rgb(0 0 0 / ${interpolated(motion.shadow)})\``,
    );
  if (style.length) lines.push(`style: { ${style.join(", ")} },`);

  return lines.length ? lines.join("\n") : undefined;
}

const indent = (text: string, spaces: number) =>
  text.replace(/^/gm, " ".repeat(spaces));

function gestureStart({ from, edgeSize }: GestureConfig) {
  return from === "anywhere" ? "" : `.from.${from}(${edgeSize})`;
}

function recognition(config: TransitionConfig) {
  const { threshold, axisDominance, progressFrom } = config.gestures;
  const options: string[] = [];
  if (threshold !== originDefaults.threshold)
    options.push(`threshold: ${threshold}`);
  if (axisDominance !== originDefaults.axisDominance)
    options.push(`axisDominance: ${axisDominance}`);
  if (progressFrom !== originDefaults.progressFrom)
    options.push(`progressFrom: "${progressFrom}"`);
  return options.length ? `{ ${options.join(", ")} }` : "";
}

/** Release options that differ from the library defaults. */
function release(config: TransitionConfig) {
  const { progress, velocity } = config.release;
  const lines: string[] = [];
  if (progress !== releaseDefaults.progress)
    lines.push(`commitThreshold: ${number(progress / 100)},`);
  if (velocity !== releaseDefaults.velocity)
    lines.push(`commitVelocity: ${number(velocity / 100)},`);
  return lines.map((line) => `  ${line}\n`).join("");
}

/** TypeScript source reproducing the current playground transition. */
export function generateCode(config: TransitionConfig): string {
  const motion = transitionMotion(config);
  const sides = (["source", "target"] as const)
    .map((side) => [side, screen(motion[side])] as const)
    .filter(([, body]) => body)
    .map(([side, body]) => `${side}: {\n${indent(body!, 2)}\n},`);

  const forwardPlacement =
    config.placement === "above"
      ? ""
      : `, { placement: "${config.placement}" }`;
  const reversePlacement = backPlacement(config.placement);
  const backOptions =
    reversePlacement === "under" ? "" : `{ placement: "${reversePlacement}" }`;
  const { forward, back } = config.gestures;
  const usesGesture = forward.enabled || back.enabled;

  const imports = [
    ...(back.enabled ? ["back"] : []),
    "defineOriginChoreography",
    ...(forward.enabled ? ["forward"] : []),
    ...(usesGesture ? ["gesture"] : []),
    "reverseChoreography",
    ...(forward.enabled ? ["type OriginView"] : []),
  ];

  const blocks = [
    `import {\n${imports.map((name) => `  ${name},`).join("\n")}\n} from "@sugarcoat.sh/butter";`,
    `export const transition = defineOriginChoreography({
  name: "custom",
${release(config)}  effects: ({ progress: p }) => ({
${indent(sides.join("\n"), 4)}
  }),
});`,
    `export const transitionBack = reverseChoreography(transition);`,
  ];

  if (forward.enabled)
    blocks.push(`export const swipeForward = (next: () => OriginView) =>
  gesture${gestureStart(forward)}
    .to.${forwardDirection(config.enterFrom)}(${recognition(config)})
    .navigate(() => forward(next()${forwardPlacement}))
    .animate(transition);`);

  if (back.enabled)
    blocks.push(`export const swipeBack = gesture${gestureStart(back)}
  .to.${backDirection(config.enterFrom)}(${recognition(config)})
  .navigate(({ canGoBack }) => (canGoBack ? back(${backOptions}) : null))
  .animate(transitionBack);`);

  return blocks.join("\n\n") + "\n";
}
