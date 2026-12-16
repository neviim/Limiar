// Limiar Ghost. Vista ortográfica de um véu com luz transmitida e névoa.
// As coordenadas da superfície são as mesmas do mostrador em ui/mist.js.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <webp/encode.h>

namespace {
using std::abs;
using std::min;
using std::max;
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
template<class T> T mix(T a,T b,float t){return a*(1-t)+b*t;}
float hash(int x,int y) {
    uint32_t h=uint32_t(x)*0x8da6b343u+uint32_t(y)*0xd8163841u+0x4869acebu;
    h=(h^(h>>16))*0x7feb352du;
    h=(h^(h>>15))*0x846ca68bu;
    return float(h^(h>>16))*(1.f/4294967296.f);
}
float noise(float x,float y){
    int i=int(floorf(x)),j=int(floorf(y));
    float a=x-i,b=y-j;
    a=a*a*(3-2*a); b=b*b*(3-2*b);
    return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b);
}
float fbm(float x,float y,int oct=5) {
    float h=0,a=1;
    for(int k=0;k<oct;k++){
        h+=a*(noise(x,y)-.5f);
        float next=x*1.57f+y*1.34f+19.16f;
        y=y*1.57f-x*1.34f-4.36f; x=next; a*=.5f;
    }
    return h;
}
float spot(float x,float y){ return expf(-x*x-y*y); }
const RGB pearl{1,.99f,.958f}, moon{.67f,.92f,1}, warm{1,.82f,.61f};
struct Pixel {
    RGB color{};
    float alpha=0;
    void over(RGB c,float a){
        a=clamp(a);
        color=c*a+color*(1-a);
        alpha=a+alpha*(1-a);
    }
};

// Leve inclinação para a direita. As dobras se abrem conforme o tecido
// perde contato com o domo. A borda de trás aparece por transparência.
struct Veil {float x,y,z,u,side,fold,hem,fall;};
Veil shape(float x,float y,float layer=0) {
    float t=clamp((y+60)/173), f=t*t;
    float lift=smooth(18,88,y);
    float w=73+6*t+17*f+lift*lift*33+5*sinf(4*t)*t;
    float u=(x-5+f*12+3*t*sinf(t*6)+6*lift)/w;
    float dome=min(0.f,(y+51)/81);
    float side=1-u*u-dome*dome;
    float a=asinf(std::clamp(u*.91f,-.999f,.999f));
    float phi=13*a-.8f*sinf(4*a+1.4f)+.68f*sinf(y*.025f+u*3)+2.2f*layer;
    float fold=.68f*cosf(phi)+.26f*cosf(23*a+1.4f*cosf(9*a)+y*.017f)+.16f*sinf(6*a+layer*2);
    float z=sqrtf(max(0.f,side))*(74+15*t)+14*fold*t*smooth(-58,29,y)*smooth(1.07f,.76f,abs(u));
    float hem=111-27*u*u+13*fold+6*sinf(6*u+1)+7*u-7*sq(u*u)-layer*18;
    return {x,y,z,u,side*37,fold,hem,t};
}
RGB light(Veil v){
    const float eps=.44f;
    float x=v.x,y=v.y;
    float nx=(shape(x-eps,y).z-shape(x+eps,y).z)/(2*eps);
    float ny=(shape(x,y-eps).z-shape(x,y+eps).z)/(2*eps);
    float nz=1/sqrtf(1+nx*nx+ny*ny);
    nx*=nz;ny*=nz;
    float facing=clamp(-.71f*nx-.66f*ny+.23f*nz);
    float rim=expf(-max(v.side,0.f)*.18f);
    float crown=spot((x+31)/68,(y+110)/56);
    float edge=spot((x-65)/39,(y+34)/94);
    float ambient=clamp(.46f-.32f*v.fall+.25f*v.fold*v.fall);
    RGB c=mix(RGB{.18f,.26f,.36f},RGB{.72f,.76f,.82f},ambient);
    c=c+warm*(.37f*facing+.14f*crown)+moon*(.30f*edge+.22f*clamp(nx-.25f));
    c=c+pearl*((.16f*rim+.09f*sq(1-nz))*(1-.7f*v.fall)+.08f*crown);
    c=c+warm*(.19f*spot((x+67)/28,(y+22)/110));
    c=c+moon*(.28f*spot((x-26)/75,(y-94)/40));
    float grain=fbm(x*.27f,y*.21f,4)+.65f*fbm(x*1.8f,y*1.9f,3);
    return c+pearl*(.032f*grain+.036f*fbm(v.u*6,y*.025f));
}

