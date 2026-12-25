import {chain,chord} from './muse-sound.js'
export function wavefile(channels,rate){
 const count=channels.length,n=channels[0].length
 const raw=new ArrayBuffer(44+n*count*2),d=new DataView(raw)
 function put(i,text){for(let j=0;j<text.length;j++)d.setUint8(i+j,text.charCodeAt(j))}
 put(0,'RIFF');d.setUint32(4,raw.byteLength-8,true)
 put(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,count,true)
 d.setUint32(24,rate,true);d.setUint32(28,rate*count*2,true);d.setUint16(32,count*2,true);d.setUint16(34,16,true)
 put(36,'data');d.setUint32(40,n*count*2,true)
 let top=0
 for(let track of channels)for(let v of track)top=Math.max(top,Math.abs(v))
 const gain=.941/Math.max(top,.075)
 for(let i=0;i<n;i++)for(let j=0;j<count;j++)
  d.setInt16(44+(i*count+j)*2,Math.round(32767*channels[j][i]*gain),true)
 return raw
}
export async function record(song){
 const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext
 if(!Offline)throw new Error('浏览器不支持离线录制')
 const rate=44100,unit=30/song.beat,frames=Math.ceil((unit*song.notes.length+4.54)*rate)
 const audio=new Offline(2,frames,rate)
 const room=chain(audio)
 for(let i=0;i<song.notes.length;i++)chord(room,song,i,.06+i*unit)
 const result=await audio.startRendering()
 return new Blob([wavefile([result.getChannelData(0),result.getChannelData(1)],rate)],{type:'audio/wav'})
}
