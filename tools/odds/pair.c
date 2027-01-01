// Ultimate Texas Hold'em, ante=1 blind=1, no Trips. Published simple pre-flop and flop rules, exact best choice on the river
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <math.h>
static uint64_t s[2]={88172645463325252ULL,987654321};static inline uint64_t rn(){uint64_t a=s[0],b=s[1];s[0]=b;a^=a<<23;s[1]=a^b^(a>>17)^(b>>26);return s[1]+b;}
#define RK(c) ((c)>>2)
#define SU(c) ((c)&3)
static inline int hi(int m){return 31-__builtin_clz(m);}
static int st[8192];
static int top(int m,int n){int r=0;for(int i=0;i<n;i++){int b=m?hi(m):0;r=r*16+(m?b+1:0);if(m)m^=1<<b;}return r;}
typedef struct{int cnt[13];int sm[4],sn[4];}B;
static inline void put(B*b,int c){b->cnt[RK(c)]++;b->sm[SU(c)]|=1<<RK(c);b->sn[SU(c)]++;}
static int ev(const B*b){int m=0,p=0,t=0,q=0;for(int i=0;i<13;i++){int c=b->cnt[i];if(c){m|=1<<i;if(c==2)p|=1<<i;else if(c==3)t|=1<<i;else if(c==4)q|=1<<i;}}
 int f=-1;for(int i=0;i<4;i++)if(b->sn[i]>=5)f=i;
 if(f>=0&&st[b->sm[f]])return (8<<20)+st[b->sm[f]];
 if(q)return (7<<20)+(hi(q)+1)*16+top(m&~(1<<hi(q)),1);
 if(t){int a=hi(t),o=(t&~(1<<a))|p;if(o)return (6<<20)+(a+1)*16+hi(o)+1;}
 if(f>=0)return (5<<20)+top(b->sm[f],5);
 if(st[m])return (4<<20)+st[m];
 if(t)return (3<<20)+(hi(t)+1)*256+top(m&~t,2);
 if(p){int a=hi(p),o=p&~(1<<a);if(o){int c=hi(o);return (2<<20)+(a+1)*256+(c+1)*16+top(m&~(1<<a)&~(1<<c),1);}return (1<<20)+(a+1)*4096+top(m&~p,3);}
 return top(m,5);}
static double blind(int e,const B*b){int c=e>>20;if(c==8)return (e&0xff)==13?500:50;return c==7?10:c==6?3:c==5?1.5:c==4?1:0;}
static int pre(int a,int b){int s_=SU(a)==SU(b),h=RK(a),l=RK(b);if(h<l){int t=h;h=l;l=t;}if(h==l)return h>=1;if(h==12)return 1;if(h==11)return s_||l>=3;if(h==10)return s_?l>=4:l>=6;if(h==9)return s_?l>=6:l>=8;return 0;}
static double pay(int e,int d,double play,const B*pb){int q=(d>>20)>=1;if(e>d)return play+(q?1:0)+blind(e,pb);if(e==d)return 0;return -play-1-(q?1:0);}

static void sti(void){for(int m=0;m<8192;m++){st[m]=0;for(int h=12;h>=4;h--){int w=31<<(h-4);if((m&w)==w){st[m]=h+1;break;}}if(!st[m]&&(m&0x100f)==0x100f)st[m]=4;}}
static int cls(int e){int c=e>>20;return c==8?((e&0xff)==13?0:1):c==7?2:c==6?3:c==5?4:c==4?5:c==3?6:7;}
static int box(int a,int b){int h=RK(a),l=RK(b),u=SU(a)==SU(b);if(h<l){int t=h;h=l;l=t;}if(h==l)return h<=8?1:h-7;if(h==12&&l>=9)return 6+(l-9)*2+u;return 0;}
/* 4, 2 or 0 (wait for the river) */
static int early(int x,int y,const int*bd){if(pre(x,y))return 4;B f={0};for(int k=0;k<3;k++)put(&f,bd[k]);int b3=ev(&f);put(&f,x);put(&f,y);int fe=ev(&f);
 if(RK(x)==RK(y)&&RK(x)>0)return 2;for(int k=0;k<3;k++)if(RK(bd[k])==RK(x)||RK(bd[k])==RK(y))return 2;
 if((fe>>20)>=2&&(fe>>20)>(b3>>20))return 2;for(int q=0;q<4;q++)if(f.sn[q]==4&&((SU(x)==q&&RK(x)>=8)||(SU(y)==q&&RK(y)>=8)))return 2;return 0;}
