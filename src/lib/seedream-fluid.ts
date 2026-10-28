/** Browser-only, bounded WebGL2 fluid field. No network, storage or telemetry. */
export type FluidPoint = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  hue: number;
};
type Target = {
  texture: WebGLTexture;
  frame: WebGLFramebuffer;
  width: number;
  height: number;
};
type Pair = { read: Target; write: Target; swap: () => void };
const vertex = `#version 300 es
layout(location=0) in vec2 position; out vec2 uv;
void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
const header = `#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
uniform sampler2D source,velocity,pressure,divergence,curl;
uniform vec2 pixel,point,previous;
uniform vec3 ink;
uniform float dt,decay,aspect,radius;
`;
const fragments = {
  advect: `void main(){vec2 v=texture(velocity,uv).xy;color=texture(source,uv-dt*v)*decay;}`,
  splat: `void main(){vec2 p=uv-previous,b=point-previous;p.x*=aspect;b.x*=aspect;float t=clamp(dot(p,b)/max(dot(b,b),.000001),0.,1.);vec2 d=p-b*t;float a=exp(-dot(d,d)/radius);color=texture(source,uv)+vec4(ink,0.)*a;}`,
  curl: `void main(){float l=texture(velocity,uv-vec2(pixel.x,0)).y,r=texture(velocity,uv+vec2(pixel.x,0)).y,b=texture(velocity,uv-vec2(0,pixel.y)).x,t=texture(velocity,uv+vec2(0,pixel.y)).x;color=vec4((r-l-b+t)*.5,0,0,1);}`,
  vorticity: `void main(){float l=abs(texture(curl,uv-vec2(pixel.x,0)).x),r=abs(texture(curl,uv+vec2(pixel.x,0)).x),b=abs(texture(curl,uv-vec2(0,pixel.y)).x),t=abs(texture(curl,uv+vec2(0,pixel.y)).x);vec2 f=vec2(t-b,l-r);f/=length(f)+.0001;f*=texture(curl,uv).x*14.;f.y*=-1.;color=vec4(clamp(texture(velocity,uv).xy+f*dt,vec2(-3),vec2(3)),0,1);}`,
  divergence: `void main(){float l=texture(velocity,uv-vec2(pixel.x,0)).x,r=texture(velocity,uv+vec2(pixel.x,0)).x,b=texture(velocity,uv-vec2(0,pixel.y)).y,t=texture(velocity,uv+vec2(0,pixel.y)).y;color=vec4((r-l+t-b)*.5,0,0,1);}`,
  pressure: `void main(){float l=texture(pressure,uv-vec2(pixel.x,0)).x,r=texture(pressure,uv+vec2(pixel.x,0)).x,b=texture(pressure,uv-vec2(0,pixel.y)).x,t=texture(pressure,uv+vec2(0,pixel.y)).x;float d=texture(divergence,uv).x;color=vec4((l+r+b+t-d)*.25,0,0,1);}`,
  gradient: `void main(){float l=texture(pressure,uv-vec2(pixel.x,0)).x,r=texture(pressure,uv+vec2(pixel.x,0)).x,b=texture(pressure,uv-vec2(0,pixel.y)).x,t=texture(pressure,uv+vec2(0,pixel.y)).x;color=vec4(texture(velocity,uv).xy-vec2(r-l,t-b),0,1);}`,
  display: `void main(){vec3 c=texture(source,uv).rgb*.4;c+=(texture(source,uv+vec2(pixel.x,0)).rgb+texture(source,uv-vec2(pixel.x,0)).rgb+texture(source,uv+vec2(0,pixel.y)).rgb+texture(source,uv-vec2(0,pixel.y)).rgb)*.15;c=max(c,vec3(0));float e=max(c.r,max(c.g,c.b));float edge=length(vec2(dFdx(e),dFdy(e)))*18.;float a=clamp(edge*.08+e*.12,0.,.22);vec3 tint=c/max(e,.001);color=vec4(tint*a,a);}`,
};

export function createSeedreamFluid(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: 'low-power',
    preserveDrawingBuffer: false,
  });
  if (!gl || !gl.getExtension('EXT_color_buffer_float'))
    throw new Error('Fluid rendering unavailable');
  const programs = new Map<keyof typeof fragments, WebGLProgram>();
  const locations = new Map<string, WebGLUniformLocation | null>();
  const targets = new Set<Target>();
  const shaders: WebGLShader[] = [];
  let disposed = false;
  function shader(type: number, code: string) {
    const s = gl!.createShader(type);
    if (!s) throw new Error('Shader allocation failed');
    shaders.push(s);
    gl!.shaderSource(s, code);
    gl!.compileShader(s);
    if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS))
      throw new Error('Shader compilation failed');
    return s;
  }
  const buffer = gl.createBuffer();
  const vao = gl.createVertexArray();
  if (!buffer || !vao) throw new Error('Fluid buffer unavailable');
  let flow: Pair, dye: Pair, pressure: Pair, divergence: Target, curl: Target;
  let iterations = 8;
  function releaseTargets() {
    for (const t of targets) {
      gl!.deleteTexture(t.texture);
      gl!.deleteFramebuffer(t.frame);
    }
    targets.clear();
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    releaseTargets();
    for (const p of programs.values()) gl!.deleteProgram(p);
    for (const s of shaders) gl!.deleteShader(s);
    gl!.deleteBuffer(buffer);
    gl!.deleteVertexArray(vao);
  }
  try {
    const vs = shader(gl.VERTEX_SHADER, vertex);
    for (const [name, body] of Object.entries(fragments)) {
      const p = gl.createProgram();
      if (!p) throw new Error('Program allocation failed');
      programs.set(name as keyof typeof fragments, p);
      gl.attachShader(p, vs);
      gl.attachShader(p, shader(gl.FRAGMENT_SHADER, header + body));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS))
        throw new Error('Shader link failed');
    }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );
    for (const p of programs.values()) {
      const a = gl.getAttribLocation(p, 'position');
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    }
  } catch (error) {
    dispose();
    throw error;
  }
  function target(width: number, height: number): Target {
    const texture = gl!.createTexture(),
      frame = gl!.createFramebuffer();
    if (!texture || !frame) throw new Error('Field allocation failed');
    const t = { texture, frame, width, height };
    targets.add(t);
    gl!.bindTexture(gl!.TEXTURE_2D, texture);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    gl!.texImage2D(
      gl!.TEXTURE_2D,
      0,
      gl!.RGBA16F,
      width,
      height,
      0,
      gl!.RGBA,
      gl!.HALF_FLOAT,
      null
    );
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, frame);
    gl!.framebufferTexture2D(
      gl!.FRAMEBUFFER,
      gl!.COLOR_ATTACHMENT0,
      gl!.TEXTURE_2D,
      texture,
      0
    );
    if (
      gl!.checkFramebufferStatus(gl!.FRAMEBUFFER) !== gl!.FRAMEBUFFER_COMPLETE
    )
      throw new Error('Unsupported field format');
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    return t;
  }
  function pair(w: number, h: number): Pair {
    return {
      read: target(w, h),
      write: target(w, h),
      swap() {
        [this.read, this.write] = [this.write, this.read];
      },
    };
  }
  function resize(width: number, height: number, low = false) {
    releaseTargets();
    const scale = Math.min(1, (low ? 384 : 640) / Math.max(width, height));
    canvas.width = Math.max(2, Math.round(width * scale));
    canvas.height = Math.max(2, Math.round(height * scale));
    const simScale = Math.min(1, 160 / Math.max(width, height));
    const w = Math.max(32, Math.round(width * simScale)),
      h = Math.max(32, Math.round(height * simScale));
    flow = pair(w, h);
    pressure = pair(w, h);
    curl = target(w, h);
    divergence = target(w, h);
    dye = pair(canvas.width, canvas.height);
    iterations = low ? 4 : 8;
  }
  function draw(
    name: keyof typeof fragments,
    out: Target | null,
    values: Record<string, number | number[] | Target>
  ) {
    const p = programs.get(name)!;
    gl!.useProgram(p);
    let unit = 0;
    for (const [key, value] of Object.entries(values)) {
      const cacheKey = `${name}:${key}`;
      if (!locations.has(cacheKey))
        locations.set(cacheKey, gl!.getUniformLocation(p, key));
      const loc = locations.get(cacheKey)!;
      if (loc === null) continue;
      if (typeof value === 'number') gl!.uniform1f(loc, value);
      else if (Array.isArray(value)) {
        if (value.length === 2) gl!.uniform2fv(loc, value);
        else gl!.uniform3fv(loc, value);
      } else {
        gl!.activeTexture(gl!.TEXTURE0 + unit);
        gl!.bindTexture(gl!.TEXTURE_2D, value.texture);
        gl!.uniform1i(loc, unit++);
      }
    }
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, out?.frame || null);
    gl!.viewport(
      0,
      0,
      out?.width || canvas.width,
      out?.height || canvas.height
    );
    gl!.bindVertexArray(vao);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
  }
  function clear() {
    if (disposed) return;
    gl!.clearColor(0, 0, 0, 0);
    for (const t of targets) {
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, t.frame);
      gl!.clear(gl!.COLOR_BUFFER_BIT);
    }
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
  }
  function step(points: FluidPoint[], seconds: number) {
    if (disposed) return;
    const pixel = [1 / flow.read.width, 1 / flow.read.height];
    for (const point of points) {
      draw('splat', flow.write, {
        source: flow.read,
        point: [point.x, 1 - point.y],
        previous: [point.x - point.dx, 1 - point.y + point.dy],
        ink: [point.dx * 14, -point.dy * 14, 0],
        aspect: canvas.width / canvas.height,
        radius: 0.00065,
      });
      flow.swap();
      const palette = [
        [0.12, 0.85, 1],
        [0.32, 0.45, 1],
        [0.72, 0.3, 0.94],
        [0.92, 0.45, 0.76],
      ];
      const color = palette[Math.floor(point.hue) % palette.length];
      draw('splat', dye.write, {
        source: dye.read,
        point: [point.x, 1 - point.y],
        previous: [point.x - point.dx, 1 - point.y + point.dy],
        ink: color.map((c) => c * 0.8),
        aspect: canvas.width / canvas.height,
        radius: 0.00024,
      });
      dye.swap();
    }
    draw('curl', curl, { velocity: flow.read, pixel });
    draw('vorticity', flow.write, {
      velocity: flow.read,
      curl,
      pixel,
      dt: seconds,
    });
    flow.swap();
    draw('divergence', divergence, { velocity: flow.read, pixel });
    for (let i = 0; i < iterations; i++) {
      draw('pressure', pressure.write, {
        pressure: pressure.read,
        divergence,
        pixel,
      });
      pressure.swap();
    }
    draw('gradient', flow.write, {
      velocity: flow.read,
      pressure: pressure.read,
      pixel,
    });
    flow.swap();
    draw('advect', flow.write, {
      source: flow.read,
      velocity: flow.read,
      dt: seconds,
      decay: 0.965,
    });
    flow.swap();
    draw('advect', dye.write, {
      source: dye.read,
      velocity: flow.read,
      dt: seconds,
      decay: 0.92,
    });
    dye.swap();
    draw('display', null, {
      source: dye.read,
      pixel: [2 / dye.read.width, 2 / dye.read.height],
    });
  }
  return { resize, step, clear, dispose };
}
