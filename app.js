const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
const projects = [
  {
    type: 'Постановочная съёмка', image: 'phone', position: '50% 34%',
    alt: 'Герой с розовым телефоном в парадном зале после вечеринки',
  },
  {
    type: 'Съёмка ролика', image: 'party', position: '50% 42%',
    alt: 'Компания друзей с телефонами и геймпадом в свете неона',
  },
  {
    type: 'Наружная реклама', image: 'october', position: '35% 50%',
    alt: 'Панорамный баннер с ужином на фасаде кинотеатра «Октябрь»',
  },
  {
    type: 'Предметная съёмка', image: 'smart', position: '50% 44%',
    alt: 'Человек открывает синюю упаковку Smart 4.0 на светлом фоне',
  },
  {
    type: 'Видеопродакшн и графика', image: 'neon', position: '50% 50%',
    alt: 'Яркие неоновые символы окружают героя в съёмочном павильоне',
  }
]

const menu=$('.toggle')
function hideMenu(){menu.setAttribute('aria-expanded','false')}
menu.onclick=()=>menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded')!=='true'))
document.addEventListener('click',e=>{if(!menu.contains(e.target))hideMenu()})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){
    hideMenu()
    menu.focus()
  }
})
$('.header').addEventListener('focusout',e=>{if(e.relatedTarget && !$('.header').contains(e.relatedTarget))hideMenu()})

const modal=$('#project')
const brief=$('#brief')
const portfolio=$('.projects')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const ease=getComputedStyle(document.documentElement).getPropertyValue('--settle').trim()
const gallery=$('.gallery')
let current=0
let pendingImage
for(const dialog of $$('dialog')){
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect()
    if(e.target===dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom))dialog.close()
  })
}
function picture(name,alt,loading='eager'){
  const img=new Image()
  img.loading=loading
  img.alt=alt
  img.src='media/'+name+'.webp'
  return img
}
async function show(index){
  const direction=Math.sign(index-current)
  current=(index+projects.length)%projects.length
  const p=projects[current]
  const next=pendingImage=picture(p.image,p.alt)
  const counter=$('#project-counter')
  if(!modal.open){
    gallery.getAnimations().forEach(animation=>animation.cancel())
    gallery.replaceChildren(next)
    counter.textContent=(current+1)+' / '+projects.length
    modal.showModal()
    modal.scrollTop=0
    return
  }
  // Keep the previous frame until the latest requested photo is ready.
  await next.decode().catch(()=>{})
  if(pendingImage!==next || !modal.open)return
  counter.textContent=(current+1)+' / '+projects.length
  const old=gallery.lastElementChild
  const height=gallery.offsetHeight
  gallery.getAnimations().forEach(animation=>animation.cancel())
  gallery.replaceChildren(next)
  if(reduced.matches || !height || !next.naturalWidth)return
  const timing={duration:380,easing:ease}
  const newHeight=gallery.offsetHeight
  if(height!==newHeight)gallery.animate({height:[height+'px',newHeight+'px']},timing)
  old.getAnimations().forEach(animation=>animation.cancel())
  old.classList.add('outgoing')
  old.alt=''
  gallery.prepend(old)
  old.animate({opacity:[1,0],translate:['0',(-direction*24)+'px']},timing).onfinish=()=>old.remove()
  next.animate({opacity:[0,1],translate:[(direction*32)+'px','0']},timing)
}
$('.prev').onclick=()=>show(current-1)
$('.next').onclick=()=>show(current+1)
modal.onkeydown=e=>{
  if(e.key==='ArrowRight')show(current+1)
  if(e.key==='ArrowLeft')show(current-1)
}
projects.forEach((p,index)=>{
  const button=document.createElement('button')
  button.className='work '+p.image
  button.setAttribute('aria-haspopup','dialog')
  button.innerHTML='<span class="shot"></span><span class="type">'+p.type+'</span><svg class="up"><use href="#arrow"/></svg>'
  button.setAttribute('aria-label','Открыть работу '+(index+1)+'. '+p.type)
  const cover=picture(p.image,'','lazy')
  cover.style.objectPosition=p.position
  button.firstChild.append(cover)
  button.onclick=()=>show(index)
  portfolio.append(button)
})
const views=$$('.views button')
const works=$$('.work')
let switching
let resizing
views.forEach((button,index)=>{
  button.onclick=async()=>{
    if(button.getAttribute('aria-pressed')==='true')return
    views.forEach(item=>item.setAttribute('aria-pressed',String(item===button)))
    switching?.cancel()
    const list=index===1
    if(portfolio.classList.contains('list')===list)return
    if(reduced.matches){
      portfolio.classList.toggle('list',list)
      return
    }
    switching=portfolio.animate({opacity:[1,0]}, {duration:125,easing:'ease-in'})
    try { await switching.finished } catch { return }
    const height=portfolio.offsetHeight
    resizing?.cancel()
    portfolio.classList.toggle('list',list)
    portfolio.setAttribute('aria-busy','true')
    resizing=portfolio.animate({height:[height+'px',portfolio.offsetHeight+'px']},{duration:390,easing:ease})
    resizing.onfinish=()=>portfolio.removeAttribute('aria-busy')
    works.forEach((work,i)=>{
      appear.unobserve(work)
      work.classList.remove('arrive')
      work.getAnimations().forEach(animation=>animation.cancel())
      work.animate({opacity:[0,1],translate:[list?'14px 0':'0 16px','0 0']},
        {duration:400,delay:i*35,easing:ease,fill:'backwards'})
    })
  }
})
const appear=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue
    const el=entry.target
    appear.unobserve(el)
    if(reduced.matches || el.matches(':focus-within'))continue
    el.classList.add('arrive')
    el.addEventListener('animationend',()=>el.classList.remove('arrive'),{once:true})
  }
})
$$('.title-row,.split h2,.aboutcopy>p,#clients h2,footer .wrap').forEach(el=>appear.observe(el))
$$('.projects,.accordions,.clients').forEach(group=>{
  Array.from(group.children).forEach((el,i)=>{
    el.style.setProperty('--wait',Math.min(i*55,165)+'ms')
    appear.observe(el)
  })
})
$$('[data-brief]').forEach(button=>{
  button.setAttribute('aria-haspopup','dialog')
  button.onclick=()=>{
    if(form.hidden){
      $('.success').hidden=true
      form.hidden=false
    }
    if(modal.open){
      modal.close()
      preset('Интересует проект, похожий на работу №'+(current+1)+' из портфолио. ')
    }else preset(task.defaultValue)
    brief.showModal()
    brief.scrollTop=0
  }
})
const form = $('form')
const task = form.querySelector('textarea')
let previous = task.defaultValue
function preset(value) {
  if(!task.value.trim() || task.value === previous) task.value = previous = value
}
