/* Atomic definition delta + object delta. Unchanged world geometry is shared. */
(() => {
 'use strict';const root=globalThis.PieniPlanModules=globalThis.PieniPlanModules||{},clone=v=>root.cadChangeSet.clone(v),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=n=>String(n).toUpperCase();
 function create(label,before,after,changes){if(!before&&!after||before&&after&&key(before.name)!==key(after.name))throw Error('invalid-library-change');return{kind:'cad-library-change',version:1,label,name:(before||after).name,before:clone(before),after:clone(after),objects:root.cadChangeSet.create(label,changes)};}
 function createAdded(label,added,objects){
  const names=new Set(added.map(d=>key(d.name)));
  if(!names.size||names.size!==added.length)throw Error('invalid-library-change');
  return {kind:'cad-library-change',version:2,label,added:clone(added),objects};
 }
 function applyAdded(document,added,inverse){
  const additions=new Map(added.map(d=>[key(d.name),d]));
  const current=document.filter(d=>additions.has(key(d.name)));
  if(inverse?current.length!==added.length||current.some(d=>!equal(d,additions.get(key(d.name)))):current.length)
   throw Error('stale-library-change');
  return inverse?document.filter(d=>!additions.has(key(d.name))):document.concat(clone(added));
 }
 function apply(entry,document,{inverse=false}={}){
  if(entry?.kind!=='cad-library-change'||![1,2].includes(entry.version))throw Error('invalid-library-change');
  let definitions;
  if(entry.version===2)definitions=applyAdded(document.definitions,entry.added,inverse);
  else{
   const expected=inverse?entry.after:entry.before,value=inverse?entry.before:entry.after;
   const index=document.definitions.findIndex(d=>key(d.name)===key(entry.name));
   const current=index<0?null:document.definitions[index];
   if(!equal(current,expected))throw Error('stale-library-change');
   definitions=entry.dependencies?applyAdded(document.definitions,entry.dependencies,inverse):document.definitions.slice();
   const targetIndex=entry.dependencies?definitions.findIndex(d=>key(d.name)===key(entry.name)):index;
   if(value){if(targetIndex<0)definitions.push(clone(value));else definitions[targetIndex]=clone(value);}
   else definitions.splice(targetIndex,1);
  }
  const objects=root.cadChangeSet.apply(entry.objects,document.objects,{inverse});
  root.cadBlocks.validate(definitions,objects);
  return {definitions,objects};
 }
 root.cadLibraryChange=Object.freeze({create,createAdded,apply});
})();
