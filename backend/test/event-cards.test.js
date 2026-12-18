import test from 'node:test'
import assert from 'node:assert/strict'
import { publishedEventCards } from '../../frontend/src/content/eventCards.js'

test('header checkbox adds a synchronized card without duplicating an existing event',()=>{
  const event={title:'Synthetic camp',intro:'Camp details',image:'/camp.png',imageAlt:'Camp',date:'23–31 December 2026',time:'9:00 AM',venue:'Synthetic venue',sections:[{title:'Other event'},{title:'Synthetic camp',description:'Old details'}]}
  assert.equal(publishedEventCards(event),event.sections)
  const enabled={...event,includeHeaderAsCard:true}
  const cards=publishedEventCards(enabled)
  assert.equal(cards.length,2)
  assert.equal(cards[0].description,'Camp details')
  assert.equal(cards[0].image,'/camp.png')
  for(const field of ['date','time','venue'])assert.equal(cards[0][field],event[field])
  assert.equal(publishedEventCards({...enabled,intro:'Updated details'})[0].description,'Updated details')
  assert.equal(publishedEventCards({...enabled,includeHeaderAsCard:false}),event.sections)
  assert.equal(event.sections[1].description,'Old details')
})
