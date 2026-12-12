import {sequence,type Base,type Move} from './repertoire'
const {sin,cos,PI}=Math,tau=2*PI
const clamp=(x:number)=>Math.min(1,Math.max(0,x))
function ease(x:number){const s=clamp(x);return s*s*(3-2*s)}
function gesture(m:Base,u:number){
 const arc=(a:number,b:number,h:number)=>{const f=clamp((u-a)/(b-a));return 4*h*f*(1-f)}
 const p=u*tau,w=sin(p/2)**2,s=sin(p),wave=(n:number)=>sin(n*p)*sin(p/2)
 const hold=(a:number,b:number,c:number,d:number)=>ease((u-a)/(b-a))*ease((d-u)/(d-c))
 const pulse=(center:number,width:number)=>Math.exp(-(((u-center)/width)**2))
 let pitch=0,yaw=0,tilt=0,rise=0,roll=0,lean=0,travel=0,angle=0,closed=0,wink=0,smile=0,dish=0,jump=0
 switch(m){
  case 'Idle':rise=.021*sin(2*p);pitch=.042*sin(2*p);yaw=.14*s;tilt=.07*s;closed=.93*Math.max(0,cos(2*p-2.4))**84;break
  case 'Nod':pitch=.53*s*s;rise=-.086*s*s;yaw=.22*w;closed=.93*s**10;break
  case 'Scout':yaw=1.26*wave(1)-.4*w;pitch=.16*wave(2);tilt=-.24*s;travel=.43*w;break
  case 'Spin':angle=p-s;tilt=-.24*w;yaw=.44*w;roll=-.056*w;rise=.055*wave(3);break
  case 'Happy':rise=.09*wave(3);roll=.065*wave(3);yaw=.22*w;tilt=.31*wave(3);travel=.38*w;smile=hold(.08,.17,.8,.9);break
  case 'Sleep':closed=.92;pitch=.49+.04*s;yaw=-.16;tilt=.14;rise=-.075+.023*s;break
  case 'Blink':closed=.96*(pulse(.28,.07)+pulse(.61,.075));yaw=.25*w;pitch=.1*wave(2);break
  case 'Wink':wink=.96*hold(.2,.28,.56,.7);yaw=.34*w;tilt=-.33*w;roll=-.04*w;break
  case 'Smile':smile=hold(.13,.25,.76,.9);pitch=-.17*w;yaw=.26*w;rise=.08*w;tilt=.11*s;break
  case 'Shock':{const j=hold(.06,.18,.48,.96);travel=-.54*j;rise=.11*j;pitch=-.39*j;lean=-.06*j;tilt=.1*wave(4);closed=pulse(.08,.05);break}
  case 'Shy':yaw=-1.08*w;pitch=.42*w;roll=.07*w;tilt=.29*w;closed=.84*w;travel=-.21*w;break
  case 'Yawn':pitch=-.65*w+.27*wave(1);closed=.96*hold(.15,.34,.74,.91);rise=.105*w;tilt=.12*w;break
  case 'Shake':yaw=.73*wave(2);tilt=-.16*wave(2);closed=.6*w;break
  case 'Tilt':tilt=.44*hold(.09,.33,.64,.94);yaw=.24*w;roll=.05*w;pitch=.1*s;break
  case 'Sky':pitch=-.78*w;yaw=-.61*wave(1);dish=-.74*w;lean=-.04*w;break
  case 'Sniff':pitch=.57*w+.12*wave(4);rise=-.085*w;lean=.07*w;yaw=-.43*w+.28*wave(2);travel=.23*w;break
  case 'Track':yaw=.93*wave(1);pitch=-.46*w+.35*wave(2);tilt=.21*wave(1);break
  case 'Listen':dish=1.4*w;tilt=-.35*w;yaw=.76*w;roll=-.062*w;closed=pulse(.67,.05);break
  case 'Bow':pitch=.58*w;lean=.116*w;rise=-.11*w;closed=.9*w;yaw=.14*w;break
  case 'Stretch':lean=.105*wave(1);pitch=.49*wave(1)-.23*w;rise=.11*w;closed=.85*w;dish=-w;break
  case 'Duck':{const d=hold(.05,.25,.49,.94);rise=-.125*d;roll=.085*d;tilt=.31*d;yaw=-.83*d;pitch=.36*d;closed=.9*d;break}
  case 'Sway':roll=.09*wave(1);tilt=.33*wave(1);yaw=-.41*wave(1);angle=.22*wave(1);break
  case 'Bounce':rise=.12*wave(3);pitch=-.26*wave(3);lean=.04*wave(3);dish=.48*wave(3);break
  case 'Tremble':yaw=.13*wave(9);roll=.034*wave(8);tilt=.12*wave(7);closed=.77*w;rise=-.07*w;break
  case 'Approach':travel=.79*hold(.02,.4,.56,.98);yaw=.25*w;pitch=-.24*w;lean=.06*wave(1);break
  case 'Retreat':travel=-.83*hold(.02,.28,.57,.98);angle=-.21*w;pitch=.2*w;yaw=.35*w;break
  case 'Brake':travel=.78*hold(.02,.43,.48,.97);lean=.115*pulse(.46,.085)-.065*pulse(.6,.075);pitch=lean*3;closed=.91*pulse(.48,.065);break
  case 'Pivot':angle=-1.66*hold(.03,.41,.53,.99);yaw=.93*w;roll=.08*wave(1);tilt=-.23*w;break
  case 'Slalom':angle=.69*wave(1);travel=.65*w;yaw=-.61*wave(1);roll=-.069*wave(1);break
  case 'Rock':travel=.54*wave(2);pitch=.16*wave(2);lean=.066*wave(2);break
  case 'Radar':dish=2.48*wave(1);yaw=-.84*wave(1);pitch=-.26*w;break
  case 'Signal':dish=1.45*w+.52*wave(3);pitch=-.33*w;closed=.95*(pulse(.22,.04)+pulse(.38,.04)+hold(.54,.61,.72,.78));break
  case 'Charge':{const d=hold(.01,.64,.68,.89);rise=-.12*d+.08*pulse(.88,.056);pitch=.41*d-.29*pulse(.88,.07);travel=-.41*d;closed=.72*d;dish=1.2*d;break}
  case 'Hop':
   jump=arc(.19,.77,2.06);rise=-.13*(pulse(.14,.055)+pulse(.797,.04))+.1*w
   lean=.085*wave(1);pitch=-.35*wave(1);closed=.85*pulse(.79,.045);break
  case 'Hover':{
   const lift=hold(.105,.345,.705,.89)
   jump=lift*(1.78+.13*sin(3*p));roll=.076*wave(2);rise=.08*lift-.11*(pulse(.09,.05)+pulse(.9,.04))
   pitch=.27*lift;dish=1.38*wave(1);yaw=-.61*wave(1);break
  }
  case 'Spring':
   jump=arc(.11,.45,1.76)+arc(.49,.74,.95)+arc(.78,.95,.44)
   rise=.07*jump-.13*(pulse(.08,.03)+pulse(.47,.025)+pulse(.76,.023)+pulse(.962,.02))
   tilt=.19*wave(2);pitch=-.19*jump+.25*wave(3);break
  case 'AirSpin':{
   jump=arc(.15,.85,2.18);angle=tau*ease((u-.17)/.65)
   rise=.05*jump-.128*(pulse(.12,.035)+pulse(.875,.035));roll=.083*w;tilt=-.23*w;pitch=.17*w;break
  }
  case 'Leap':
   jump=arc(.22,.72,1.56);travel=-.58*hold(0,.165,.22,.72)+.81*hold(.22,.72,.76,1)
   lean=-.11*wave(1);pitch=-.32*wave(1);rise=.06*jump-.12*(pulse(.19,.04)+pulse(.746,.04));break
  case 'Groove':{const step=(n:number)=>hold(n,n+.05,n+.16,n+.22);yaw=.7*(step(.02)-step(.26));tilt=.36*(step(.51)-step(.76));angle=.3*step(.26)-.3*step(.51);rise=.095*wave(4);break}
  case 'Salute':pitch=-.29*hold(.04,.19,.36,.55)+.38*pulse(.68,.105);yaw=.32*w;rise=.097*w;dish=-1.42*w;wink=.91*pulse(.68,.065);break
 }
 return {pitch,yaw,tilt,rise,roll,lean,travel,angle,closed,wink,smile,dish,jump}
}
export function choreography(name:Move){
 const steps=sequence(name),duration=steps[steps.length-1].end
 function sample(t:number){
  const index=steps.findIndex(x=>t<=x.end+1e-7)
  const i=index<0?steps.length-1:index,b=steps[i],u=clamp((t-b.start)/b.duration)
  const pose=gesture(b.action,u)
  const keys=Object.keys(pose) as (keyof typeof pose)[]
  if(b.accent){
   const overlay=gesture(b.accent,u)
   for(const k of keys)pose[k]+=overlay[k]*(k==='smile'||k==='wink'||k==='closed'?1:.68)
  }
  if(steps.length>1&&b.action==='Sleep'){
   const fade=ease(u/.17)*ease((1-u)/.17)
   for(const k of keys)pose[k]*=fade
  }
  // Keep the wheel rotation continuous after a full turn within a routine.
  for(let j=0;j<i;j++)if(['Spin','AirSpin'].includes(steps[j].action))pose.angle+=tau
  return pose
 }
 return {duration,sample}
}
