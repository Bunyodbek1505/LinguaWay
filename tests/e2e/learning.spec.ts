import { test, expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import type { DailyMission, LearnerProfile, PracticeState } from '@linguaway/shared'

async function approach(page:Page,action:string,hold:(direction:string,ms:number)=>Promise<void>,activate:()=>Promise<void>){
  await expect(page.locator('canvas')).toBeVisible()
  const target=page.getByRole('button',{name:action})
  for(let step=0;step<40;step++){
    if(await target.isVisible()){await activate();return}
    const direction=await page.getByTestId('world-guide').getAttribute('data-direction')
    if(direction)await hold(direction,240)
    else await page.waitForTimeout(100)
  }
  throw new Error('Could not reach '+action)
}
async function walk(page:Page){
  const keys:Record<string,string>={up:'w',down:'s',left:'a',right:'d'}
  const hold=async(direction:string,ms:number)=>{
    await page.keyboard.down(keys[direction]);await page.waitForTimeout(ms);await page.keyboard.up(keys[direction])
  }
  await approach(page,'Enter restaurant',hold,()=>page.getByRole('button',{name:'Enter restaurant'}).click())
  await expect(page.locator('.game-toolbar')).toContainText('The Green Bistro')
  await approach(page,'Talk to Maya',hold,()=>page.getByRole('button',{name:'Talk to Maya'}).click())
}
async function guestScript(page:Page){
  await page.route('https://telegram.org/js/telegram-web-app.js',route=>route.fulfill({
    contentType:'application/javascript',body:"window.Telegram={WebApp:{initData:''}}",
  }))
}
test('guest demo: real canvas, three restaurant goals, no live API calls',async({page})=>{
  await guestScript(page)
  let requests=0
  await page.route('**/api/**',route=>{requests++;return route.abort()})
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto('/')
  await expect(page.getByText('Local demo · No live AI',{exact:true})).toBeVisible()
  await expect(page.locator('canvas')).toBeVisible()
  await walk(page)
  const input=page.getByRole('textbox',{name:'Your English reply'})
  const send = async (text: string) => {
    await input.fill(text);await page.getByRole('button',{name:'Send',exact:true}).click()
  }
  await send("I don't want soup")
  await expect(page.locator('.goal-hint')).toContainText('Order a meal')
  await expect(page.getByText('Try again.',{exact:false})).toBeVisible()
  await send('I would like pasta, please.')
  await send('Can I have water, please?')
  await send("I don't need the bill yet")
  await expect(page.locator('.goal-hint')).toContainText('Ask for the bill')
  await expect(page.getByText('Mission complete!',{exact:false})).toHaveCount(0)
  await send('Could I have the bill, please?')
  await expect(page.getByText('Mission complete!',{exact:false}).first()).toBeVisible()
  await expect(page.locator('.messages')).toContainText('Your total is $11')
  await expect(page.locator('.xp-pill')).toContainText('30')
  expect(requests).toBe(0);expect(errors).toEqual([])
})

test('mobile guest: touch movement enters restaurant and text order works',async({browser,baseURL})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1})
  try{
    const page=await context.newPage()
    await guestScript(page);await page.goto(baseURL!)
    await expect(page.getByText('Local demo · No live AI',{exact:true})).toBeVisible()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
    const cdp=await context.newCDPSession(page)
    async function hold(direction:string,ms:number){
      const box=await page.getByRole('button',{name:'Move '+direction,exact:true}).boundingBox()
      if(!box)throw new Error('Missing movement button')
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2,id:1}]})
      await page.waitForTimeout(ms)
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }
    await approach(page,'Enter restaurant',hold,()=>page.getByRole('button',{name:'Enter restaurant'}).tap())
    await expect(page.locator('.game-toolbar')).toContainText('The Green Bistro')
    await approach(page,'Talk to Maya',hold,()=>page.getByRole('button',{name:'Talk to Maya'}).tap())
    await page.getByRole('textbox',{name:'Your English reply'}).fill('Salad please')
    await page.getByRole('button',{name:'Send',exact:true}).tap()
    await expect(page.locator('.messages')).toContainText('One salad')
  }finally{await context.close()}
})

// No real Telegram, OpenAI or Supabase credentials are used in this test.
const mission:DailyMission={day:new Date().toISOString().slice(0,10),key:'bistro-lunch',title:'Lunch at the bistro',
  description:'Order meal, drink and bill',food:null,drink:null,rewardXp:30,goals:[
    {step:'order',label:'Order a meal',hint:'Ovqat buyurtma qiling',sample:'I would like pasta, please.',sampleUz:'Iltimos, pasta xohlayman.'},
    {step:'drink',label:'Choose a drink',hint:'Ichimlik tanlang',sample:'Can I have tea, please?',sampleUz:'Choy bersangiz, iltimos.'},
    {step:'bill',label:'Ask for the bill',hint:'Hisobni so‘rang',sample:'Could I have the bill, please?',sampleUz:'Hisobni bersangiz, iltimos.'},
  ]}
