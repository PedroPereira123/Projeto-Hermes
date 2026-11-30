const svg=(w,h,body)=>'<svg aria-hidden="true" viewBox="0 0 '+w+' '+h+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>'
export function terrain(){
 let a=''; for(let k=0;k<76;k++){let d='';for(let x=-10;x<=790;x+=5){let y=k*3.2-65+27*Math.sin(x/82+k*.045)+15*Math.cos(x/35-k*.07)+40*Math.sin(x/154-k*.047);d+=(x===-10?'M':'L')+x+' '+y.toFixed(1)}a+='<path d="'+d+'" fill="none" stroke="'+(k%7===0?'#579c88':'#315c53')+'" stroke-width="'+(k%7===0?1.15:.7)+'"/>'}
 return svg(780,190,a)
}
export function art(i){
 let s='',colors=['#7de1bb','#bc9aee','#8ebaf9','#eeb67e'],col=colors[i],line=(points,fill='none',opacity=.85)=>s+='<path d="'+points.map(([x,y],k)=>(k?'L':'M')+x.toFixed(2)+','+y.toFixed(2)).join(' ')+'" stroke="'+col+'" stroke-width=".85" opacity="'+opacity+'" fill="'+fill+'"/>'
 let proj=(x,y,z)=>[157+(x-y)*.88,86+(x+y)*.39-z]
 if(i===0){for(let [x,y,z,w,h] of [[-34,-34,0,70,13],[-30,-30,20,61,15],[-24,-24,44,48,15],[-17,-17,69,34,16]]){let p=(a,b,c)=>proj(x+a,y+b,z+c);[[[0,0,h],[w,0,h],[w,w,h],[0,w,h],[0,0,h]],[[0,w,h],[w,w,h],[w,w,0],[0,w,0],[0,w,h]],[[w,w,h],[w,0,h],[w,0,0],[w,w,0],[w,w,h]]].forEach(face=>line(face.map(q=>p(...q)),'#18352f'));for(let t=0;t<=w;t+=7){line([p(t,0,h),p(t,w,h),p(t,w,0)],'none',.45);line([p(0,t,h),p(w,t,h),p(w,t,0)],'none',.45)}}}
 if(i===1){let tor=(u,v)=>{let x=(46+18*Math.cos(v))*Math.cos(u),y=(46+18*Math.cos(v))*Math.sin(u),z=18*Math.sin(v);return[155+x*.91-y*.32,57+x*.36+y*.52-z*.9]};for(let k=0;k<56;k++)line(Array.from({length:49},(_,j)=>tor(k*Math.PI/28,j*Math.PI/24)),'none',.65);for(let k=0;k<22;k++)line(Array.from({length:100},(_,j)=>tor(j*Math.PI*2/99,k*Math.PI/11)),'none',.53)}
 if(i===2){for(let k=0;k<7;k++){let p=(x,y)=>proj(x,y,k*8+6);line([p(-36,-36),p(36,-36),p(36,36),p(-36,36),p(-36,-36)],'#1b2b43');for(let j=-28;j<34;j+=8){line([p(j,-36),p(j,36)],'none',.45);line([p(-36,j),p(36,j)],'none',.45)}}}
 if(i===3){let p=(x,y)=>proj(x,y,8+49*Math.exp(-((x+5)**2/390+(y+4)**2/640))+18*Math.exp(-((x-24)**2/100+(y-13)**2/190)));for(let j=-42;j<=42;j+=3){line(Array.from({length:58},(_,k)=>p(j,-42+k*1.48)));line(Array.from({length:58},(_,k)=>p(-42+k*1.48,j)))}}
 return svg(310,112,s)
}
