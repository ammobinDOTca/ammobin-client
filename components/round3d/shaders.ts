/** Turned parts: the vertex stores its outline point and how far round it sits, so the wedge opens on the GPU. */
export const TURNED_VERTEX = `#version 300 es
precision highp float;
in vec2 aPoint;      // radius, height
in vec2 aNormal;
in vec2 aPointOpen;  // same, when exploded
in vec2 aNormalOpen;
in vec3 aTurn;       // turn 0..1, cap -1/0/1, inner 0/1
uniform mat4 uView;
uniform mat4 uModel;
uniform float uWedge;
uniform float uOpen;
uniform float uShift;
out vec3 vNormal;
out vec3 vWorld;
out vec4 vLocal;     // x, height, z, turn angle
out float vInner;
out float vCap;
void main() {
  vec2 point = mix(aPoint, aPointOpen, uOpen);
  vec2 n = mix(aNormal, aNormalOpen, uOpen);
  float start = 1.5707963 + uWedge * .5;
  float a = start + aTurn.x * (6.2831853 - uWedge);
  vec2 dir = vec2(cos(a), sin(a));
  vec3 local = vec3(dir.x * point.x, point.y, dir.y * point.x);
  vec3 normal = aTurn.y == 0. ? vec3(dir.x * n.x, n.y, dir.y * n.x) : vec3(-dir.y, 0., dir.x) * aTurn.y;
  vLocal = vec4(local, a);
  vec4 world = uModel * vec4(local.x, local.y + uShift, local.z, 1.);
  vWorld = world.xyz;
  vNormal = mat3(uModel) * normal;
  vInner = aTurn.z;
  vCap = abs(aTurn.y);
  // a closed wedge has nothing to show
  gl_Position = aTurn.y != 0. && uWedge < .01 ? vec4(2., 2., 2., 1.) : uView * world;
}`

/** Powder and shot: one small mesh, drawn once per grain. */
export const GRAIN_VERTEX = `#version 300 es
precision highp float;
in vec3 aPosition;
in vec3 aNormal;
in vec3 aCenter;
in vec4 aSpin;       // axis, angle
uniform mat4 uView;
uniform mat4 uModel;
uniform float uShift;
uniform float uSize;
uniform float uLoose;
uniform vec2 uSpan;  // bottom, top
uniform float uTime;
out vec3 vNormal;
out vec3 vWorld;
out vec4 vLocal;
out float vInner;
out float vCap;
vec3 spin(vec3 v, vec3 k, float a) { return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1. - cos(a)); }
void main() {
  float mid = (uSpan.x + uSpan.y) * .5;
  float drift = sin(aSpin.w * 40. + uTime * .9) * uLoose;
  vec3 center = aCenter;
  center.xz *= 1. + uLoose * (.22 + .2 * sin(aSpin.w * 17.));
  center.y = mid + (center.y - mid) * mix(1., .82, uLoose) + drift * uSize * .22;
  float a = aSpin.w * 6.2831853 + uLoose * (sin(uTime * .35 + aSpin.w * 9.) * .5);
  vec3 local = center + spin(aPosition * uSize, aSpin.xyz, a);
  vec4 world = uModel * vec4(local.x, local.y + uShift, local.z, 1.);
  vWorld = world.xyz;
  vNormal = mat3(uModel) * spin(aNormal, aSpin.xyz, a);
  vLocal = vec4(local, aSpin.w);
  vInner = 0.;
  vCap = 0.;
  gl_Position = uView * world;
}`

/** A small studio: two softboxes, a rim light and a dark green room, reflected in the metal. */
export const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vWorld;
in vec4 vLocal;
in float vInner;
in float vCap;
uniform vec3 uEye;
uniform vec3 uColor;
uniform float uMetal;
uniform float uRough;
uniform float uBrushed;
uniform float uDim;
uniform float uAlpha;
uniform float uSlits;
uniform float uCrimp;
uniform vec2 uCupSpan;
uniform float uStampRadius;
uniform float uAnneal;
uniform float uUpright;
uniform sampler2D uStamp;
uniform vec3 uFocusGlow;
out vec4 outColor;

float hash(float x) { return fract(sin(x * 127.1) * 43758.5453); }
float noise(float x) { float i = floor(x); return mix(hash(i), hash(i + 1.), smoothstep(0., 1., fract(x))); }

