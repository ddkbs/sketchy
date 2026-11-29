import { useEffect, useRef } from "react";

const VERT = "attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }";

/**
 * Suminagashi marbled paper: ink rings drift on water, warped by noise. The pointer stirs the
 * ink around it; every seventh ring is red.
 *
 * u_p (0..1, from scrolling) turns it into a calm, neutral surface. First the ink settles: the
 * swirl and the warping die down. Then, for the chalkboard (u_mode 0), the rings swell until the
 * ink floods the page and dries into dark slate with chalk smudges; for the blueprint (1) and
 * the cutting mat (2), the colour soaks outward from the centre of the rings, turning them into
 * fading hairlines, and a measuring grid draws itself in.
 */
const FRAG = `
  precision highp float;
  uniform vec2 u_res; uniform float u_time; uniform vec2 u_mouse; uniform float u_p; uniform float u_mode; uniform float u_cell;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
  float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 6; i++){ v += a*noise(p); p = p*2.03 + 1.7; a *= .5; } return v; }
  const vec3 PAPER = vec3(.953, .933, .89);
  const vec3 INK = vec3(.114, .114, .122);
  const vec3 RED = vec3(.84, .25, .16);
  float gridLine(vec2 px, float cell){
    vec2 f = fract(px / cell); vec2 d = min(f, 1. - f) * cell;
    return 1. - smoothstep(.4, 1.3, min(d.x, d.y));
  }
  void main(){
    vec2 uv = gl_FragCoord.xy / u_res.y; vec2 m = u_mouse * vec2(u_res.x/u_res.y, 1.);
    float t = u_time * .03;
    float calm = 1. - smoothstep(0., .55, u_p);
    vec2 d = uv - m; float r = length(d);
    float a = .55 * exp(-r*2.6) * calm;
    uv = m + mat2(cos(a), -sin(a), sin(a), cos(a)) * d;
    vec2 q = vec2(fbm(uv*1.6 + t), fbm(uv*1.6 + 4.3 - t));
    vec2 c = vec2(1.2, .55);
    float dist = length(uv - c) + .55*mix(.45, 1., calm)*fbm(uv*1.3 + 2.*q + t*.6);
    float rings = dist * 18.;
    float band = abs(fract(rings) - .5);
    vec3 inkc = mod(floor(rings), 7.) < 1. ? RED : INK;
    vec3 col;
    if (u_mode > 2.5) {
      // Clean marble: same paper and ink, but the rings drift apart, thin to hairlines and pale
      // to a whisper, leaving quiet veins and soft clouds on cream paper.
      float settle = smoothstep(.08, .8, u_p);
      float rr = dist * mix(18., 7., settle);
      float bb = abs(fract(rr) - .5);
      vec3 vein = mix(mod(floor(rr), 7.) < 1. ? RED : INK, vec3(.42, .38, .33), settle);
      float line = smoothstep(mix(.36, .47, settle), mix(.46, .497, settle), bb);
      col = mix(PAPER, vein, line * mix(.85, .16, settle));
      float cloud = fbm(uv*1.1 + vec2(3.7, 1.3) + t*.5);
      col *= 1. - .045 * smoothstep(.35, .8, cloud) * settle;
    } else if (u_mode < .5) {
      // Chalkboard: the rings swell until the ink covers everything, then it dries to slate.
      float grow = smoothstep(.12, .78, u_p);
      float line = smoothstep(mix(.36, -.08, grow), mix(.46, -.01, grow), band);
      inkc = mix(inkc, INK, grow);
      col = mix(PAPER, inkc, line * .85);
      vec3 board = vec3(.16, .215, .195);
      board += vec3(.075) * smoothstep(.4, .85, fbm(uv*1.4 + 3.1));
      board += vec3(.04) * smoothstep(.55, .9, fbm(vec2(uv.x*7., uv.y*1.2) + 9.));
      col = mix(col, board, smoothstep(.62, 1., u_p));
    } else {
      // Blueprint or cutting mat: hairline rings fade, the paper takes the colour, a grid appears.
      vec3 bg = u_mode < 1.5 ? vec3(.12, .27, .5) : vec3(.15, .37, .3);
      vec3 ln = u_mode < 1.5 ? vec3(.86, .92, 1.) : vec3(.88, .96, .9);
      // The colour soaks outward from the centre of the rings, following their wobble.
      float front = mix(-.25, 2.8, smoothstep(.1, .85, u_p));
      float tint = 1. - smoothstep(front - .3, front, dist);
      float line = smoothstep(mix(.36, .478, tint), mix(.46, .496, tint), band);
      line *= 1. - smoothstep(.6, .95, u_p);
      inkc = mix(inkc, ln, tint);
      col = mix(mix(PAPER, bg, tint), inkc, line * mix(.85, .45, tint));
      float g = max(gridLine(gl_FragCoord.xy, u_cell) * .14, gridLine(gl_FragCoord.xy, u_cell * 5.) * .3);
      col = mix(col, ln, g * tint * smoothstep(.45, .9, u_p));
    }
    col *= .96 + .06*noise(gl_FragCoord.xy*.7);
    gl_FragColor = vec4(col, 1.);
  }`;

