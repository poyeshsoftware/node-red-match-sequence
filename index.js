'use strict';
const advance = require('./ledger');
module.exports = RED => {
  function MatchSequence(config) {
    RED.nodes.createNode(this,config);
    const capacity = Number(config.capacity || 128);
    if (!Number.isInteger(capacity) || capacity<1 || capacity>10000) {
      this.error('Capacity must be between 1 and 10000');
      return;
    }
    this.on('input',(msg,send,done)=>{
      try {
        const ctx = this.context();
        const ledger = ctx.get('ledger') || {};
        const {output,result} = advance(ledger,msg.payload,capacity);
        if (output === 0 || result.reason === 'forgotten') ctx.set('ledger',ledger);
        const out = [null,null,null];
        msg.matchSequence = result;
        out[output] = msg;
        this.status({fill:['green','red','blue'][output],shape:'dot',
          text:result.reason || (result.match+' '+result.a+'–'+result.b)});
        send(out);
        done();
      } catch (e) { done(e); }
    });
  }
  RED.nodes.registerType('match-sequence', MatchSequence);
};