float softbox(vec3 d, vec3 dir, vec3 up, vec2 size, float blur) {
  vec3 f = normalize(dir);
  vec3 r = normalize(cross(up, f));
  vec3 u = cross(f, r);
  float z = dot(d, f);
  if (z <= 0.) return 0.;
  vec2 p = abs(vec2(dot(d, r), dot(d, u)) / z);
  vec2 e = smoothstep(size + blur, size - blur * .6, p);
  return e.x * e.y;
}
vec3 room(vec3 d, float rough) {
  // the lights turn with the layout, so an upright round gets the same long highlights
  if (uUpright > .5) d = vec3(d.y, -d.x, d.z);
  float b = .04 + rough * .8;
  vec3 c = mix(vec3(.012, .017, .014), vec3(.1, .115, .1), smoothstep(-.7, 1., d.y));
  c += vec3(1., .95, .87) * 2.5 * softbox(d, vec3(-.2, .92, .8), vec3(0., 0., 1.), vec2(1.7, .2), b);
  c += vec3(.9, .95, 1.) * .7 * softbox(d, vec3(.95, .12, .7), vec3(0., 1., 0.), vec2(.26, .8), b);
  c += vec3(1., .78, .52) * .5 * softbox(d, vec3(-.2, -.9, .45), vec3(0., 0., 1.), vec2(1.7, .14), b);
  c += vec3(.8, .92, .84) * .8 * softbox(d, vec3(0., .35, -1.), vec3(0., 1., 0.), vec2(1.8, .16), b);
  return c;
}
void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(uEye - vWorld);
  if (dot(n, v) < 0.) n = -n;
  float ao = 1.;
  float gloss = uRough;
  vec3 base = uColor;

  if (uSlits > 0. && vLocal.y > uCupSpan.x + 3.) {
    float s = abs(fract(vLocal.w / 6.2831853 * uSlits + .125) - .5);
    if (s > .5 - .35 / max(length(vLocal.xz), 1.) * uSlits * .32) discard;
  }
  if (vInner > .5) ao *= .5;
  float metal = uMetal;
  if (vCap > .5) { gloss = .85; metal *= .45; base *= .8; }
  if (uBrushed > 0. && vCap < .5) {
    // lathe marks run round the part, so they vary along its length
    float line = noise(vLocal.y * 26.) - .5;
    n = normalize(n + vec3(0., line * .018 * uBrushed, 0.));
    gloss += (noise(vLocal.y * 5. + 4.) - .5) * .07 * uBrushed;
  }
  if (uAnneal > 0. && vCap < .5) {
    // rifle necks are heat treated, which leaves a straw and violet tint
    float heat = smoothstep(uAnneal - 5.5, uAnneal + 1.5, vLocal.y);
    base = mix(base, base * vec3(.8, .66, .98), heat * .75);
    base = mix(base, base * vec3(1.08, .84, .6), smoothstep(0., .5, heat) * (1. - heat) * 1.2);
  }
  if (uStampRadius > 0. && vLocal.y < .3 && vCap < .5 && vInner < .5) {
    vec2 uv = vec2(vLocal.x, vLocal.z) / uStampRadius * .5 + .5;
    float ink = texture(uStamp, uv).r;
    float edge = ink - texture(uStamp, uv + vec2(.006, -.006)).r;
    base *= 1. - ink * .62;
    n = normalize(n + vec3(edge * .8, 0., edge * .8));
  }
  if (uCrimp > 0. && vCap < .5) {
    float r = length(vLocal.xz);
    float top = smoothstep(uCupSpan.y - 3.4, uCupSpan.y - 1.6, vLocal.y);
    float ray = abs(fract(vLocal.w / 6.2831853 * 8.) - .5) * 2.;
    float crease = smoothstep(1. - .55 / max(r, .6), 1., ray) * top * uCrimp;
    ao *= 1. - crease * .75;
  }

  vec3 r = reflect(-v, n);
  float facing = max(dot(n, v), 0.);
  vec3 f0 = mix(vec3(.04), base, metal);
  vec3 fresnel = f0 + (max(vec3(1. - gloss), f0) - f0) * pow(1. - facing, 5.);
  vec3 spec = room(r, gloss) * fresnel;
  vec3 key = normalize(uUpright > .5 ? vec3(-.95, .3, .75) : vec3(-.25, .95, .75));
  float wrap = max((dot(n, key) + .35) / 1.35, 0.);
  float bounce = max(dot(n, normalize(vec3(.5, -.6, .7))), 0.);
  vec3 diffuse = base * (1. - metal * .86) * (wrap * vec3(.98, .94, .86) + bounce * vec3(.13, .14, .11) + vec3(.09, .105, .1));
  vec3 c = (spec + diffuse) * ao + uFocusGlow * pow(1. - facing, 2.);
  c *= uDim;
  c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  outColor = vec4(c * uAlpha, uAlpha);
}`