export type Surface = "chalk" | "blueprint" | "mat" | "clean";
const MODE: Record<Surface, number> = { chalk: 0, blueprint: 1, mat: 2, clean: 3 };

/**
 * The marbled paper behind the whole page: a fixed WebGL canvas that follows the pointer. While
 * the page scrolls from 25 % to 150 % of a screen, it turns into `surface`.
 */
export function Marble({ surface = "chalk" }: { surface?: Surface }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("webgl", { antialias: false });
    if (!canvas || !g) return;

    const shader = (type: number, src: string) => {
      const s = g.createShader(type)!;
      g.shaderSource(s, src);
      g.compileShader(s);
      return s;
    };
    const prog = g.createProgram()!;
    g.attachShader(prog, shader(g.VERTEX_SHADER, VERT));
    g.attachShader(prog, shader(g.FRAGMENT_SHADER, FRAG));
    g.linkProgram(prog);
    g.useProgram(prog);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(prog, "a");
    g.enableVertexAttribArray(loc);
    g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    const uRes = g.getUniformLocation(prog, "u_res");
    const uTime = g.getUniformLocation(prog, "u_time");
    const uMouse = g.getUniformLocation(prog, "u_mouse");
    const uP = g.getUniformLocation(prog, "u_p");
    const uMode = g.getUniformLocation(prog, "u_mode");
    const uCell = g.getUniformLocation(prog, "u_cell");
    let p = 0;

    // The pointer is smoothed so the ink trails behind it like water.
    const m = { x: 0.72, y: 0.42, tx: 0.72, ty: 0.42 };
    const onMove = (e: PointerEvent) => {
      m.tx = e.clientX / window.innerWidth;
      m.ty = e.clientY / window.innerHeight;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const draw = (ms: number) => {
      const dpr = Math.max(1, Math.min(1.5, window.devicePixelRatio || 1) * 0.75);
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      g.viewport(0, 0, w, h);
      m.x += (m.tx - m.x) * 0.018;
      m.y += (m.ty - m.y) * 0.018;
      g.uniform2f(uRes, w, h);
      g.uniform1f(uTime, still ? 0 : ms / 1000);
      g.uniform2f(uMouse, m.x, 1 - m.y);
      // Scroll progress, eased a little so the change glides rather than follows every tick.
      const vh = window.innerHeight;
      const target = Math.min(1, Math.max(0, (window.scrollY - 0.25 * vh) / (1.25 * vh)));
      p = still ? target : p + (target - p) * 0.1;
      g.uniform1f(uP, p);
      g.uniform1f(uMode, MODE[surface]);
      g.uniform1f(uCell, 28 * (w / canvas.clientWidth));
      g.drawArrays(g.TRIANGLES, 0, 3);
      if (!still) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    // No work while the tab is in the background.
    const onVisible = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !still) raf = requestAnimationFrame(draw);
    };
    document.addEventListener("visibilitychange", onVisible);
    // With reduced motion there is no loop, so redraw when the page scrolls.
    const onScroll = () => still && requestAnimationFrame(draw);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [surface]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 h-full w-full bg-[#f3eee3]"
    />
  );
}
