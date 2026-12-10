const {test}=require('node:test');const assert=require('node:assert/strict');
const {resolveLanguage,languageForCurrency}=require('./language.ts');
const {translate}=require('./translate.ts');const {messages}=require('./messages.ts');
const {formatMoney,spokenMoney}=require('../money/format.ts');
test('browser/device preferences match regional locales in priority order',()=>{
 assert.equal(resolveLanguage(undefined,['pl-PL','en-US']),'pl');
 assert.equal(resolveLanguage(undefined,['uk-UA','pl-PL']),'uk');
 assert.equal(resolveLanguage(undefined,['de-DE','en-GB','pl-PL']),'en');
 assert.equal(resolveLanguage(undefined,['de-DE','PL_pl']),'pl');
 assert.equal(resolveLanguage(undefined,['fr-FR']),'en');
 assert.equal(resolveLanguage(undefined,[]),'en');
});
test('an explicit saved language wins, independently of currency and browser locale',()=>{
 for(const language of ['en','pl','uk']) for(const currency of ['USD','EUR','PLN','UAH','CAD']){
  assert.equal(resolveLanguage(language,['fr-FR','en-US']),language);
  assert.ok(formatMoney(150,currency,'words',language));
 }
 assert.equal(resolveLanguage('invalid',['uk-UA']),'uk');
 assert.deepEqual(['USD','EUR','PLN','UAH','CAD'].map(languageForCurrency),['en','en','pl','uk','en']);
});
test('all translations are complete and preserve interpolation parameters',()=>{
 const placeholders=text=>[...text.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();
 for(const language of ['en','pl','uk']) {
  assert.deepEqual(Object.keys(messages[language]).sort(),Object.keys(messages.en).sort());
  for(const key of Object.keys(messages.en)){
   assert.ok(messages[language][key].trim(),`${language}: ${key}`);
   assert.deepEqual(placeholders(messages[language][key]),placeholders(key));
  }
 }
 assert.equal(translate('pl','Add {amount} more.',{amount:'2 zł'}),'Dodaj jeszcze 2 zł.');
 assert.equal(translate('uk','Round {number} of {total}',{number:3,total:10}),'Раунд 3 із 10');
});
test('money words follow language rather than the currency',()=>{
 assert.equal(formatMoney(200,'USD','words','pl'),'2 dolary');
 assert.equal(formatMoney(105,'USD','words','uk'),'1 долар 5 центів');
 assert.equal(formatMoney(250,'PLN','words','en'),'2 zlotys 50 groszy');
 assert.equal(formatMoney(105,'PLN','words','uk'),'1 злотий 5 грошів');
 assert.equal(formatMoney(200,'UAH','words','pl'),'2 hrywny');
 assert.equal(formatMoney(100,'UAH','words','en'),'1 hryvnia');
 assert.equal(formatMoney(500,'EUR','words','uk'),'5 євро');
 assert.equal(formatMoney(150,'UAH','symbols','pl'),'1 ₴ + 50 kop');
 assert.equal(formatMoney(150,'UAH','symbols','uk'),'1 ₴ + 50 коп');
 assert.equal(spokenMoney(200,'UAH','pl'),'dwie hrywny');
 assert.equal(spokenMoney(100,'UAH','uk'),'одна гривня');
 assert.equal(spokenMoney(2000,'USD','uk'),'двадцять доларів');
});
test('all 15 language/currency combinations have bundled audible denomination recordings',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'audio.ts'),'utf8');
 const rows=[...source.matchAll(/'([^']+)': require\('([^']+)'\)/g)];assert.equal(rows.length,62*3);
 for(const [,id,asset] of rows){
  const data=fs.readFileSync(path.resolve(__dirname,asset));
  assert.equal(data.toString('ascii',0,4),'RIFF',id);assert.equal(data.toString('ascii',8,12),'WAVE',id);
  let offset=12,audible=false;
  while(offset+8<data.length){
   const kind=data.toString('ascii',offset,offset+4),size=data.readUInt32LE(offset+4);offset+=8;
   if(kind==='data'){
    assert.ok(size>8000,id);
    for(let i=offset;i+1<Math.min(offset+size,data.length);i+=2)if(Math.abs(data.readInt16LE(i))>300){audible=true;break;}
   }
   offset+=size+(size%2);
  }
  assert.ok(audible,`${id} must not be a silent recording`);
 }
});
