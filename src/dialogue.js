import {castList} from './cast.js'
import {castPhoto} from './cast-images.js'
import {icon} from './mark.js'

// Dialogue uses the same portrait for a speaker across visits, seals and
// letters. Unknown correspondents retain their own illustration.
export function dialogue({kind,label,who,job,header,body,mark='',inspect=false,art=''}) {
 const speaker=castList.find(a=>a.name===who)
 const photo=speaker&&castPhoto(speaker.id)
 const turn=inspect&&speaker?`<button type="button" data-m-inspect class="mInspect" aria-label="环看${who}的三维形象">${icon('undo')}360° 环看</button>`:''
 return `<section class="talkScene ${kind}" role="dialog" aria-modal="true" aria-label="${label}">
  <header>${header}</header>
  <figure class="talkPhoto">
   <img src="${photo||art}" alt="${who}" draggable="false" fetchpriority="high">
   <figcaption class="mProfile"><small>${job}</small><h2>${who}</h2>${mark}${turn}</figcaption>
  </figure>
  <div class="sheet-scroll talkCopy">${body}</div>
 </section>`
}
