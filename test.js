// Run with: node test.js
const assert=require('assert'),s=require('fs').readFileSync(__dirname+'/index.html','utf8');
eval(s.slice(s.indexOf('let parts=[]'),s.indexOf('function el('))+`
const one=(n)=>'From '+'a'.repeat(40)+' Mon Sep 17 00:00:00 2001\\nSubject: c'+n+'\\n\\ndiff --git a/f b/f\\n--- a/f\\n+++ b/f\\n@@ -1,1 +1,2 @@\\n x\\n+y\\n-- \\n2.0\\n\\n';
const t=[1,2,3,4,5].map(one).join('');
parse(t);
assert.strictEqual(parts.filter(p=>p.commit).length,5);
assert.strictEqual(build(),t);
parts.find(p=>p.body).body.push('+z');
assert(build().includes('@@ -1,1 +1,3 @@'));
console.log('All tests passed');`);
