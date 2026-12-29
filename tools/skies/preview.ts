// node_modules/.bin/tsx tools/skies/preview.ts <outdir> <views.json> [W] [H]: the sky's own shader (src/gull/view/skyDome.ts)
// worked on the processor, with no browser and no town: a view in a fraction of a second, for trying a cloud's shape.
// It turns the fragment's text into C++ (clang's vector types have GLSL's swizzles), so there is one source of the sky.
// It also writes each view's share of sky that is cloud. A view: { name, cam: [e, n, h], look: [e, n, h] or yaw and pitch
// in degrees, fov, el, az (the sun), weather: [cloud, low, visibility], evening, drift: [x, y], moon: [el, az, light] }.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { SkyDome } from '../../src/gull/view/skyDome';
import { skyLight } from '../../src/gull/view/skylight';

const [out, list, w = '640', h = '360'] = process.argv.slice(2);
if (!out || !list) throw new Error('an output directory and a list of views, please');
mkdirSync(out, { recursive: true });
const views = JSON.parse(readFileSync(list, 'utf8'));
const dome = new SkyDome();
const mat = dome.mesh.material;
const U = mat.uniforms as Record<string, { value: unknown }>;
const names = Object.entries(U);
const cpp = (s: string) =>
  s
    .replace(/#include <(tonemapping|colorspace)_fragment>/g, (_, k) => (k === 'tonemapping' ? 'gl_FragColor = tone( gl_FragColor );' : ''))
    .replace(/#ifdef TONE_MAPPING[\s\S]*?#endif/g, '')
    .replace(/^\s*(uniform|varying) (\w+) (\w+);/gm, (_, q, t, n) => `static thread_local ${t === 'sampler2D' ? 'Tex' : t} ${n};`)
    .replace(/\bvec([234])\(/g, 'V$1(')
    .replace(/\bmat2\(/g, 'M2(')
    .replace(/\bfor \(/g, 'for (')
    .replace(/(\d+\.\d*|\.\d+)(e-?\d+)?(?![\w.])/g, '$1$2f')
    .replace(/fwidth\( d \)/g, 'V3( gPixel )')
    .replace(/\bconst int /g, 'static const int ')
    .replace(/\bsmall\b/g, 'small_')
    .replace(/\bnear\b/g, 'near_')
    .replace(/\bfar\b/g, 'far_')
    .replace(/void main\(\)/, 'void shade()')
    .replace(/\bout (vec[234]|float) /g, '$1 &')
    .replace(/\bin (vec[234]|float) /g, '$1 ');
const set = names.map(([n, u]) => {
  const v = u.value as { isTexture?: boolean };
  return v?.isTexture ? `${n} = tex${n};` : `${n} = rd<decltype(${n})>( f );`;
});
const src = `
#include <cmath>
#include <cstdio>
#include <vector>
#include <thread>
#include <string>
typedef float vec2 __attribute__((ext_vector_type(2)));
typedef float vec3 __attribute__((ext_vector_type(3)));
typedef float vec4 __attribute__((ext_vector_type(4)));
static inline vec2 V2(float a,float b){vec2 v;v.x=a;v.y=b;return v;} static inline vec2 V2(float a){return V2(a,a);}
static inline vec3 V3(float a,float b,float c){vec3 v;v.x=a;v.y=b;v.z=c;return v;} static inline vec3 V3(float a){return V3(a,a,a);} static inline vec3 V3(vec2 a,float b){return V3(a.x,a.y,b);} static inline vec3 V3(float a,vec2 b){return V3(a,b.x,b.y);}
static inline vec4 V4(float a,float b,float c,float d){vec4 v;v.x=a;v.y=b;v.z=c;v.w=d;return v;} static inline vec4 V4(vec3 a,float b){return V4(a.x,a.y,a.z,b);} static inline vec4 V4(vec2 a,float b,float c){return V4(a.x,a.y,b,c);} static inline vec4 V4(vec2 a,vec2 b){return V4(a.x,a.y,b.x,b.y);} static inline vec4 V4(float a){return V4(a,a,a,a);}
#define F1(n) static inline vec2 n(vec2 a){return V2(n(a.x),n(a.y));} static inline vec3 n(vec3 a){return V3(n(a.x),n(a.y),n(a.z));} static inline vec4 n(vec4 a){return V4(n(a.x),n(a.y),n(a.z),n(a.w));}
static inline float sin(float a){return sinf(a);} static inline float cos(float a){return cosf(a);} static inline float exp(float a){return expf(a);} static inline float sqrt(float a){return sqrtf(a);} static inline float abs(float a){return fabsf(a);} static inline float floor(float a){return floorf(a);} static inline float log2(float a){return log2f(a);} static inline float exp2(float a){return exp2f(a);}
static inline float fract(float a){return a-floorf(a);} static inline float sign(float a){return a>0?1.f:a<0?-1.f:0.f;} static inline float inversesqrt(float a){return 1.f/sqrtf(a);}
F1(sin) F1(cos) F1(exp) F1(sqrt) F1(abs) F1(floor) F1(fract)
static inline float max(float a,float b){return a>b?a:b;} static inline float min(float a,float b){return a<b?a:b;}
template<class V> static inline V max(V a,V b){return __builtin_elementwise_max(a,b);} template<class V> static inline V min(V a,V b){return __builtin_elementwise_min(a,b);}
static inline vec2 max(vec2 a,float b){return max(a,V2(b));} static inline vec3 max(vec3 a,float b){return max(a,V3(b));} static inline vec4 max(vec4 a,float b){return max(a,V4(b));}
static inline vec2 min(vec2 a,float b){return min(a,V2(b));} static inline vec3 min(vec3 a,float b){return min(a,V3(b));} static inline vec4 min(vec4 a,float b){return min(a,V4(b));}
static inline float pow(float a,float b){return powf(a,b);} static inline float mod(float a,float b){return a-b*floorf(a/b);}
static inline vec3 pow(vec3 a,vec3 b){return V3(powf(a.x,b.x),powf(a.y,b.y),powf(a.z,b.z));}
static inline float atan(float a,float b){return atan2f(a,b);}
template<class V> static inline V clamp(V a,float b,float c){return min(max(a,b),c);}
template<class V> static inline V mix(V a,V b,float t){return a+(b-a)*t;} template<class V> static inline V mix(V a,V b,V t){return a+(b-a)*t;} static inline float mix(float a,float b,float t){return a+(b-a)*t;}
static inline float step(float a,float b){return b<a?0.f:1.f;}
template<class V> static inline V smoothstep(float a,float b,V x){V t=clamp((x-a)/(b-a),0.f,1.f);return t*t*(3.f-2.f*t);}
static inline float dot(vec2 a,vec2 b){return a.x*b.x+a.y*b.y;} static inline float dot(vec3 a,vec3 b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline float dot(vec4 a,vec4 b){return a.x*b.x+a.y*b.y+a.z*b.z+a.w*b.w;}
template<class V> static inline float length(V a){return sqrtf(dot(a,a));} template<class V> static inline V normalize(V a){return a/length(a);} 
struct mat2{float a,b,c,d;}; static inline mat2 M2(float a,float b,float c,float d){return {a,b,c,d};} static inline vec2 operator*(mat2 m,vec2 v){return V2(m.a*v.x+m.c*v.y,m.b*v.x+m.d*v.y);}
struct Pic{int n;std::vector<std::vector<unsigned char>> mip;}; typedef const Pic* Tex;
static Pic load(const char*p,int n){Pic t;t.n=n;std::vector<unsigned char> d(n*n*4);FILE*f=fopen(p,"rb");if(!f||fread(d.data(),1,d.size(),f)!=d.size())exit(3);fclose(f);t.mip.push_back(d);for(int m=n/2;m>=1;m/=2){auto&s=t.mip.back();std::vector<unsigned char> q(m*m*4);for(int y=0;y<m;y++)for(int x=0;x<m;x++)for(int c=0;c<4;c++)q[(y*m+x)*4+c]=(s[(2*y*2*m+2*x)*4+c]+s[(2*y*2*m+2*x+1)*4+c]+s[((2*y+1)*2*m+2*x)*4+c]+s[((2*y+1)*2*m+2*x+1)*4+c]+2)/4;t.mip.push_back(q);}return t;}
static vec4 bil(const Pic*t,int l,vec2 p){int n=t->n>>l;auto&d=t->mip[l];float x=p.x*n-.5f,y=p.y*n-.5f;float fx=floorf(x),fy=floorf(y);int i=((int)fx%n+n)%n,j=((int)fy%n+n)%n,i1=(i+1)%n,j1=(j+1)%n;x-=fx;y-=fy;vec4 r;for(int c=0;c<4;c++){float a=d[(j*n+i)*4+c],b=d[(j*n+i1)*4+c],e=d[(j1*n+i)*4+c],g=d[(j1*n+i1)*4+c];r[c]=((a+(b-a)*x)*(1-y)+(e+(g-e)*x)*y)/255.f;}return r;}
static vec4 textureLod(Tex t,vec2 p,float l){l=clamp(l,0.f,(float)t->mip.size()-1);int a=(int)l;vec4 u=bil(t,a,p);return a+1<(int)t->mip.size()?mix(u,bil(t,a+1,p),l-a):u;}
static vec4 texture2D(Tex t,vec2 p){return textureLod(t,p,0.f);}
static thread_local vec4 gl_FragColor; static thread_local vec4 gl_FragCoord; static float exposure; static bool raw; static float gPixel;
static vec4 tone(vec4 c){if(raw)return c;vec3 v=c.xyz*(exposure/0.6f);vec3 q=max(V3(dot(v,V3(.59719f,.35458f,.04823f)),dot(v,V3(.076f,.90834f,.01566f)),dot(v,V3(.0284f,.13383f,.83777f))),0.f);q=(q*(q*1.00151f+0.20191f))/(q*(q+0.49911f)+0.45221f);return V4(dot(q,V3(1.60475f,-.53108f,-.07367f)),dot(q,V3(-.10208f,1.10813f,-.00605f)),dot(q,V3(-.00327f,-.07276f,1.07602f)),1);}
${cpp(mat.fragmentShader)}
template<class T> static T rd(FILE*f); template<> float rd<float>(FILE*f){float a;if(fscanf(f,"%f",&a)!=1)exit(2);return a;} template<> vec2 rd<vec2>(FILE*f){float a=rd<float>(f);return V2(a,rd<float>(f));} template<> vec3 rd<vec3>(FILE*f){float a=rd<float>(f),b=rd<float>(f);return V3(a,b,rd<float>(f));} template<> vec4 rd<vec4>(FILE*f){float a=rd<float>(f),b=rd<float>(f),c=rd<float>(f);return V4(a,b,c,rd<float>(f));}
int main(int ac,char**av){int W=atoi(av[1]),H=atoi(av[2]);
${names.filter(([, u]) => (u.value as { isTexture?: boolean })?.isTexture).map(([n, u]) => { const i = (u.value as THREE.DataTexture).image as { data: Uint8Array; width: number }; writeFileSync(`${out}/${n}.raw`, i.data); return `Pic P${n}=load("${out}/${n}.raw",${i.width});Tex tex${n}=&P${n};`; }).join('\n')}
std::vector<unsigned char> px(W*H*3);std::vector<std::thread> th;
for(int k=0;k<4;k++)th.emplace_back([&,k]{FILE*f=fopen(av[3],"r");exposure=rd<float>(f);raw=rd<float>(f)>0;vec3 R=rd<vec3>(f),UP=rd<vec3>(f),F=rd<vec3>(f);float ta=rd<float>(f);gPixel=2*ta/H*0.8f;
${set.join('\n')}
fclose(f);for(int y=k;y<H;y+=4)for(int x=0;x<W;x++){float a=(2*(x+.5f)/W-1)*ta*W/H,b=(1-2*(y+.5f)/H)*ta;vRay=(F+R*a+UP*b)*1000.f;gl_FragCoord=V4(x+.5f,H-y-.5f,0,1);shade();for(int c=0;c<3;c++){float v=gl_FragColor[c];if(!(v==v)){v=c==1?0:1;}v=clamp(v,0.f,1.f);if(!raw)v=v<=0.0031308f?v*12.92f:1.055f*powf(v,1/2.4f)-.055f;px[(y*W+x)*3+c]=(unsigned char)(v*255+.5f);}}});
for(auto&t:th)t.join();FILE*o=fopen(av[4],"wb");fprintf(o,"P6 %d %d 255\\n",W,H);fwrite(px.data(),1,px.size(),o);fclose(o);}
`;
writeFileSync(`${out}/sky.cpp`, src);
execFileSync('clang++', ['-O2', '-ffast-math', '-fno-finite-math-only', '-march=native', '-w', '-pthread', '-o', `${out}/sky`, `${out}/sky.cpp`], { stdio: 'inherit' });
const D = Math.PI / 180;
const dir = (el: number, az: number) => new THREE.Vector3(Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), -Math.cos(az * D) * Math.cos(el * D));
for (const v of views) {
  const [cloud, low, vis] = v.weather ?? [0.35, 0.25, 30000];
  const el = v.el ?? 55;
  const L = skyLight(el, cloud, low, vis, v.evening ?? 0);
  const sun = dir(el, v.az ?? 180);
  dome.set(L, cloud, Math.min(1, Math.max(0, (6000 - vis) / 5000)), sun, v.moon ? { dir: dir(v.moon[0], v.moon[1]), light: v.moon[2], colour: new THREE.Color(0.62, 0.74, 1) } : undefined);
  const at = new THREE.PerspectiveCamera();
  const [e, n, up] = v.cam ?? [0, 0, 30];
  at.position.set(e, up, -n);
  dome.over.set(...((v.drift ?? [0, 0]) as [number, number]));
  dome.update(at, 0, 0, 0);
  const F = v.look ? new THREE.Vector3(v.look[0] - e, v.look[2] - up, -v.look[1] + n).normalize() : dir(v.pitch ?? 15, v.yaw ?? 0);
  const R = F.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  const UP = R.clone().cross(F);
  const nums = (x: unknown): number[] => (typeof x === 'number' ? [x] : x instanceof THREE.Vector4 ? x.toArray() : x instanceof THREE.Vector3 ? x.toArray() : x instanceof THREE.Vector2 ? x.toArray() : []);
  if (v.disc === false) dome.disc = false;
  const all = [L.exposure, v.raw ? 1 : 0, ...R.toArray(), ...UP.toArray(), ...F.toArray(), Math.tan(((v.fov ?? 50) * D) / 2), ...names.flatMap(([, u]) => nums(u.value))];
  if (v.disc === false) dome.disc = true;
  if (all.some((x) => !Number.isFinite(x))) throw new Error('not a number in ' + v.name);
  writeFileSync(`${out}/u.txt`, all.join(' '));
  execFileSync(`${out}/sky`, [w, h, `${out}/u.txt`, `${out}/${v.name}.ppm`], { stdio: 'inherit' });
}
