const {test} = require('node:test');
const assert = require('node:assert/strict');
const {isInsideTray,paymentTotal} = require('./payment.ts');

test('drag drops count only inside a measured tray, including its boundary',()=>{
  const tray={x:100,y:200,width:300,height:150};
  for(const [x,y] of [[100,200],[400,350],[250,275]]) assert.equal(isInsideTray(x,y,tray),true);
  for(const [x,y] of [[99,200],[401,300],[200,351],[NaN,250]]) assert.equal(isInsideTray(x,y,tray),false);
  assert.equal(isInsideTray(0,0,{x:0,y:0,width:0,height:0}),false);
});
test('each physical piece counts once, including copies of the same denomination',()=>{
  const catalog={one:{cents:100},five:{cents:5},twoEuro:{cents:200}};
  const payment=[{id:1,moneyId:'one'},{id:2,moneyId:'one'},{id:3,moneyId:'five'}];
  assert.equal(paymentTotal(payment,catalog),205);
  assert.equal(paymentTotal(payment.filter(x=>x.id!==1),catalog),105);
  assert.equal(paymentTotal([],catalog),0);
  assert.equal(paymentTotal([{id:4,moneyId:'twoEuro'},{id:5,moneyId:'five'}],catalog),205);
  assert.throws(()=>paymentTotal([{id:6,moneyId:'missing'}],catalog),/Unknown money/);
});
