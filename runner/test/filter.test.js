const test=require('node:test');const assert=require('node:assert/strict');
const {parseFilter}=require('../src/filter');
const {categoryFor}=require('../src/rules');
const config=require('../config.json');
const section=config.sections.find(x=>x.id==='men');
const product=(code)=>({mainCatCode:code,productName:'Item',prices:[{priceType:'whitePrice',price:1000},{priceType:'redPrice',price:300}]});

test('blank filter is null so the run behaves exactly as before',()=>{
  assert.equal(parseFilter(undefined),null);
  assert.equal(parseFilter(''),null);
  assert.equal(parseFilter('   '),null);
});

test('section wildcard keeps every category of that section only',()=>{
  const filter=parseFilter('men:*');
  assert.equal(filter.keeps('men',categoryFor(product('men_jeans_loose'),section,config).key),true);
  assert.equal(filter.keeps('men',categoryFor(product('men_shirts_slimfit'),section,config).key),true);
  assert.equal(filter.keeps('ladies',categoryFor(product('ladies_dresses'),section,config).key),false);
  assert.equal(filter.hasSection('ladies'),false);
});

test('explicit categories keep only those keys',()=>{
  const filter=parseFilter('men:men_shirts,men:men_jeans');
  assert.equal(filter.keeps('men',categoryFor(product('men_jeans_loose'),section,config).key),true);
  assert.equal(filter.keeps('men',categoryFor(product('men_shirts_slimfit'),section,config).key),true);
  assert.equal(filter.keeps('men',categoryFor(product('men_tshirtstanks_shortsleeve'),section,config).key),false);
  assert.deepEqual(filter.sectionIds(),['men']);
});

test('sections are case-insensitive and women maps to the ladies section',()=>{
  const filter=parseFilter('Women:ladies_dresses, KIDS:*');
  assert.equal(filter.hasSection('ladies'),true);
  assert.equal(filter.hasSection('women'),true);
  assert.equal(filter.hasSection('kids'),true);
  assert.equal(filter.keeps('ladies','ladies_dresses'),true);
  assert.equal(filter.keeps('ladies','ladies_jeans'),false);
});

test('unknown category keys are reported against the known keys',()=>{
  const filter=parseFilter('men:men_shirt,men:men_jeans');
  const known=new Set(Object.keys(section.categories));
  assert.deepEqual(filter.unknownKeys('men',known),['men_shirt']);
});

test('malformed tokens fail loudly instead of being ignored',()=>{
  assert.throws(()=>parseFilter('men_shirts'),/must be section:category/);
  assert.throws(()=>parseFilter('men:'),/must be section:category/);
  assert.throws(()=>parseFilter(':men_shirts'),/must be section:category/);
});

test('describe round-trips the filter for the log line',()=>{
  assert.equal(parseFilter('men:men_jeans,ladies:*').describe(),'men:men_jeans,ladies:*');
});