function silentWav(){const n=8000,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(n,24);b.writeUInt32LE(n*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);return b}
test('live UI fixture: mic denial, retry, review, playback, HELP, idempotent progress after reload',async({page,context})=>{
  await context.grantPermissions(['microphone'])
  const learner:LearnerProfile={id:randomUUID(),level:'A2',liveAiEnabled:true,voiceEnabled:true,progress:{xp:0,completedDays:0},mission}
  const session:PracticeState={id:randomUUID(),mission,level:'A2',step:'order',ordered:null,drink:null,accepted:0,attempts:0,version:0,
    messages:[{id:randomUUID(),role:'waiter',text:'Welcome! What would you like to eat?'}]}
  const token='lw_'+'t'.repeat(43)
  let logins=0,stt=0,speech=0
  await page.addInitScript(()=>{
    if(!navigator.mediaDevices?.getUserMedia)return
    const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    let denied=false
    navigator.mediaDevices.getUserMedia=(constraints)=>{
      if(!denied){denied=true;return Promise.reject(new DOMException('Microphone permission denied','NotAllowedError'))}
      return original(constraints)
    }
  })
  await page.route('https://telegram.org/js/telegram-web-app.js',r=>r.fulfill({
    contentType:'application/javascript',body:"window.Telegram={WebApp:{initData:'synthetic-launch',ready(){},expand(){}}};",
  }))
  await page.route('**/api/**',async r=>{
    const path=new URL(r.request().url()).pathname
    const json=(body:unknown)=>r.fulfill({contentType:'application/json',body:JSON.stringify(body)})
    if(path==='/api/auth/telegram'){logins++;return json({token,expiresAt:new Date(Date.now()+3_600_000).toISOString(),learner})}
    expect(r.request().headers().authorization).toBe('Bearer '+token)
    if(path==='/api/me')return json(learner)
    if(path==='/api/practice/start')return json(session)
    if(path==='/api/transcribe'){stt++;return json({text:'I would like pasta, please.'})}
    if(path==='/api/speech'){speech++;return r.fulfill({contentType:'audio/wav',body:silentWav()})}
    if(path==='/api/practice/message'){
      const req=r.request().postDataJSON() as {version:number;requestId:string;input:string}
      expect(req.version).toBe(session.version);expect(req.requestId).toBeTruthy()
      const reply=['One pasta. Choose a drink.','One tea. Ask for the bill.','Your total is $12. Thank you!'][session.accepted]
      session.messages.push({id:randomUUID(),role:'learner',text:req.input,feedback:{correction:'Great sentence!',explanation:'Yaxshi.',vocabulary:['please']}},{id:randomUUID(),role:'waiter',text:reply})
      session.accepted++;session.attempts++;session.version++;session.step=(['order','drink','bill','complete'] as const)[session.accepted]
      return json(session)
    }
    if(path==='/api/practice/finish'){learner.progress={xp:30,completedDays:1};return json({session,progress:learner.progress})}
    return r.fulfill({status:404,body:'Unexpected fixture API route'})
  })
  await page.goto('/')
  await expect(page.getByText('Live AI practice',{exact:true})).toBeVisible()
  expect(logins).toBe(1)
  await walk(page)
  const record=page.getByRole('button',{name:/Record \(20 sec max\)/})
  await record.click()
  await expect(page.getByRole('alert')).toContainText('Microphone permission denied')
  const input=page.getByRole('textbox',{name:'Your English reply'})
  await expect(input).toBeEditable()
  await record.click();await expect(page.getByRole('button',{name:'■ Stop recording'})).toBeVisible()
  await page.waitForTimeout(700);await page.getByRole('button',{name:'■ Stop recording'}).click()
  await expect(input).toHaveValue('I would like pasta, please.')
  expect(stt).toBe(1)
  await page.getByRole('button',{name:'Send',exact:true}).click()
  await expect(page.getByText('One pasta. Choose a drink.')).toBeVisible()
  await page.getByRole('button',{name:/Listen/}).last().click()
  await expect(page.locator('audio')).toBeVisible()
  await page.locator('audio').evaluate((element:HTMLAudioElement)=>element.play())
  await expect.poll(()=>page.locator('audio').evaluate((element:HTMLAudioElement)=>element.currentTime)).toBeGreaterThan(0)
  expect(speech).toBe(1)
  await page.getByRole('button',{name:/HELP: Can I have tea/}).click()
  await page.getByRole('button',{name:'Send',exact:true}).click()
  await expect(page.getByText('One tea. Ask for the bill.')).toBeVisible()
  await expect(page.getByRole('button',{name:/HELP: Could I have the bill/})).toContainText('Hisobni bersangiz, iltimos.')
  await page.getByRole('button',{name:/HELP: Could I have the bill/}).click()
  await page.getByRole('button',{name:'Send',exact:true}).click()
  await expect(page.getByText('Daily mission complete!',{exact:false})).toBeVisible()
  await expect(page.locator('.xp-pill')).toContainText('30')
  await page.reload();await expect(page.getByText('Live AI practice',{exact:true})).toBeVisible()
  expect(logins).toBe(1);await expect(page.locator('.xp-pill')).toContainText('30')
  await walk(page);await expect(page.getByText('Daily mission complete!',{exact:false})).toBeVisible()
  expect(session.accepted).toBe(3);expect(learner.progress.xp).toBe(30)
})
