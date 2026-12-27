const test = require('node:test');
const assert = require('node:assert/strict');
const advance = require('../ledger');
const base = {match:'Cup',seq:1,side:'A',points:2,target:5};
test('retry, conflict, missing results, recovery, retirement',()=>{
  let state={};
  const send = patch=>advance(state,{...base,...patch});
  assert.equal(send({seq:2}).result.expected,1);
  assert.equal(send({}).result.a,2);
  assert.equal(send({points:1}).result.reason,'conflict');
  assert.equal(send({op:'forget'}).result.reason,'cannot_forget');
  assert.equal(send({target:6}).result.reason,'target_changed');
  assert.equal(send({}).result.reason,'duplicate');
  state=JSON.parse(JSON.stringify(state));
  assert.equal(send({seq:2,side:'B'}).result.a,2);
  assert.equal(send({seq:3,points:4}).result.winner,'A');
  assert.equal(send({seq:4}).result.reason,'finished');
  assert.equal(send({seq:3,op:'forget'}).result.reason,'forgotten');
  assert.deepEqual(state,{});
});
test('limits, bad payloads and stale retries',()=>{
  const state={};
  for (const match of [null,'','__proto__','abc/def']) assert.equal(advance(state,{...base,match}).output,1);
  for (let seq=1;seq<=100;seq++) assert.equal(advance(state,{...base,seq,target:250}).result.a,seq*2);
  assert.equal(advance(state,{...base,target:250}).result.reason,'stale');
  assert.equal(advance(state,{...base,match:'two'},1).result.reason,'capacity');
  assert.equal(advance(state,{...base,match:'two'}).result.a,2);
  assert.equal(advance(state,null).result.reason,'bad_payload');
});
