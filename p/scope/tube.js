/* Noform tube: the scope's light, shared by every view of it.
   The song's left channel is the beam's x and its right channel is its y. The beam leaves light where it dwells
   (energy per sample, spread over the path it sweeps in that sample), the phosphor fades (a fast and a slow decay),
   and the glass scatters a little of it (halation). tube.frame(t) advances to song time t; tube.expose() maps the
   light onto the palette (blue, then ice where the phosphor saturates); tube.E/b1/b2 are the raw light for a camera. */
(root => {
  const TAU1 = 0.05, TAU2 = 0.45, SLOW = 0.06; // phosphor: fast and slow decay (s), slow share
  const PAL = { void: [0x16, 0x16, 0x1B], blue: [0x99, 0xBB, 0xF0], ice: [0xDE, 0xF2, 0xFF] };
  const lin = c => c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  const FULL = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0, 1); }`;

  function tube(gl, SONG, W, H) {
    gl.getExtension('EXT_color_buffer_float');
    const SR = SONG.SR;
    function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(s); return s; }
    function prog(vs, fs) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw gl.getProgramInfoLog(p); return p; }
    const pDecay = prog(FULL, `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D t; uniform vec2 k; out vec4 o;
void main(){ vec4 a = texture(t, uv); o = vec4(a.r * k.x, a.g * k.y, 0, 1); }`);
    const pBeam = prog(`#version 300 es
in vec2 q; in vec4 seg; in float w;
uniform vec2 res; uniform float sig;
out vec3 v; out float ww; out float len;
void main(){
  vec2 a = seg.xy, b = seg.zw, d = b - a; float L = length(d);
  vec2 u = L > 1e-4 ? d / L : vec2(1, 0), n = vec2(-u.y, u.x);
  vec2 pos = mix(a - u * 3. * sig, b + u * 3. * sig, q.x * .5 + .5) + n * q.y * 3. * sig;
  vec2 r = pos - a; v = vec3(dot(r, u), dot(r, n), 0); ww = w; len = L;
  gl_Position = vec4(pos / res * 2. - 1., 0, 1);
}`, `#version 300 es
precision highp float; in vec3 v; in float ww; in float len; uniform float sig; uniform float slow; out vec4 o;
float erf_(float x){ float s = sign(x); x = abs(x); float t = 1. / (1. + .3275911 * x);
  float y = 1. - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * exp(-x * x); return s * y; }
float Phi(float x){ return .5 * (1. + erf_(x * .70710678)); }
void main(){
  float s = v.x, d = v.y, g = exp(-d * d / (2. * sig * sig)) / (2.5066283 * sig), I;
  if (len < 1e-3 * sig) I = ww * g * exp(-s * s / (2. * sig * sig)) / (2.5066283 * sig);
  else I = ww * g * (Phi(s / sig) - Phi((s - len) / sig)) / len;
  o = vec4(I, I * slow, 0, 1);
}`);
    const pDown = prog(FULL, `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D t; uniform vec2 px; out vec4 o;
void main(){ vec4 s = texture(t, uv + px * vec2(-.5,-.5)) + texture(t, uv + px * vec2(.5,-.5)) + texture(t, uv + px * vec2(-.5,.5)) + texture(t, uv + px * vec2(.5,.5));
  o = vec4((s.r + s.g) * .25, 0, 0, 1); }`);
    const pBlur = prog(FULL, `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D t; uniform vec2 dir; out vec4 o;
void main(){ float w[5] = float[](.227027, .1945946, .1216216, .054054, .016216); float s = texture(t, uv).r * w[0];
  for (int i = 1; i < 5; i++) { s += texture(t, uv + dir * float(i) * 1.5).r * w[i]; s += texture(t, uv - dir * float(i) * 1.5).r * w[i]; }
  o = vec4(s, 0, 0, 1); }`);
    const pOut = prog(FULL, `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D a; uniform sampler2D b1; uniform sampler2D b2;
