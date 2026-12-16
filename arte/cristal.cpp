// Material do Limiar Ghost. Gera uma vista ortográfica com alfa, sem fotografias.
// Compilação opcional e parâmetros em README.md. O navegador só lê o WebP.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <webp/encode.h>

namespace {
using std::min;
using std::max;
using std::abs;
struct RGB {
    float r,g,b;
    RGB operator+(RGB a) const { return {r+a.r,g+a.g,b+a.b}; }
    RGB operator*(float f) const { return {r*f,g*f,b*f}; }
};
float clamp(float x){ return std::clamp(x,0.f,1.f); }
float sq(float f){return f*f;}
float smooth(float a,float b,float v){
    float f=clamp((v-a)/(b-a));
    return f*f*(3-2*f);
}
float mix(float a,float b,float s){return a+(b-a)*s;}
float hash(int x,int y) {
    uint32_t h=uint32_t(x)*0x8da6b343u+uint32_t(y)*0xd8163841u+0x4869acebu;
    h=(h^(h>>16))*0x7feb352du;
    h=(h^(h>>15))*0x846ca68bu;
    return float(h^(h>>16))*(1.f/4294967296.f);
}
// Bruído triangular para os planos quebrados, cúbico para a névoa interna.
float noise(float x,float y,bool hard=false){
    int i=int(floorf(x)),j=int(floorf(y));
    float a=x-i,b=y-j;
    float q=hash(i,j),r=hash(i+1,j),s=hash(i,j+1),t=hash(i+1,j+1);
    if(hard) return a>b ? q+(r-q)*a+(t-r)*b : q+(t-s)*a+(s-q)*b;
    a=a*a*(3-2*a); b=b*b*(3-2*b);
    return mix(mix(q,r,a),mix(s,t,a),b);
}
float fbm(float x,float y,int oct,bool hard=false,float persistence=.54f) {
    float h=0,a=1;
    for(int k=0;k<oct;k++){
        h+=a*(noise(x,y,hard)-.5f);
        const float next=x*1.57f+y*1.34f+19.16f;
        y=y*1.57f-x*1.34f-4.36f; x=next; a*=persistence;
    }
    return h;
}
float edge(float x,float y){
    int i=int(floorf(x)),j=int(floorf(y));
    float near=8,second=8;
    for(int q=i-1;q<=i+1;q++)for(int r=j-1;r<=j+1;r++){
        float d=sq(x-q-.08f-.84f*hash(q,r))+sq(y-r-.08f-.84f*hash(q+82,r+131));
        second=min(second,max(near,d)); near=min(near,d);
    }
    return sqrtf(second)-sqrtf(near);
}
float smin(float a,float b,float k){
    return min(a,b)-sq(max(0.f,k-abs(a-b)))*(.25f/k);
}
struct Shape {float depth,dist;};
Shape geometry(float x,float y) {
    float skirt=clamp((y+28)/144), w=99+26*sq(skirt);
    float u=x/w;
    float fold=cosf(8.63f*u+.38f*sinf(y*.042f)-.28f);
    float hem=111+fold*16-12*u*u+4*sinf(13*u+.7f);
    float side=1-sq(u)-sq(min(0.f,y+26)/104);
    float d=smin(side*49,hem-y,24);
    float fine=fbm(x*.041f,y*.039f,7,true);
    d+=fine*(.85f+1.95f*skirt);
    float z=sqrtf(max(0.f,1-sq(1-min(1.f,d/49))))*(86-17*skirt);
    z+=(10*fold+5*sinf(17*u+skirt*2))*sq(skirt);
    return {z,d};
}
// Combinação de facetas planas, estrias e microfissuras em três escalas.
float relief(float x,float y){
    float a=fbm(.024f*x+.007f*y,.018f*y-.004f*x,4,true,.46f);
    float b=fbm(x*.155f+y*.108f,y*.063f,6,true,.5f);
    float c=fbm(x*1.2f,y*.88f,4,true);
    return a*15+b*.93f+c*.093f;
}
float vein(float x,float y){
    // Fendas de escala diferente atravessam a rocha em diagonais.
    float u=x+fbm(x*.045f,y*.06f,7,true)*4;
    float v=y+fbm(x*.053f+2,y*.056f,7,true)*4.7f;
    float a=abs(v-(31-.47f*u+13*sinf(u*.056f)+fbm(u*.085f,7,6,true)*9));
    float b=abs(u-(-12+.35f*v+18*sinf(v*.049f)+fbm(v*.079f,3,6,true)*12));
    float c=abs(v-(-61+.55f*u+fbm(u*.036f,1,7,true)*17));
    float veins=min(a,min(b+max(0.f,10-v),c+max(0.f,50+u)));
    float cuts=edge(u*.021f+1.76f,v*.017f-1.2f)*18;
    float mask=fbm(x*.026f+31,y*.025f,5);
    return min(veins,cuts+max(0.f,.22f-mask)*4.2f);
}
RGB cyan{.01f,.97f,1.0f},silver{.82f,.95f,1.f},amber{1.f,.73f,.5f};
float spot(float x,float y,float r){return expf(-(x*x+y*y)/(r*r));}
RGB shade(float x,float y,Shape s){
    const float eps=.094f;
    float gx=(geometry(x-eps,y).depth-geometry(x+eps,y).depth)/(2*eps);
    float gy=(geometry(x,y-eps).depth-geometry(x,y+eps).depth)/(2*eps);
    float rim=expf(-s.dist*.108f), bevel=expf(-s.dist*.62f);
    float rough=.23f+.38f*rim+.19f*clamp((-y-60)/50);
    float u=x*.019f+y*.014f+.013f*fbm(x*.1f,y*.1f,4,true);
    float v=y*.022f-x*.007f;
    float plane=hash(int(floorf(u)),int(floorf(v)));
    float split=(u-floorf(u))>(v-floorf(v))?1.f:-1.f;
    float facet=(plane-.5f)*split;
    float ax=gx+(relief(x-eps,y)-relief(x+eps,y))*rough/(2*eps)+facet*.88f;
    float ay=gy+(relief(x,y-eps)-relief(x,y+eps))*rough/(2*eps)-facet*.73f;
    float nz=1/sqrtf(1+ax*ax+ay*ay),nx=ax*nz,ny=ay*nz;
    float a=x+s.depth*.14f+ax*2,b=y+s.depth*.22f+ay*2;
    float striae=fbm(x*.184f+y*.13f,y*.062f,7,true,.62f);
    float cloud=fbm(a*.037f,b*.033f,7,false,.63f);
    float frost=fbm(x*.094f+4,y*.078f,8,true,.71f);
    float fissure=vein(x,y);
    float ice=clamp(.33f+.72f*cloud+.4f*frost);
    float flare=.86f*spot(x+34,y-42,48)+spot(x-51,y-69,40)*.76f+
        spot(x-19,y+94,31)*.75f+.33f*spot(x+93,y+10,29);
    float flux=(.20f+flare)*(.42f+ice*1.25f)*(.95f+facet*.74f);
    float light=expf(-fissure*.14f)*.53f+expf(-fissure*1.4f)*.67f;
    float cracks=expf(-fissure*4.2f);
    RGB c=RGB{.012f,.045f,.071f}+RGB{.022f,.145f,.19f}*(ice+.35f*striae+.3f*frost);
    c=c+RGB{.0f,.48f,.51f}*(flux*(.28f*ice+light))+
        cyan*((.51f+ice)*cracks)+silver*(.57f*cracks*flux);
    c=c+RGB{.03f,.34f,.4f}*(expf(-edge(a*.086f,b*.063f)*49)*ice*flux);
    float spec=clamp(-.55f*nx-.69f*ny+.47f*nz);
    float warm=clamp(.89f*nx-.1f*ny+.42f*nz);
    float cold=clamp(-.84f*nx+.3f*ny+.43f*nz);
    float glints=clamp(.7f+striae*.65f+frost*.44f);
    float crown=clamp((-y-48)/62);
    c=c+silver*((.34f*powf(spec,11)+.85f*powf(spec,72))*(.6f+crown)*glints)+
        amber*(powf(warm,20)*glints*.95f)+cyan*(powf(cold,13)*.56f*glints);
    c=c+silver*(bevel*(.21f+glints)*.65f+rim*glints*(.21f+crown*.51f))+
        cyan*((rim*.24f+.14f*(1-nz))*glints);
    float fracture=abs(fbm(x*.038f+3.7f,y*.027f,4,true)+frost*.032f);
    c=c+silver*(expf(-fracture*106)*clamp(striae+.18f)*(.36f+.64f*crown));
    // Olhos de obsidiana, com bisel, reflexo da luz principal e cáustica inferior.
    float ex=(abs(x)-33)/13.4f,ey=(y+33)/22;
    float r=sqrtf(ex*ex+ey*ey);
    if(r<1.8f){
        float bevelLight=clamp(.48f+ey*.38f+.28f*ex*(x>0?1:-1)+striae*.48f);
        c=c*(1-.69f*expf(-sq((r-1.1f)*3.2f)))+
          silver*(bevelLight*expf(-sq((r-1.08f)*17)))+cyan*(.26f*expf(-sq((r-1.1f)*6)));
        float u=ex*(x>0?1:-1);
        RGB eye=RGB{.003f,.017f,.033f}+RGB{.028f,.14f,.21f}*clamp(-ey)
          +cyan*(clamp(ey+.04f)*expf(-sq((r-.91f)*8))*.48f)
          +silver*(spot(u+.3f,ey+.55f,.13f)*.91f+spot(u-.06f,ey+.4f,.051f)*.53f)
          +silver*(.18f*expf(-sq((r-.84f)*17))*clamp(-ey));
        float t=smooth(.97f,1.02f,r);
        c=c*t+eye*(1-t);
    }
    return c;
}
} // namespace
int main(int argc,char**argv){
    if(argc!=3)return 1;
    int n=std::atoi(argv[1]);
    if(n<128||n>8192)return 1;
    std::vector<uint8_t> data(size_t(n)*n*4);
    const float pitch=300.f/n;
    #pragma omp parallel for schedule(dynamic,8)
    for(int j=0;j<n;j++)for(int i=0;i<n;i++){
        float x=(i+.5f)*pitch-150,y=(j+.5f)*pitch-150;
        Shape s=geometry(x,y);
        if(s.dist < -pitch)continue;
        auto pixel=data.data()+(j*n+i)*4;
        RGB col=shade(x,y,s);
        pixel[0]=clamp(col.r)*255; pixel[1]=clamp(col.g)*255; pixel[2]=clamp(col.b)*255;
        pixel[3]=clamp(.5f+s.dist/pitch)*255;
    }
    uint8_t* out=nullptr;
    size_t len=WebPEncodeRGBA(data.data(),n,n,n*4,94,&out);
    if(!len)return 2;
    FILE* f=std::fopen(argv[2],"wb");
    if(!f)return 3;
    bool ok=std::fwrite(out,1,len,f)==len;
    WebPFree(out);
    return std::fclose(f)==0&&ok?0:4;
}
