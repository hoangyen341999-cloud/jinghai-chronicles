import {endpoint} from "./bridge.mjs"
import cn from "./cn.html?raw"
import en from "./en.html?raw"

export default {
  async fetch(request: Request, env: Cloudflare.Env){
    const u=new URL(request.url)
    if(u.pathname==='/room')return endpoint(request,env.DB)
    if(!/^\/(?:cn\/?|en\/?)?$/.test(u.pathname))return new Response('Not found',{status:404})
    const english=u.pathname.startsWith('/en')||u.pathname==='/'&&!/^zh/i.test(request.headers.get('accept-language')||'zh')
    const page=(english?en:cn).replaceAll('__BASE__','/').replaceAll('__ORIGIN__',u.origin+'/')
    return new Response(request.method==='HEAD'?null:page,{headers:{
      'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','Vary':'Accept-Language',
      'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'
    }})
  }
}