uniform float ex; uniform vec3 cV; uniform vec3 cB; uniform vec3 cI; out vec4 o;
vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec4 e = texture(a, uv); float E = (e.r + e.g + .16 * texture(b1, uv).r + .07 * texture(b2, uv).r) * ex;
  vec3 c = mix(cV, cB, 1. - exp(-E));
  c = mix(c, cI, smoothstep(2., 9., E));
  o = vec4(enc(c) + (h(gl_FragCoord.xy) - .5) / 255., 1);
}`);

    const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const fullVao = gl.createVertexArray(); gl.bindVertexArray(fullVao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const MAXSEG = 16384, segData = new Float32Array(MAXSEG * 5), segBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, segBuf); gl.bufferData(gl.ARRAY_BUFFER, segData.byteLength, gl.DYNAMIC_DRAW);
    const beamVao = gl.createVertexArray(); gl.bindVertexArray(beamVao);
    const lq = gl.getAttribLocation(pBeam, 'q'), ls = gl.getAttribLocation(pBeam, 'seg'), lw = gl.getAttribLocation(pBeam, 'w');
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(lq); gl.vertexAttribPointer(lq, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, segBuf);
    gl.enableVertexAttribArray(ls); gl.vertexAttribPointer(ls, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(ls, 1);
    gl.enableVertexAttribArray(lw); gl.vertexAttribPointer(lw, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(lw, 1);
    gl.bindVertexArray(null);

    function target(w, h) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, w, h };
    }
    const T = { gl, fullVao, prog, sh, target, lin, PAL, FULL };
    let acc, q1, q1b, q2, q2b, SIG, SCALE, tPrev = 0, iPrev = 0;
    T.resize = (w, h) => {
      W = w; H = h; acc = [target(W, H), target(W, H)]; q1 = target(W >> 2, H >> 2); q1b = target(W >> 2, H >> 2); q2 = target(W >> 4, H >> 4); q2b = target(W >> 4, H >> 4);
      SIG = Math.max(0.9, W * 0.0013); SCALE = W / 2; T.W = W; T.H = H;
    };
    T.resize(W, H);
    T.reset = (t = 0) => { tPrev = t; iPrev = Math.floor(t * SR); };
    // light per sample at 1080 wide; scaled by area so every size exposes like the film
    T.exposure = () => 18 * SR / 96000 * Math.pow(W / 1080, 2);
    const bx = i => W / 2 + SONG.L[i] * SCALE, by = i => H / 2 + SONG.R[i] / SONG.YG * SCALE;
    const draw = (to, prg) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : gl.drawingBufferWidth, to ? to.h : gl.drawingBufferHeight); gl.useProgram(prg); gl.bindVertexArray(fullVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    const tex = (unit, t, prg, name) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(gl.getUniformLocation(prg, name), unit); };
    T.draw = draw; T.tex = tex;

    T.frame = t => {
      t = Math.max(t, tPrev); const dt = t - tPrev;
      const i1 = Math.min(SONG.N - 1, Math.floor(t * SR)), i0 = Math.max(iPrev, i1 - Math.round(0.2 * SR));
      const [src, dst] = acc;
      // fade what is on the phosphor
      gl.useProgram(pDecay); tex(0, src.t, pDecay, 't'); gl.uniform2f(gl.getUniformLocation(pDecay, 'k'), Math.exp(-dt / TAU1), Math.exp(-dt / TAU2));
      draw(dst, pDecay);
      // lay down the beam since the last frame, each piece already faded by its age
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pBeam);
      gl.uniform2f(gl.getUniformLocation(pBeam, 'res'), W, H); gl.uniform1f(gl.getUniformLocation(pBeam, 'sig'), SIG);
      gl.uniform1f(gl.getUniformLocation(pBeam, 'slow'), SLOW);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, W, H); gl.bindVertexArray(beamVao);
      for (let s = i0; s < i1;) {
        const n = Math.min(MAXSEG, i1 - s);
        for (let k = 0; k < n; k++) {
          const i = s + k, o = k * 5, age = t - (i + 0.5) / SR;
          segData[o] = bx(i); segData[o + 1] = by(i); segData[o + 2] = bx(i + 1); segData[o + 3] = by(i + 1);
          segData[o + 4] = Math.exp(-age / TAU1);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, segBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, segData, 0, n * 5);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); s += n;
      }
      gl.disable(gl.BLEND); gl.bindVertexArray(null);
      acc = [dst, src]; tPrev = t; iPrev = i1;
      // halation: the glass scatters a little of the light, near and far
      gl.useProgram(pDown); tex(0, dst.t, pDown, 't'); gl.uniform2f(gl.getUniformLocation(pDown, 'px'), 2 / W, 2 / H); draw(q1, pDown);
      gl.useProgram(pBlur); tex(0, q1.t, pBlur, 't'); gl.uniform2f(gl.getUniformLocation(pBlur, 'dir'), 1 / q1.w, 0); draw(q1b, pBlur);
      tex(0, q1b.t, pBlur, 't'); gl.uniform2f(gl.getUniformLocation(pBlur, 'dir'), 0, 1 / q1.h); draw(q1, pBlur);
      gl.useProgram(pDown); tex(0, q1.t, pDown, 't'); gl.uniform2f(gl.getUniformLocation(pDown, 'px'), 4 / q1.w, 4 / q1.h); draw(q2, pDown);
      gl.useProgram(pBlur); tex(0, q2.t, pBlur, 't'); gl.uniform2f(gl.getUniformLocation(pBlur, 'dir'), 1 / q2.w, 0); draw(q2b, pBlur);
      tex(0, q2b.t, pBlur, 't'); gl.uniform2f(gl.getUniformLocation(pBlur, 'dir'), 0, 1 / q2.h); draw(q2, pBlur);
      T.E = dst.t; T.b1 = q1.t; T.b2 = q2.t;
    };
    // the scope seen straight on: expose onto the palette
    T.expose = () => {
      gl.useProgram(pOut); tex(0, T.E, pOut, 'a'); tex(1, T.b1, pOut, 'b1'); tex(2, T.b2, pOut, 'b2');
      gl.uniform1f(gl.getUniformLocation(pOut, 'ex'), T.exposure());
      gl.uniform3fv(gl.getUniformLocation(pOut, 'cV'), lin(PAL.void)); gl.uniform3fv(gl.getUniformLocation(pOut, 'cB'), lin(PAL.blue)); gl.uniform3fv(gl.getUniformLocation(pOut, 'cI'), lin(PAL.ice));
      draw(null, pOut);
    };
    return T;
  }
  root.NF_TUBE = tube;
})(this);
