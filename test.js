// Run with: node test.js   (needs git)
const assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process');
const s=fs.readFileSync(__dirname+'/index.html','utf8');
const app=new Function(s.slice(s.indexOf('let parts=[]'),s.indexOf('function el('))+
  'return {parse,build,toPatch,renameFile,paths,rows,act,setField,fromInput,parts:()=>parts,hunks:()=>parts.filter(p=>p.body)}')();

const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pp-'));
const git=(...a)=>execFileSync('git',['-C',dir,'-c','user.name=t','-c','user.email=t@t','-c','core.autocrlf=false',...a],{encoding:'utf8',stdio:['pipe','pipe','pipe']});
const write=t=>fs.writeFileSync(dir+'/f',t);
const commit=(t,m)=>{write(t);git('add','f');git('commit','-qm',m)};
const applies=p=>{fs.writeFileSync(dir+'/p.patch',p);try{git('apply','--check','p.patch');return true}catch{return false}};
git('init','-q');

const base='1\n2\n3\n4\n5\n6\n7\n8\n9\n';
commit(base,'base');
write(base.replace('5\n','five\n'));
const diff=git('diff');git('checkout','-q','f');
const load=()=>{app.parse(diff);return app.hunks()[0]};
const edit=fn=>{const h=load();fn(h.body);return h};
const at=(b,l)=>b.indexOf(l);

let h;load();
assert.strictEqual(app.build(),diff);
app.parse(diff.slice(0,-1));assert(applies(app.build()),'missing final newline');

// whatever sequence of editor actions is used, the result must apply
let seed=1;const rand=n=>(seed=seed*48271%2147483647)%n;
function fuzz(patch,check,label){
  for(let run=0;run<150;run++){
    app.parse(patch);
    for(let step=0;step<8;step++){
      const h=app.hunks()[rand(app.hunks().length)],i=rand(app.rows(h).length+1),a=['insert','edit','remove','keep','drop'][rand(5)];
      if(a==='insert')app.act(h,i,a,['new '+step]);else if(i<app.rows(h).length)app.act(h,i,a);
    }
    const out=app.build();if(out)assert(check(out),label+' run '+run+'\n'+out);
  }
}
fuzz(diff,applies,'plain diff');

// CRLF file content inside an LF patch
commit('a\r\nb\r\nc\r\n','crlf');write('a\r\nB\r\nc\r\n');
const crlf=git('diff');git('checkout','-q','f');
app.parse(crlf);assert.strictEqual(app.build(),crlf);assert(applies(app.build()));
h=app.hunks()[0];app.rows(h).find(r=>r.s==='B').s='Bee';app.act(h,0,'insert',['z']);assert(applies(app.build()),'edited CRLF line');

// two-commit series, checked with git am
commit(base,'reset');commit(base.replace('5\n','five\n'),'one');commit(base.replace('5\n','FIVE\n').replace('1\n','one\n'),'two');
const series=git('format-patch','--stdout','-2');
git('branch','-f','start','HEAD~2');
const am=p=>{git('checkout','-qf','start');git('checkout','-qB','try');fs.writeFileSync(dir+'/p.patch',p);try{git('am','p.patch');return true}catch(e){if(process.env.D)console.error(String(e.stderr),git('diff','start','HEAD'));git('am','--abort');return false}};
app.parse(series);assert.strictEqual(app.build(),series);
fuzz(series,am,'series');

// header fields, including awkward input
app.parse(series);
const p=app.parts().find(p=>p.commit);
for(const [k,v] of [['title','  A: better   title '],['name','Zoë <Lee>, Jr.'],['email','z@x.org'],['date',app.fromInput('2026-01-02T03:04:05','x +0530')],['message','Why\n---\ndiff --git a/x b/x\nFrom '+'a'.repeat(40)]])assert(app.setField(p,k,v),k);
for(const [k,v] of [['email','a @x.com'],['title',' '],['name',''],['date','soon']])assert(!app.setField(p,k,v),k+' accepted');
assert(am(app.build()));
assert.strictEqual(git('log','--format=%an|%ae|%s','HEAD~1','-1').trim(),'Zoë Lee, Jr.|z@x.org|A: better title');

// removing a file's only hunk keeps the mail signature
app.parse(series);app.hunks()[0].gone=true;
assert.strictEqual(app.build().split('\n-- \n').length,3);

// renaming a path keeps every header consistent, across a whole series
git('checkout','-qf','start');git('checkout','-qB','paths');
commit('x\n','start f');write('x\ny\n');git('commit','-qam','grow f');
fs.writeFileSync(dir+'/n','new\n');git('add','n');git('commit','-qm','add n');
fs.appendFileSync(dir+'/n','more\n');git('commit','-qam','grow n');
const two=git('format-patch','--stdout','-2');
app.parse(two);assert.strictEqual(app.renameFile('n','my dir/née file'),'');
git('checkout','-qf','HEAD~2');fs.writeFileSync(dir+'/p.patch',app.build());git('am','p.patch');
assert.strictEqual(fs.readFileSync(dir+'/my dir/née file','utf8'),'new\nmore\n');
for(const bad of ['','../x','/x','a//b','.git/config',' x','a"b'])assert(app.renameFile('my dir/née file',bad),bad);

// pure renames, and clashes with another file
git('mv','f','g');const moved=git('diff','--cached','-M');git('reset','-q','--hard');
app.parse(moved);assert.strictEqual(app.renameFile('g','h'),'');assert(applies(app.build()),app.build());
app.parse(moved+diff.replace(/\bf\b/g,'z'));assert(app.renameFile('g','z'));

// plain diffs become patches git am accepts
git('checkout','-qf','start');git('checkout','-qB','conv');
const info={title:'Make it five',name:'Zoë',email:'z@x.org',message:'Because.'};
const unified=(a,b)=>`--- ${a}\t2026-12-23 10:00\n+++ ${b}\t2026-12-23 10:01\n@@ -4,3 +4,3 @@\n 4\n-5\n+five\n 6\n`;
for(const d of [diff,unified('f','f'),unified('f.orig','f'),unified('old/f','new/f')]){
  app.parse(d);const out=app.toPatch(app.build(),info);
  assert(am(out),out);
  assert.strictEqual(git('log','--format=%an|%s|%b','-1').trim(),'Zoë|Make it five|Because.');
}
for(const bad of [{email:'nope'},{title:''},{name:' '}])assert.strictEqual(app.toPatch(diff,{...info,...bad}),null);

fs.rmSync(dir,{recursive:true,force:true});
console.log('All tests passed');
