import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortFiles, isZeroByteDownload } from '../src/sorting.ts';
const files = [
  {id:0,name:'file10',size:0,harSize:10,progress:100,status:'Complete',type:'JSON'},
  {id:1,name:'file2',size:200,harSize:-1,progress:50,status:'Downloading',type:'Image'},
  {id:2,name:'file1',size:-1,harSize:0,progress:0,status:'Queued',type:'Document'},
  {id:3,name:'file3',size:20,harSize:30,progress:100,status:'Complete',type:'Image'},
];
const sort = (key, dir) => sortFiles(files,key,dir,f=>f.type).map(x=>x.id);
test('sorts each column in either direction without mutating the source', () => {
  assert.deepEqual(sort('name','ascending'),[2,1,3,0]);
  assert.deepEqual(sort('name','descending'),[0,3,1,2]);
  assert.deepEqual(sort('type','ascending'),[2,1,3,0]);
  assert.deepEqual(sort('size','ascending'),[0,3,1,2]);
  assert.deepEqual(sort('size','descending'),[1,3,0,2]);
  assert.deepEqual(sort('harSize','ascending'),[2,0,3,1]);
  assert.deepEqual(sort('progress','ascending'),[2,1,0,3]);
  assert.deepEqual(sort('status','descending'),[2,1,0,3]);
  assert.deepEqual(files.map(f=>f.id),[0,1,2,3]);
});
test('only completed downloads with actual empty blobs are flagged', () => {
  assert.equal(isZeroByteDownload({status:'Complete',blob:new Blob([])}),true);
  assert.equal(isZeroByteDownload({status:'Complete',blob:new Blob(['a'])}),false);
  assert.equal(isZeroByteDownload({status:'Queued'}),false);
  assert.equal(isZeroByteDownload({status:'Failed',blob:new Blob([])}),false);
  assert.equal(isZeroByteDownload({status:'Complete'}),false);
});