// Reflexos de uma janela, oclusão no encaixe e luz azul na borda inferior.
RGB eyes(RGB c,float x,float y){
    bool right=x>15;
    float u=(x-(right?46.f:-17.f))/(right?11.8f:14.6f);
    float v=(y-(right?-52.f:-49.f))/(right?17.3f:18.6f);
    u-=v*.047f;
    float r=sqrtf(u*u+v*v);
    if(r>2.5f)return c;
    float shadow=expf(-sq((r-1)*2.38f));
    c=c*(1-(.43f-.18f*v)*shadow)+pearl*(.34f*clamp(v+.27f*u)*expf(-sq((r-1.12f)*10)));
    RGB eye=RGB{.012f,.024f,.05f}+RGB{.03f,.105f,.17f}*clamp(-v)+
        moon*(.27f*clamp(v)*expf(-sq((r-.92f)*7.5f)))+
        pearl*(.17f*clamp(-v)*expf(-sq((r-.92f)*14)));
    float window=spot((u+.32f-.36f*(v+.48f))/.205f,(v+.48f)/.224f);
    eye=eye+pearl*(.94f*smooth(.21f,.85f,window)+.24f*window+
        .55f*spot((u-.03f)/.06f,(v+.53f)/.072f)+.08f*spot((u+.34f)/.46f,(v+.51f)/.33f));
    return mix(eye,c,smooth(.955f,1.045f,r));
}

// Deformação sucessiva das coordenadas. As regiões onde o campo muda
// de sinal formam filamentos finos entre as camadas de vapor.
void vortex(float& x,float& y,float cx,float cy,float size,float angle){
    float dx=x-cx,dy=y-cy;
    float a=angle*spot(dx/size,dy/size);
    x=cx+dx*cosf(a)-dy*sinf(a);
    y=cy+dx*sinf(a)+dy*cosf(a);
}
float smoke(float x,float y){
    vortex(x,y,-111,59,34,2.54f);
    vortex(x,y,108,43,26,-3.45f);
    vortex(x,y,51,112,18,3.5f);
    vortex(x,y,-55,112,24,-3.6f);
    float a=fbm(x*.013f,y*.018f,4),b=fbm(x*.022f+15,y*.018f-7,3);
    float u=x+30*a,v=y+26*b;
    float c=fbm(u*.017f,v*.023f,3);
    float d=fbm(.019f*u+3+c*.55f,.016f*v+c*.65f,3);
    float thread=d+.39f*c;
    return .07f+clamp(.46f+c)*.52f+expf(-abs(thread)*9)*.71f+expf(-abs(thread-.13f)*33)*.32f;
}
Pixel draw(float x,float y){
    Veil v=shape(x,y);
    Pixel p;
    float envelope=smooth(168,126,abs(x))*smooth(167,131,abs(y));
    if(envelope==0)return p;
    float fall=v.fall;
    float taper=smooth(-55,87,y);
    float haze=smoke(x,y);
    float cloud=fbm(x*.039f,y*.033f,6);
    float edge=(1-abs(v.u))*(73+51*fall*fall);
    float wisp=spot((edge+5+cloud*23)/38,(y-54)/70);
    float under=spot(x/106,(y-108-cloud*16)/35);
    float aura=expf(-abs(v.side)*.072f)*smooth(122,36,y);
    p.over(moon,(.57f*(wisp+under)*haze+.32f*aura)*envelope);
    float side=v.side+2*taper+cloud*(1+20*taper)*taper;
    float veil=smooth(-1.3f-12*taper,2.6f+14*taper,side);
    if(veil<=0)return p;
    Veil back=shape(x,y,1);
    float lower=v.hem-y;
    float hem=lower+6*cloud;
    float backEdge=back.hem-y+8*cloud;
    p.over(moon,veil*smooth(-7,12,backEdge)*(.46f+.14f*back.fold));
    float gauze=clamp(1-.25f*smooth(-42,85,y)-.15f*fall+.13f*v.fold*fall+.18f*fall*cloud);
    float drift=smooth(55,117,y);
    float alpha=veil*gauze*mix(smooth(-2,3,hem),smooth(-19,29,hem),.62f*drift);
    RGB c=light(v)+pearl*(.36f*expf(-abs(hem)*.64f)+.20f*expf(-abs(backEdge)*.45f));
    p.over(eyes(c,x,y),alpha);
    p.over(moon,veil*haze*(.32f*expf(-abs(hem)*.05f)+.09f*taper)*envelope);
    return p;
}
} // namespace

int main(int argc,char**argv){
    if(argc!=3)return 1;
    int n=std::atoi(argv[1]);
    if(n<128||n>8192)return 1;
    std::vector<uint8_t> data(size_t(n)*n*4);
    const float pitch=340.f/n;
    #pragma omp parallel for schedule(dynamic,8)
    for(int j=0;j<n;j++)for(int i=0;i<n;i++){
        Pixel p=draw((i+.5f)*pitch-170,(j+.5f)*pitch-170);
        if(p.alpha<.002f) continue;
        auto pixel=data.data()+(j*n+i)*4;
        RGB c=p.color*(1/p.alpha);
        pixel[0]=clamp(c.r)*255; pixel[1]=clamp(c.g)*255; pixel[2]=clamp(c.b)*255;
        pixel[3]=clamp(p.alpha)*255;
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
