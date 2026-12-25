#version 330
// Relay 09. All distances in probe body units. No texture dependencies.
out vec4 frag;
uniform int shot;
uniform float t;
uniform vec2 resolution;
const vec3 violet = vec3(.47,.26,.96), ice=vec3(.13,.6,1.), fire=vec3(1.,.29,.055);
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float hash(vec2 p){
    vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
    vec2 a=floor(p),b=fract(p);
    b=b*b*(3.-2.*b);
    return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
float clouds(vec2 p){
    float n=0.,w=.53;
    for(int i=0;i<8;i++){
        n+=noise(p)*w;w*=.515;p=mat2(1.65,1.26,-1.26,1.65)*p+8.3;
    }
    return n;
}
float stars(vec2 uv,float size,float seed){
    vec2 g=uv*size+seed,id=floor(g);
    float r=hash(id);
    if(r<.79)return 0.;
    vec2 m=fract(g)-.15-.7*vec2(hash(id+7.),hash(id-4.));
    return exp(-dot(m,m)*1000./(size*.112))*pow(r,12.);
}
vec3 planet(vec2 p,float rad,vec3 sky,vec3 hue,float bright){
    float h=length(p)-rad;
    vec2 q=normalize(p);
    float glow=.26+.74*max(0.,dot(q,normalize(vec2(.6,1.))));
    vec3 light=hue*glow*bright;
    vec3 rim=light*(.48*exp(-abs(h)*9.)+.8*exp(-abs(h)*38.)+1.1*exp(-abs(h)*190.));
    if(h>0.)return sky+rim;
    vec3 norm=vec3(p/rad,sqrt(max(0.,1.-dot(p,p)/(rad*rad))));
    vec2 uv=norm.xy/(norm.z+.8)*rad*5.;
    uv.x+=t*.06;
    float land=clouds(uv*2.),storm=clouds(uv*4.4+2.*land);
    float mist=clamp((storm-.39)*4.,0.,1.);
    float N=clamp(dot(norm,normalize(vec3(.66,.65,-.47))),0.,1.);
    vec3 water=vec3(.032,.063,.13)+hue*.19;
    vec3 surface=mix(water,vec3(.85,.85,1.),mist);
    vec3 c=surface*(.03+1.34*N)*bright*glow;
    c+=mist*light*.7*exp(h*3.);
    c+=vec3(1.,.57,.19)*smoothstep(.67,.81,noise(uv*132.)*.24+land*.76)*step(storm,.48)*.6;
    return c+rim+vec3(.01,.016,.042);
}
vec3 background(vec2 p,vec3 hue,float shift,float angle){
    vec2 q=rot(angle)*p;
    vec2 uv=q+vec2(float(shot)*4.71,t*.05);
    float n=clouds(uv*2.);
    float n2=clouds(uv*4.+2.5*n);
    float fog=exp(-1.8*abs(q.y-.5*q.x+.5*n-.5));
    vec3 c=vec3(.012,.017,.065)+hue*.035;
    c+=mix(violet,hue,n)*pow(n2,2.)*fog*1.5;
    c+=vec3(.9,.72,.84)*pow(n,5.)*fog*1.5;
    c+=vec3(.73,.82,1.)*(stars(uv,72.,1.)*.68+stars(uv,142.,2.)*.44+stars(uv,31.,3.)*1.8);
    if(shot==0||shot==3||shot==6){
        c=planet(q-vec2(-.37,.85),.17,c,vec3(.56,.43,.76),.63);
    }
    float radius=shot==3?1.12:3.1;
    vec2 center=vec2(.46,-radius-shift+.07*t);
    c=planet(q-center,radius,c,hue,1.);
    vec2 sun=q-center-vec2(.17,radius-.008);
    float flare=length(sun);
    vec3 shine=mix(vec3(1.,.48,.23),hue,.3);
    if(shot!=3)c+=shine*(.034/(flare+.012)+.29*exp(-abs(sun.y)*110.-abs(sun.x)*3.));
    return c;
}
float box(vec3 p,vec3 b){
    vec3 q=abs(p)-b;
    return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);
}
float tube(vec3 p, float r,float h){return max(length(p.xy)-r,abs(p.z)-h);}
void put(inout vec2 hit,float d,float id){if(d<hit.x)hit=vec2(d,id);}
vec2 map(vec3 p){
    vec3 q=abs(p);
    vec2 result=vec2(box(p,vec3(.37,.34,.35))-.038,1.);
    put(result,box(vec3(p.xy,p.z+.26),vec3(.419,.39,.092))-.012,2.);
    put(result,tube(p-vec3(0,0,.42),.319,.088)-.012,3.);
    put(result,tube(p-vec3(0,0,.52),.255,.048),2.);
    put(result,tube(p-vec3(0,0,.58),.215,.04),3.);
    put(result,tube(p-vec3(0,0,.624),.18,.01),4.);
    put(result,tube(p.yzx,.052,1.),3.);
    vec3 a=vec3(q.x-1.32,p.y,p.z);
    a.yz=rot(.25)*a.yz;
    put(result,box(a,vec3(.71,.346,.019)),5.);
    put(result,box(vec3(q.x-.45,p.yz),vec3(.052,.15,.115)),2.);
    put(result,box(vec3(q.x-.3,p.y-.58,p.z+.22),vec3(.007,.4,.007)),3.);
    put(result,box(vec3(q.x-.3,p.y-.91,p.z+.22),vec3(.014,.044,.014)),1.);
    put(result,tube(vec3(p.x,p.z,p.y-.41),.092,.075),2.);
    put(result,box(vec3(p.x,p.y-.508,p.z),vec3(.065,.029,.055)),6.);
    put(result,tube(vec3(p.x,p.z,p.y+.47),.038,.16),3.);
    float dish=length(p-vec3(0,-1.01,.0));
    put(result,max(abs(dish-.39)-.012,-p.y-.74),1.);
    put(result,tube(vec3(p.x,p.z,p.y+.83),.013,.15),2.);
    return result;
}
float grid(vec2 xy){
    vec2 s=abs(fract(xy)-.5);
    return max(s.x,s.y);
}
vec3 material(vec3 p,vec3 n,vec3 v,float id,vec3 signal){
    vec3 l=normalize(vec3(.63,.77,.34));
    float nl=dot(n,l),rim=pow(1.-max(0.,dot(n,v)),3.);
    float gloss=pow(max(dot(n,normalize(v+l)),0.),32.);
    vec3 albedo=vec3(.9,.9,.96);
    vec3 extra=vec3(0.);
    if(id==1.){
        if(grid(p.xy*vec2(4.2,2.9)+.5)>.49)albedo*=.65;
        if(abs(p.x)>.366 && abs(p.y)<.21 && p.z>-.12){
            albedo=vec3(.18,.17,.24);
            if(fract(17.*p.y)>.51)albedo*=.28;
        }
    }
    if(id==2.){
        albedo=vec3(.96,.5,.085)*(.55+.58*noise((p.xy+p.z)*88.));
        if(noise(p.xy*59.)>.74)extra+=albedo*.38;
    }
    if(id==3.)albedo=vec3(.21,.22,.27)+.09*sin(p.z*280.);
    if(id==4.){
        float rad=length(p.xy);
        return vec3(.027,.038,.09)+signal*(1.42*exp(-rad*29.)+.4*exp(-abs(rad-.126)*190.)+.09)
            +vec3(.65,.89,1.)*.6*exp(-length(p.xy-vec2(.064,.064))*48.);
    }
    if(id==5.){
        vec2 coord=vec2((abs(p.x)-.61)/1.42,p.y/.672+.5);
        albedo=mix(vec3(.04,.12,.45),vec3(.18,.25,.63),noise(floor(coord*vec2(18.,8.))));
        if(grid(coord*vec2(18,8))>.466)albedo=mix(albedo,vec3(.56,.6,.94),.55);
        if(grid(coord*vec2(3.,1.))>.487)albedo=vec3(.92,.72,.43);
        if(grid(coord)>.484)albedo=vec3(.57,.63,.77);
        if(abs(n.x)>.85||abs(n.y)>.86)albedo=vec3(.86,.67,.36);
        extra+=.25*albedo+gloss*vec3(.4,.55,.8);
    }
    if(id==6.)return signal*2.5;
    vec3 env=vec3(.135,.191,.39)*(.8-.32*n.y)+vec3(1.1,.78,.59)*max(nl,0.);
    vec3 c=albedo*env+gloss*vec3(.83,.7,.56);
    c+=rim*mix(vec3(.17,.37,.87),vec3(1.,.84,.52),smoothstep(-.2,.4,nl));
    c+=signal*.06*max(0.,n.z);
    return c;
}
vec3 satellite(vec2 uv,vec3 sky,float size,vec3 angles,vec3 signal){
    uv*=size;
    mat3 r=mat3(1.);
    r[0].xy=rot(angles.z)*r[0].xy;
    r[1].xy=rot(angles.z)*r[1].xy;
    for(int j=0;j<3;j++){r[j].xz=rot(angles.x)*r[j].xz;r[j].yz=rot(angles.y)*r[j].yz;}
    vec3 ro=r*vec3(0.,0.,6.);
    vec3 rd=r*normalize(vec3(uv,-6.));
    float depth=3.65;
    vec3 c=sky;
    for(int j=0;j<85;j++){
        vec3 pos=ro+rd*depth;
        vec2 res=map(pos);
        if(res.x<.0016){
            vec2 h=vec2(.001,0.);
            vec3 n=normalize(vec3(map(pos+h.xyy).x-map(pos-h.xyy).x,
                                  map(pos+h.yxy).x-map(pos-h.yxy).x,
                                  map(pos+h.yyx).x-map(pos-h.yyx).x));
            c=material(pos,n,-rd,res.y,signal);break;
        }
        depth+=res.x;
        if(depth>8.4)break;
    }
    vec3 lens=transpose(r)*vec3(0,0,.634);
    vec2 d=uv-lens.xy*6./(6.-lens.z);
    float power=shot==2||shot==5 ? .7+.68*sin(t*21.) : .25;
    c+=signal*power*(.06/(length(d)+.024)+.81*exp(-abs(d.y)*160.-abs(d.x)*1.7));
    return c;
}
void main(){
    vec2 p=(gl_FragCoord.xy-resolution*.5)*2./resolution.x;
    vec3 hues[8]=vec3[](vec3(.22,.46,1.),vec3(.85,.41,.14),vec3(.86,.072,.075),violet,fire,ice,vec3(.31,.28,.74),vec3(.16,.67,.73));
    float angles[8]=float[](-.38,.74,.28,-.62,.91,-.47,.3,.55);
    float heights[8]=float[](.42,.19,.38,-.26,.48,.22,.1,.05);
    vec3 hue=hues[shot];
    vec3 sky=background(p,hue,heights[shot],angles[shot]);
    vec3 signal=(shot==2||shot==4)?vec3(1.,.054,.016):ice;
    float sizes[8]=float[](2.14,1.16,.64,3.84,1.35,.9,2.44,2.9);
    float yaw[8]=float[](.57,-.78,.41,-.71,.92,-.66,-.39,.32);
    float roll[8]=float[](-.61,.45,.16,-.85,-.67,.52,.18,-.48);
    float offset=(t-.5);
    vec2 drift=vec2(.09*offset,.07+.09*sin(t*2.+float(shot)));
    if(shot==7){
        drift+=vec2(-.29,.13+.36*t);
        sky=satellite(p-vec2(.9-.7*t,-.64+.37*t),sky,4.0-1.1*t,vec3(-.41,.35,.23+t*.52),fire);
    }
    float speed=shot==7?1.45:shot==2||shot==5?1.1:.42;
    vec3 rgb=satellite(p-drift,sky,sizes[shot]*(1.-speed*offset*.29),
        vec3(yaw[shot]+offset*speed*.67,.34+offset*.15,roll[shot]+offset*speed*.31),signal);
    rgb*=1.-.061*dot(p,p);
    rgb=pow(max(rgb,vec3(0)),vec3(.93));
    frag=vec4(rgb+.022*(hash(gl_FragCoord.xy)-.5),1.);
}
