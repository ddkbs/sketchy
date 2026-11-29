import { useEffect, useRef } from "react";

const VERT = "attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }";

/**
 * Suminagashi marbled paper: ink rings drift on water, warped by noise. The pointer stirs the
 * ink around it; every seventh ring is red.
 *
 * u_p (0..1, from scrolling) calms it down: the swirl and the warping die away, then the rings
 * dissolve completely and leave clean, softly clouded paper for the rest of the page.
 */
const FRAG = `
  precision highp float;
  uniform vec2 u_res; uniform float u_time; uniform vec2 u_mouse; uniform float u_p;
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
    // Scrolling dissolves the ink into the water: each ring blurs out, pales and is gone,
    // leaving only soft, cloudy marbling in the same paper and ink colours.
    float melt = smoothstep(.08, .9, u_p);
    float line = smoothstep(mix(.36, .02, melt), mix(.46, .5, melt), band);
    vec3 vein = mix(inkc, vec3(.45, .41, .36), melt);
    vec3 col = mix(PAPER, vein, line * .85 * pow(1. - melt, 2.2));
    vec2 w = uv*1.2 + vec2(fbm(uv*1.7 + 2.3), fbm(uv*1.7 + 7.1)) * 1.4 + t*.4;
    col = mix(col, col * vec3(.955, .945, .93), smoothstep(.38, .78, fbm(w)) * melt);
    col *= .96 + .06*noise(gl_FragCoord.xy*.7);
    gl_FragColor = vec4(col, 1.);
  }`;

/**
 * The marbled paper behind the whole page: a fixed WebGL canvas that follows the pointer. While
 * the page scrolls from 25 % to 150 % of a screen, it settles into clean paper.
 */
export function Marble() {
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
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 h-full w-full bg-[#f3eee3]"
    />
  );
}
