'use strict';

// Keep plain objects in context so Node-RED's file store can serialize them.
function advance(store, input, capacity=128, history=32) {
  const fail = (reason, extra={}) => ({output:1, result:{reason,...extra}});
  if (!input || typeof input !== 'object' || Array.isArray(input)) return fail('bad_payload');
  const {match, seq, side, points, target} = input;
  if (typeof match !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(match)) return fail('bad_match');
  const key = 'game:' + match;
  const old = store[key];
  if (input.op === 'forget') {
    if (!old || seq !== old.last || !old.winner) return fail('cannot_forget');
    delete store[key];
    return {output:2, result:{match,seq,reason:'forgotten'}};
  }
  if (input.op !== undefined) return fail('bad_op');
  if (![seq,points,target].every(n=>Number.isSafeInteger(n) && n>0 && n<=1e6)
       || !['A','B'].includes(side)) return fail('bad_result');
  const current = old || {a:0, b:0, last:0, target, recent:[], winner:null};
  const expected = current.last+1;
  if (target !== current.target) return fail('target_changed', {expected});
  if (seq < expected) {
    const seen = current.recent.find(e=>e.seq === seq);
    if (!seen) return fail('stale',{expected});
    if (side !== seen.side || points !== seen.points) return fail('conflict',{expected});
    return {output:2,result:{match,seq,reason:'duplicate',expected}};
  }
  if (current.winner) return fail('finished',{expected});
  if (seq > expected) return fail('gap',{expected});
  if (!old && Object.keys(store).length >= capacity) return fail('capacity');
  const a = current.a + (side==='A' ? points : 0);
  const b = current.b + (side==='B' ? points : 0);
  const winner = Math.max(a,b)>=target ? side : null;
  store[key] = {last:seq,a,b,target,winner,
    recent:[...current.recent,{seq,side,points}].slice(-history)};
  return {output:0, result:{match,seq,a,b,target,winner,remainingA:Math.max(0,target-a),remainingB:Math.max(0,target-b)}};
}
module.exports = advance;