/* all 990 dealer hands: n[result][qualifies] */
static void deal(const int*bd,int x,int y,int pe,int n[3][2]){int u[52]={0};B BD={0};for(int k=0;k<5;k++){u[bd[k]]=1;put(&BD,bd[k]);}u[x]=u[y]=1;int L[45],z=0;for(int k=0;k<52;k++)if(!u[k])L[z++]=k;
 for(int a=0;a<6;a++)((int*)n)[a]=0;for(int g=0;g<45;g++){B q=BD;put(&q,L[g]);for(int h=g+1;h<45;h++){B r=q;put(&r,L[h]);int d=ev(&r);n[pe>d?0:pe==d?1:2][(d>>20)>=1]++;}}}
static double evp(int n[3][2],double play,double bl){return (n[0][0]*(play+bl)+n[0][1]*(play+1+bl)-n[2][0]*(play+1)-n[2][1]*(play+2))/990.;}

/* covariance of the payout pieces between two players at the same table, and for one player.
   pieces: 0 main game at standard payouts; 1-6 wins with royal..straight (Blind pays); 7-13 makes royal..trips; 14-24 pairs boxes */
#define K 25
int main(int ac,char**av){sti();s[0]^=atol(av[1])*104729;for(int i=0;i<20;i++)rn();long R=atol(av[2]);static double M[2][K],X[K][K],Y[K][K];int dk[52];for(int i=0;i<52;i++)dk[i]=i;
 for(long r=0;r<R;r++){for(int i=0;i<11;i++){int j=i+rn()%(52-i),t=dk[i];dk[i]=dk[j];dk[j]=t;}double F[2][K]={{0}};int ix[2][6],ni[2]={0,0};B d={0};for(int i=0;i<7;i++)put(&d,dk[i]);int de=ev(&d);
  for(int q=0;q<2;q++){int x=dk[7+2*q],y=dk[8+2*q];B p={0};for(int i=0;i<5;i++)put(&p,dk[i]);put(&p,x);put(&p,y);int pe=ev(&p),k=cls(pe),e=early(x,y,dk);double w;if(e)w=pay(pe,de,e,&p);else{int n[3][2];deal(dk,x,y,pe,n);w=evp(n,1,blind(pe,&p))>-2?pay(pe,de,1,&p):-2;e=w==-2&&!(pe>de)?-1:1;}
   F[q][0]=w;ix[q][ni[q]++]=0;if(pe>de&&k<6&&w>0){F[q][1+k]=1;ix[q][ni[q]++]=1+k;}if(k<7){F[q][7+k]=1;ix[q][ni[q]++]=7+k;}int b=box(x,y);if(b){F[q][13+b]=1;ix[q][ni[q]++]=13+b;}
   for(int i=0;i<ni[q];i++)M[q][ix[q][i]]+=F[q][ix[q][i]];for(int i=0;i<ni[q];i++)for(int j=0;j<ni[q];j++)Y[ix[q][i]][ix[q][j]]+=F[q][ix[q][i]]*F[q][ix[q][j]];}
  for(int i=0;i<ni[0];i++)for(int j=0;j<ni[1];j++){double z=F[0][ix[0][i]]*F[1][ix[1][j]];X[ix[0][i]][ix[1][j]]+=z;X[ix[1][j]][ix[0][i]]+=z;}}
 printf("R %ld\n",R);for(int i=0;i<K;i++)printf("M %d %.3f\n",i,M[0][i]+M[1][i]);for(int i=0;i<K;i++)for(int j=0;j<K;j++)printf("X %d %d %.3f %.3f\n",i,j,X[i][j],Y[i][j]);}
