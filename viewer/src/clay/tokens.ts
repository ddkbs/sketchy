/** Surfaces, lines and data colors of the clay manner; text colors come from the theme. */
export const SURFACE = "#1c1c20";
export const SURFACE_RAISED = "#222226";
export const SURFACE_QUIET = "#141417";
export const HAIR = "#ffffff17";
/** Outlines of things a figure draws, which need more than a hairline. */
export const EDGE = "#55555f";
/** Connectors. */
export const LINE = "#60606b";
export const LINE_SOFT = "#3d3d45";
export const ACCENT = "#3b82ff";

/**
 * The series inks keep their hues (s0 is yellow, s3 green …), because things
 * are colored with them; here they are matte, only marks are glossy clay.
 */
export const HUES = ["#e8b84a", "#5b8def", "#f0736a", "#3fbf8a", "#8f7bff", "#f08a3c"];
/** The same hues as thin lines on the dark page. */
export const HUE_LINES = ["#ffc94d", "#6c9bff", "#ff8a80", "#5fd9a0", "#a892ff", "#ffa352"];
/** Charts have their own order: calm blue first, so a plain chart is not a rainbow. */
export const CHART = ["#51618f", "#3fbf8a", "#f0736a", "#8f7bff", "#ff85bd", "#e8b84a"];
export const SLICES = ["#6c9bff", "#3fbf8a", "#f0736a", "#8f7bff", "#ff85bd", "#e8b84a"];
/** And as clay, for the things of a scene: saturated, with volume. */
export const THING_HUES = ["#ffcb2b", "#3b82ff", "#ff5f57", "#46c98b", "#8f5bff", "#ff9a2e"];
