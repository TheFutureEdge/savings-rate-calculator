import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate, toCsv } from './index.js'
import { renderCalculator } from './widget.js'

const month={gross:6000,takeHome:4000,spending:3300,payroll:300,employer:200,target:20}
const plan = changes => calculate({...month,...changes})
test('cash, personal and employer-inclusive denominators',()=>{
  const p=plan({})
  assert.deepEqual([p.cashCents,p.personalCents,p.totalCents,p.compensationCents],[70000,100000,120000,620000])
  assert.equal(p.cashRate,700/40)
  assert.equal(p.personalRate,1000/60)
  assert.equal(p.combinedRate,1200/62)
  assert.equal(p.annualCents,1200000)
  assert.match(renderCalculator(),/16\.67%/)
  assert.ok(toCsv(p).includes('With employer,1200.00,6200.00,19.354839'))
})
test('the personal target excludes employer deposits',()=>{
  for(const employer of [0,100,1000000]) {
    const p=plan({employer})
    assert.equal(p.spendingLimitCents,310000)
    assert.equal(p.gapCents,20000)
    assert.equal(plan({spending:3100,employer}).gapCents,0)
  }
})
test('no take-home pay, negative cash and a payroll offset',()=>{
  const p=plan({takeHome:0,spending:500})
  assert.equal(p.cashRate,null)
  assert.equal(p.personalCents,-20000)
  assert.equal(p.totalCents,0)
  assert.equal(plan({spending:4050}).personalCents,25000)
  assert.doesNotMatch(toCsv(p),/NaN|Infinity/)
})
test('round the target up once and flag an infeasible spending limit',()=>{
  assert.equal(calculate({gross:1.01,takeHome:1,spending:0,target:10}).requiredCents,11)
  assert.equal(plan({target:100}).spendingLimitCents,-170000)
  assert.equal(plan({target:0}).requiredCents,0)
  assert.equal(plan({spending:4300}).personalRate,0)
})
test('reject impossible paychecks and unsupported precision',()=>{
  for(const change of [{gross:0},{takeHome:6000},{payroll:2001},{employer:-1},{spending:1.001},
    {target:100.01},{payroll:NaN},{gross:Infinity},{spending:'0'},{target:0.001},{takeHome:null}])
    assert.throws(()=>plan(change),RangeError)
})
test('cents reconcile and the spending limit is tight for 2,048 budgets',()=>{
  for(let i=1;i<=2048;i++){
    const p=plan({target:i/100,gross:6000+i/100,spending:3000+i})
    assert.equal(p.totalCents,p.cashCents+p.payrollCents+p.employerCents)
    const at=plan({target:p.target,gross:p.grossCents/100,spending:p.spendingLimitCents/100})
    const over=plan({target:p.target,gross:p.grossCents/100,spending:(p.spendingLimitCents+1)/100})
    assert.equal(at.gapCents,0)
    assert.equal(over.gapCents,1)
  }
})
import { scenarioChanges } from './index.js'
test('compare raw model results with a pinned scenario without changing either', () => {
  const current = calculate(month)
  const original = JSON.stringify(current)
  assert.equal(scenarioChanges(current).length, 4)
  for (const r of scenarioChanges(current)) {
    assert.equal(r.change, null)
    assert.ok(r.value === null || Number.isFinite(r.value))
  }
  for (const r of scenarioChanges(current, current)) assert.equal(r.change, r.value === null ? null : 0)
  assert.equal(JSON.stringify(current), original)
})
