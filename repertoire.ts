// Base clips: name, duration in seconds.
export const basics={
 Idle:['待机',6], Nod:['点头',1.85], Scout:['张望',3.6], Spin:['转圈',3.3], Happy:['撒娇',2.4], Sleep:['睡觉',4],
 Blink:['双眨眼',1.3], Wink:['抛媚眼',1.65], Smile:['眯眼笑',2], Shock:['吓一跳',1.6], Shy:['害羞',2.5], Yawn:['打哈欠',3],
 Shake:['摇头',1.9], Tilt:['歪脑袋',2.2], Sky:['望星空',2.6], Sniff:['嗅探',2.35], Track:['追光',2.8], Listen:['侧耳听',2.4],
 Bow:['鞠躬',2.5], Stretch:['伸懒腰',3], Duck:['躲闪',1.6], Sway:['摇摆',2.6], Bounce:['打拍子',2.1], Tremble:['打寒战',1.8],
 Approach:['凑近',2.35], Retreat:['退缩',2.1], Brake:['急刹车',1.95], Pivot:['甩尾',2.4], Slalom:['蛇形探路',3], Rock:['前后晃',2.5],
 Radar:['雷达扫描',3], Signal:['发送信号',2.2], Charge:['蓄力',2.4], Hop:['月球跳',2.25], Groove:['机械舞',2.6], Salute:['致意',2],
 Hover:['喷气悬停',4], Spring:['三连弹跳',3.2], AirSpin:['腾空旋转',3], Leap:['向前飞跃',2.8]
} as const
export type Base=keyof typeof basics
// Each beat uses a primary action, a playback rate and an optional overlapping gesture.
type Beat=readonly [Base,number,Base?]
const beat=(action:Base,rate=1,accent?:Base):Beat=>[action,rate,accent]
export const shows={
 AirShow:['空中巡游',beat('Hover',1,'Track'),beat('AirSpin'),beat('Spring',1.08,'Smile')],
 JumpShow:['弹跳挑战',beat('Spring'),beat('Leap'),beat('Hop',.95,'Wink'),beat('Bow',1.3)],
 Flight:['失重时刻',beat('Hop'),beat('Hover',.94,'Radar'),beat('AirSpin',1.06,'Smile')],
 Hello:['初次见面',beat('Blink'),beat('Approach',1.2,'Tilt'),beat('Bow',1.3),beat('Wink')],
 Moonwalk:['月面漫步',beat('Slalom',1.1,'Scout'),beat('Hop',.94),beat('Rock',1.3,'Smile')],
 Stargaze:['流星划过',beat('Sky'),beat('Track',1.15,'Radar'),beat('Shock',1.2),beat('Wink')],
 Wake:['起床困难户',beat('Sleep',1.6),beat('Yawn',1.2),beat('Stretch',1.15,'Blink'),beat('Shake',1.35)],
 Party:['轨道迪斯科',beat('Bounce',1.3,'Signal'),beat('Groove',1.15),beat('Spin',1.12,'Smile'),beat('Salute',1.4)],
 Detective:['谁的脚印',beat('Sniff',1.25),beat('Approach',1.2,'Sniff'),beat('Listen'),beat('Scout',1.5)],
 Mischief:['捉迷藏',beat('Shy',1.3),beat('Duck',1.1),beat('Pivot',1.15,'Wink'),beat('Happy',1.2)],
 Rescue:['紧急呼叫',beat('Signal',1.4),beat('Listen',1.4,'Radar'),beat('Brake',1.1),beat('Nod',1.15)],
 Launch:['准备登月',beat('Radar',1.3),beat('Charge',1.1,'Tremble'),beat('Hop',.8,'Smile'),beat('Bow',1.4)],
 Love:['贴贴时间',beat('Tilt',1.2),beat('Approach',.95,'Smile'),beat('Happy'),beat('Shy',1.3)],
 Meteor:['躲避陨石',beat('Track',1.2),beat('Shock'),beat('Duck',1.3),beat('Retreat',1.1,'Tremble'),beat('Blink')],
 Drift:['弯道车手',beat('Charge',1.4),beat('Slalom',1.25),beat('Pivot',1.25,'Shake'),beat('Brake')],
 Radio:['深空来电',beat('Radar',.94,'Listen'),beat('Tilt',1.3),beat('Signal',1.1,'Nod'),beat('Salute')],
 Waltz:['月光圆舞曲',beat('Bow',1.35),beat('Sway',1.1,'Smile'),beat('Spin',.95),beat('Sway',1.25,'Wink')],
 Frost:['冷风吹来',beat('Idle',2.3),beat('Tremble',1.05,'Blink'),beat('Shake',1.35),beat('Stretch',1.25)],
 Secret:['悄悄话',beat('Listen',1.15),beat('Approach',1.12,'Signal'),beat('Shake',1.3),beat('Wink')],
 Encore:['再来一次',beat('Nod',1.2),beat('Hop',1.12),beat('Hop',.92,'Wink'),beat('Happy',1.18)],
 Check:['开机自检',beat('Blink'),beat('Radar',1.24,'Rock'),beat('Groove',1.35),beat('Nod')],
 Courage:['鼓起勇气',beat('Retreat',1.12,'Shy'),beat('Tremble',1.2),beat('Charge',1.3),beat('Approach',1.1,'Salute')],
 Beatbox:['节拍实验室',beat('Rock',1.35,'Blink'),beat('Bounce',1.18),beat('Groove',1.12,'Signal'),beat('Hop')],
 Butterfly:['追逐蝴蝶',beat('Track',1.15),beat('Slalom',1.2,'Tilt'),beat('Hop',1.12),beat('Sniff',1.3,'Blink')],
 Goodnight:['晚安地球',beat('Sky',1.1,'Signal'),beat('Yawn',1.2),beat('Bow',1.4),beat('Sleep',1.45)],
 Parade:['巡游队长',beat('Salute'),beat('Rock',1.18,'Nod'),beat('Pivot',1.15),beat('Spin',1.16,'Signal')],
 Finale:['谢幕礼',beat('Happy',1.25),beat('Spin',1.2,'Bounce'),beat('Bow',.94,'Smile'),beat('Wink')]
} as const satisfies Record<string,readonly [string,...Beat[]]>
export type Show=keyof typeof shows
export type Move=Base|Show
export const baseKeys=Object.keys(basics) as Base[],showKeys=Object.keys(shows) as Show[]
export const moves:Move[]=[...baseKeys,...showKeys]
export const label=(m:Move)=>m in basics?basics[m as Base][0]:shows[m as Show][0]
export function sequence(m:Move){
 const beats:readonly Beat[]=m in basics?[beat(m as Base)]:shows[m as Show].slice(1) as Beat[]
 let time=0
 return beats.map(([action,rate,accent])=>{
  const start=time,duration=basics[action][1]/rate
  time+=duration
  return {action,accent,start,duration,end:time}
 })
}
export function shuffle(previous?:Move){
 const bag=[...showKeys]
 for(let i=bag.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[bag[j],bag[i]]=[bag[i],bag[j]]
 }
 if(bag[0]===previous)[bag[0],bag[1]]=[bag[1],bag[0]]
 return bag
}
