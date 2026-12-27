const helper = require('node-red-node-test-helper');
const assert = require('node:assert/strict');
const plugin = require('./index');
helper.init(require.resolve('node-red'));
describe('live flow',function() {
  before(done=>{helper.startServer(done)});
  after(done=>{helper.unload();helper.stopServer(done)});
  it('routes each result exactly once',function(done){
    const flow=[{type:'match-sequence',id:'s',wires:[['a'],['b'],['c']]},
      ...['a','b','c'].map(id=>({id,type:'helper'}))];
    helper.load(plugin,flow,()=>{
      const got={};
      for (const id of ['a','b','c']) helper.getNode(id).on('input',m=>{
        got[id]=m.matchSequence;
        if(Object.keys(got).length===3) {
          assert.equal(got.a.a,2); assert.equal(got.b.reason,'gap');
          assert.equal(got.c.reason,'duplicate'); done();
        }
      });
      for(const seq of [1,1,3]) helper.getNode('s').receive({payload:{match:'Cup',seq,side:'A',points:2,target:5}});
    });
  });
});
