import { useEffect, useRef, type RefObject } from "react";

const VERT = "attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }";

/**
 * Suminagashi marbled paper: ink rings drift on water, warped by noise. The pointer stirs the
 * ink around it; every seventh ring is red.
 */
const FRAG = `
  precision highp float;
  uniform vec2 u_res; uniform float u_time; uniform vec2 u_mouse; uniform vec4 u_thin; uniform float u_soft;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
  float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 6; i++){ v += a*noise(p); p = p*2.03 + 1.7; a *= .5; } return v; }
  const vec3 PAPER = vec3(.953, .933, .89);
  const vec3 INK = vec3(.114, .114, .122);
  const vec3 RED = vec3(.84, .25, .16);
  void main(){
    vec2 uv = gl_FragCoord.xy / u_res.y; vec2 m = u_mouse * vec2(u_res.x/u_res.y, 1.);
    float t = u_time * .03;
    vec2 d = uv - m; float r = length(d);
    float a = .55 * exp(-r*2.6);
    uv = m + mat2(cos(a), -sin(a), sin(a), cos(a)) * d;
    vec2 q = vec2(fbm(uv*1.6 + t), fbm(uv*1.6 + 4.3 - t));
    vec2 c = vec2(1.2, .55);
    float dist = length(uv - c) + .55*fbm(uv*1.3 + 2.*q + t*.6);
    float rings = dist * 18.;
    // Near the text block the rings narrow into hairlines: same ink, just a finer pen.
    float k = 0.;
    if (u_thin.z > 0.) {
      vec2 qb = abs(gl_FragCoord.xy - u_thin.xy) - u_thin.zw;
      float sd = length(max(qb, 0.)) + min(max(qb.x, qb.y), 0.);
      sd += (fbm(uv*3. + t*2.) - .5) * u_soft;
      k = 1. - smoothstep(0., u_soft, sd);
    }
    float line = smoothstep(mix(.36, .482, k), mix(.46, .497, k), abs(fract(rings) - .5));
    vec3 inkc = mod(floor(rings), 7.) < 1. ? RED : INK;
    vec3 col = mix(PAPER, inkc, line * .85);
    col *= .96 + .06*noise(gl_FragCoord.xy*.7);
    gl_FragColor = vec4(col, 1.);
  }`;

/**
 * The marbled paper behind the whole page: a fixed WebGL canvas that follows the pointer.
 * Around `thin` the rings narrow into hairlines, so text on top stays readable.
 */
export function Marble({ thin }: { thin?: RefObject<HTMLElement | null> }) {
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
    const uThin = g.getUniformLocation(prog, "u_thin");
    const uSoft = g.getUniformLocation(prog, "u_soft");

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
      const box = thin?.current?.getBoundingClientRect();
      if (box && box.width > 0) {
        const k = w / canvas.clientWidth;
        g.uniform4f(uThin, (box.left + box.width / 2) * k, h - (box.top + box.height / 2) * k, (box.width / 2) * k, (box.height / 2) * k);
        g.uniform1f(uSoft, 70 * k);
      } else {
        g.uniform4f(uThin, 0, 0, -1, -1);
      }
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
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [thin]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 h-full w-full bg-[#f3eee3]"
    />
  );
}
