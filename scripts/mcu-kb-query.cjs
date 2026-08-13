#!/usr/bin/env node
'use strict';
function arg(name){const i=process.argv.indexOf(name);return i>=0?process.argv[i+1]:'';}
function compact(s){return String(s||'').replace(/\s+/g,' ').trim();}
function clip(s){return [...compact(s)].slice(0,48).join('');}
const model=arg('--model'), series=arg('--series'), mod=arg('--module'), symbol=arg('--symbol'), q=arg('--query'), sdk=arg('--sdk');
if(!model && !series && !symbol && !q){console.error('Usage: node scripts/mcu-kb-query.cjs --model <chip> --module <module> --query <task> [--symbol <API>] [--series <series>] [--sdk <version>]');process.exit(2);}
const base=model||series||'';
const queries=[];
if(symbol) queries.push(clip(`__IDX__ ${base} ${symbol}`));
if(model) queries.push(clip(`__IDX__ ${model} ${mod} ${q}`));
if(model && sdk) queries.push(clip(`__IDX__ ${model} ${sdk} ${mod} ${q}`));
if(series) queries.push(clip(`__IDX__ ${series} ${mod} ${q}`));
if(!model && !series) queries.push(clip(`__IDX__ ${mod} ${q}`));
const dedup=[...new Set(queries.filter(Boolean))].slice(0,3);
process.stdout.write(JSON.stringify({code:0, queries:dedup, max_searches:3, instruction:'按顺序执行；命中高相关索引后停止扩展。先读 Topic Card，再读 Sidecar，写代码前核验原件/当前SDK。'},null,2)+'\n');
