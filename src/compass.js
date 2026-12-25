// 北为 -Z，东为 +X。爻自下而上，在地面自内向外读。
export const octants=[
 ['math','坎','数','010','阳','水','北',14],
 ['jie','艮','节','001','阳','土','东北',10.5],
 ['archery','震','射','100','阳','木','东',7.6],
 ['ward','巽','御','011','阴','木','东南',8.2],
 ['shu','离','书','101','阴','火','南',5.8],
 ['music','坤','乐','000','阴','土','西南',4.6],
 ['he','兑','和','110','阴','金','西',5.6],
 ['li','乾','礼','111','阳','金','西北',8.5]
].map(([id,gua,art,yao,polarity,element,dir,y],i)=>{
 const angle=i*Math.PI/4
 return {id,gua,art,yao,polarity,element,dir,angle,y,x:Math.round(42000*Math.sin(angle))/1000||0,z:-Math.round(42000*Math.cos(angle))/1000||0,aux:id==='jie'||id==='he'}
})
export const trigram=Object.fromEntries(octants.map(v=>[v.id,v]))
export const quarters={sword:'金',horse:'木',ski:'水',forge:'火',east:'木',west:'金',north:'水',south:'火',star:'土',bay:'水'}
export const minerals={金:'#ffe5a0',木:'#9bdcb9',水:'#9edff8',火:'#ffa18c',土:'#ebbd7b'}

