import assert from 'node:assert/strict'
import test from 'node:test'
import { newSession, submitTurn } from '../linguaway_front/src/features/conversation/demoMachine.ts'
import { movePlayer, distance } from '../linguaway_front/src/game/geometry.ts'

test('meal, drink, and bill form three sequential goals; price matches menu', () => {
  const start = newSession('A1')
  const meal = submitTurn(start, 'I would like pasta, please.')
  assert.equal(meal.step, 'drink')
  assert.equal(start.step, 'order')
  const drink = submitTurn(meal, 'Can I have tea?')
  assert.equal(drink.step, 'bill')
  const complete = submitTurn(drink, 'Could I have the bill, please?')
  assert.equal(complete.step, 'complete')
  assert.equal(complete.accepted, 3)
  assert.match(complete.messages.at(-1).text, /\$12/)
  assert.equal(submitTurn(complete, 'The bill please'), complete)
})
test('incorrect answers stay on the current goal and provide an example', () => {
  const start = newSession('A2')
  assert.equal(submitTurn(start, '  '), start)
  const turn = submitTurn(start, 'I want to go home')
  assert.equal(turn.step, 'order')
  assert.equal(turn.accepted, 0)
  assert.equal(turn.attempts, 1)
  assert.match(turn.feedback, /Try again/)
  assert.equal(submitTurn(start, 'teapot').step, 'order')
})
test('collision prevents entry, slides along walls, and clamps bounds', () => {
  const block = [{ x: 100, y: 100, w: 60, h: 80 }]
  const bounds = { x: 300, y: 300 }
  assert.deepEqual(movePlayer({ x: 82, y: 130 }, { x: 20, y: 10 }, bounds, block), { x: 82, y: 140 })
  assert.deepEqual(movePlayer({ x: 20, y: 20 }, { x: -30, y: -30 }, bounds, block), { x: 14, y: 14 })
  assert.equal(distance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5)
})

test('guest demo refuses negated and ambiguous requests without awarding progress', () => {
  const start = newSession('A2')
  for (const phrase of ["I don't want soup", "I don’t want soup", "No soup, please", "Between pasta and soup, I'd like pasta"]) {
    const rejected = submitTurn(start, phrase)
    assert.equal(rejected.step, 'order')
    assert.equal(rejected.ordered, null)
    assert.equal(rejected.accepted, 0)
    assert.match(rejected.feedback, /Try again/)
  }
  const meal = submitTurn(start, 'Pasta, please.')
  const rejectedDrink = submitTurn(meal, 'I do not need water.')
  assert.equal(rejectedDrink.step, 'drink')
  assert.equal(rejectedDrink.drink, null)
  assert.equal(rejectedDrink.accepted, 1)
  const drink = submitTurn(meal, 'Can I have water?')
  const rejectedBill = submitTurn(drink, "I don't need the bill yet.")
  assert.equal(rejectedBill.step, 'bill')
  assert.equal(rejectedBill.accepted, 2)
  const complete = submitTurn(rejectedBill, 'Could I have the bill, please?')
  assert.equal(complete.step, 'complete')
  assert.equal(complete.accepted, 3)
  assert.match(complete.messages.at(-1).text, /\$11/)
})
