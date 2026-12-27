/**
 * Hover and step motion of clay drawings. It lives in the drawing itself, so
 * every host and every export has it, and is scoped to clay drawings.
 */
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export const CLAY_CSS = `
[data-clay] text { font-variant-ligatures: none; }
[data-clay] .element { transition: opacity 0.3s ${EASE}; }
[data-clay] .element.dim { opacity: 0.26; }
[data-clay] .clay-outline { transition: stroke 0.24s ${EASE}, stroke-width 0.24s ${EASE}; }
[data-clay] .clay-surface { transition: fill 0.24s ${EASE}; }
[data-clay] .clay-body { transform-box: fill-box; transform-origin: center; transition: transform 0.28s ${EASE}; }
[data-clay] .element:hover .clay-body { transform: scale(1.05); }
[data-clay] [data-kind="node"]:hover .clay-surface { fill: #25252a; }
[data-clay] [data-kind="edge"]:hover .clay-line:not([data-ink]) { stroke: #a0a0ad; }
[data-clay] .lit .clay-outline, [data-clay] .lit.clay-outline { stroke-width: 2px; }
/* The ring says it; a halo would blur the words inside. */
[data-clay] .lit { filter: none !important; }
[data-clay] .element.clickable:hover text { text-decoration: none; }
[data-clay] .clay-photo ~ * text { paint-order: stroke; stroke: #0a0a0c; stroke-width: 3px; }
/* Dashes on an arrow or its head look torn, also while something flows along it. */
[data-clay] .fx .clay-arrow, [data-clay] .fx .clay-outline { stroke-dasharray: none; }
[data-clay] .fx-flow.fx .clay-arrow { animation: none; }
@media (prefers-reduced-motion: reduce) {
  [data-clay] .element, [data-clay] .clay-body, [data-clay] .clay-outline, [data-clay] .clay-surface { transition: none; }
}
`;
