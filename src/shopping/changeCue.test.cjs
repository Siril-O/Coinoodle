const {test}=require('node:test');
const assert=require('node:assert/strict');
const {changeCue}=require('./changeCue.ts');
test('change hint follows the amount still owed, including empty and exact trays',()=>{
  assert.equal(changeCue(0,100),'more');assert.equal(changeCue(50,100),'more');
  assert.equal(changeCue(150,100),'less');assert.equal(changeCue(100,100),'ready');
});
