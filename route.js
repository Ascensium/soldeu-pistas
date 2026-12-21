// Rutas: grafo de pistas (cuesta abajo) y remontes (hacia arriba), y Dijkstra por tiempo.
(function(root){
const K=Math.cos(42.54*Math.PI/180), M=111320;
const dist=(a,b)=>Math.hypot((a[0]-b[0])*M,(a[1]-b[1])*M*K);
const PSPD=[5,7,8,7], LSPD={Telecabina:5.5,Telesilla:3.6,'Telesquí':3,Cinta:.8,Telecuerda:1.5,'Teleférico':6,Telemix:4.5};
function build(D){
  const N=[],E=[],cell=new Map(),key=(a,b)=>Math.round(a/.00036)+','+Math.round(b/.0005);
  const add=(c,e,way)=>{const i=N.length;N.push({c,e,way});E.push([]);const k=key(c[0],c[1]);if(!cell.has(k))cell.set(k,[]);cell.get(k).push(i);return i};
  const around=(c,r)=>{const out=[],a=Math.round(c[0]/.00036),b=Math.round(c[1]/.0005),s=Math.ceil(r/40);
    for(let i=a-s;i<=a+s;i++)for(let j=b-s;j<=b+s;j++){const l=cell.get(i+','+j);if(l)for(const n of l)if(dist(N[n].c,c)<=r)out.push(n)}return out};
  const ways=[];
  D.segs.forEach((s,si)=>{const w={t:'p',d:s.d,g:s.g,a:s.a,nodes:[]};ways.push(w);const wi=ways.length-1;
    for(let i=0;i<s.p.length;i++){
      if(i){const a=s.p[i-1],b=s.p[i],L=dist(a,b),n=Math.max(1,Math.round(L/20));
        for(let k=1;k<n;k++){const f=k/n;w.nodes.push(add([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],s.e[i-1]+(s.e[i]-s.e[i-1])*f,wi))}}
      w.nodes.push(add(s.p[i],s.e[i],wi))}
    for(let i=1;i<w.nodes.length;i++){const u=w.nodes[i-1],v=w.nodes[i],L=dist(N[u].c,N[v].c),t=L/PSPD[s.d]*(s.a?1.6:1);
      if(N[v].e<=N[u].e+1.5)E[u].push({to:v,t,L,w:wi});
      if(N[u].e<=N[v].e+1.5)E[v].push({to:u,t,L,w:wi})}});
  const pisteCount=N.length;
  // enlaces entre pistas que se tocan
  for(let u=0;u<pisteCount;u++)for(const v of around(N[u].c,24))if(v>u&&N[v].way!==N[u].way){E[u].push({to:v,t:4,L:0,w:-1});E[v].push({to:u,t:4,L:0,w:-1})}
  D.lifts.forEach((f,li)=>{const w={t:'l',li,nodes:[]};ways.push(w);const wi=ways.length-1;
    const a=add(f.p[0],f.lo,wi),b=add(f.p[f.p.length-1],f.hi,wi);w.nodes=[a,b];
    const t=f.len/(LSPD[f.k]||3)*(/^TSD|^TC/.test(f.n)?.75:1)+180;
    E[a].push({to:b,t,L:f.len,w:wi});if(f.k==='Telecabina')E[b].push({to:a,t,L:f.len,w:wi,down:1});
    for(const [st,r] of [[a,70],[b,70]])for(const v of around(N[st].c,r))if(v<pisteCount){const dd=dist(N[st].c,N[v].c);E[v].push({to:st,t:20+dd/1.2,L:0,w:-1});E[st].push({to:v,t:10+dd/1.5,L:0,w:-1})}});
  // estaciones de remonte cercanas entre sí (cambio a pie)
  const st=[];ways.forEach(w=>{if(w.t==='l')st.push(...w.nodes)});
  for(const u of st)for(const v of st)if(u!==v&&N[u].way!==N[v].way){const dd=dist(N[u].c,N[v].c);if(dd<90)E[u].push({to:v,t:30+dd/1.2,L:0,w:-1})}
  return {N,E,ways,around,pisteCount,D};
}
function route(G,src,dst,maxD){
  const {N,E,ways}=G,n=N.length,T=new Float64Array(n).fill(Infinity),P=new Int32Array(n).fill(-1),PE=new Array(n),done=new Uint8Array(n),goal=new Uint8Array(n);
  dst.forEach(i=>goal[i]=1);
  const heap=[];const push=(t,i)=>{heap.push([t,i]);let k=heap.length-1;while(k>0){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){let m=k;const l=2*k+1,r=l+1;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m}}return top};
  src.forEach(i=>{T[i]=0;push(0,i)});let end=-1;
  while(heap.length){const [t,u]=pop();if(done[u])continue;done[u]=1;if(goal[u]){end=u;break}
    for(const e of E[u]){if(e.w>=0&&ways[e.w].t==='p'&&ways[e.w].d>maxD)continue;const nt=t+e.t;if(nt<T[e.to]){T[e.to]=nt;P[e.to]=u;PE[e.to]=e;push(nt,e.to)}}}
  if(end<0)return null;
  const pts=[],edges=[];for(let u=end;u>=0;u=P[u]){pts.push(N[u].c);if(P[u]>=0)edges.push([PE[u],N[P[u]],N[u]])}
  pts.reverse();edges.reverse();
  const steps=[];for(const [e,a,b] of edges){if(e.w<0)continue;const w=ways[e.w];let id,st;
    if(w.t==='l'){const f=G.D.lifts[w.li];id='l'+w.li;st={kind:'l',li:w.li,name:(f.r?f.r+' · ':'')+f.n,sub:f.k+(e.down?' (de bajada)':''),L:0,t:0,drop:0}}
    else{const g=w.g>=0?G.D.groups[w.g]:null;id='p'+(g?g.n+'|'+w.d:'x'+w.d);st={kind:'p',d:w.d,g:w.g,name:g?g.n:'Enlace',L:0,t:0,drop:0}}
    const last=steps[steps.length-1];if(last&&last.id===id){st=last}else{st.id=id;steps.push(st)}
    st.L+=e.L;st.t+=e.t;st.drop+=Math.max(0,a.e-b.e)}
  const out=steps.filter(s=>s.kind==='l'||s.L>=60||s.g>=0&&s.L>=25);
  return {pts,steps:out,time:T[end],maxD:Math.max(-1,...out.filter(s=>s.kind==='p').map(s=>s.d))};
}
root.Rutas={build,route,dist};
})(typeof window!=='undefined'?window:globalThis);
