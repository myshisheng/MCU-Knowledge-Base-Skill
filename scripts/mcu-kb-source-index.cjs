#!/usr/bin/env node
'use strict';
const fs=require('fs'); const path=require('path'); const {execFileSync}=require('child_process');
function arg(n){const i=process.argv.indexOf(n);return i>=0?process.argv[i+1]:'';}
function uniq(a){return [...new Set(a.filter(Boolean))];}
function existsCmd(c){try{execFileSync('sh',['-lc',`command -v ${c}`],{stdio:'ignore'});return true;}catch{return false;}}
const input=arg('--path'); const maxFiles=Number(arg('--max-files')||400); const maxBytes=Number(arg('--max-bytes')||8*1024*1024);
if(!input||!fs.existsSync(input)){console.error('Usage: node scripts/mcu-kb-source-index.cjs --path <sdk-dir|sdk.zip> [--max-files 400] [--max-bytes 8388608]');process.exit(2);}
const codeExt=new Set(['.c','.h','.hpp','.cpp','.cc','.s','.asm','.ld','.lds','.mk','.cmake','.txt','.md','.kconfig','.conf','.cfg','.ini','.dts','.dtsi']);
function relevant(n){const e=path.extname(n).toLowerCase();const b=path.basename(n).toLowerCase();return codeExt.has(e)||['makefile','cmakelists.txt','kconfig','readme','readme.md','version','version.txt'].includes(b);}
function score(n){const x=n.toLowerCase();let s=0;if(/readme|version|release/.test(x))s+=15;if(/include|inc|driver|hal|bsp|board|api/.test(x))s+=12;if(/example|demo|sample/.test(x))s+=10;if(/config|kconfig|menuconfig/.test(x))s+=10;if(/\.h$/.test(x))s+=8;if(/\.c$/.test(x))s+=6;if(x.split('/').length<5)s+=3;return -s;}
let entries=[]; let readEntry;
const st=fs.statSync(input);
if(st.isDirectory()){
 const root=input; const walk=(d)=>{for(const de of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,de.name);if(de.isDirectory()){if(!/\.(git|svn)|node_modules|build|out/i.test(de.name))walk(p);}else if(relevant(p))entries.push(path.relative(root,p).split(path.sep).join('/'));}}; walk(root);
 readEntry=(e)=>{try{return fs.readFileSync(path.join(root,e));}catch{return Buffer.alloc(0);}};
}else if(path.extname(input).toLowerCase()==='.zip'&&existsCmd('unzip')){
 try{entries=execFileSync('unzip',['-Z1',input],{encoding:'utf8',maxBuffer:32*1024*1024}).split(/\r?\n/).filter(relevant);}catch(e){entries=[];}
 readEntry=(e)=>{try{return execFileSync('unzip',['-p',input,e],{maxBuffer:2*1024*1024});}catch{return Buffer.alloc(0);}};
}else{
 console.error('Input must be a directory, or a .zip with unzip available'); process.exit(3);
}
entries=uniq(entries).sort((a,b)=>score(a)-score(b)||a.localeCompare(b));
const selected=entries.slice(0,maxFiles); let consumed=0;
const functions=[], macros=[], structs=[], enums=[], typedefs=[], irqs=[], configs=[], models=[], modules=[], samples=[];
const modelRe=/(STM32[A-Z]\d{3}[A-Z0-9]*|STM8[A-Z0-9]+|AC\d{3,5}[A-Z0-9]*|JL\d{3,5}[A-Z0-9]*|ESP32(?:-[A-Z0-9]+)?|CH32[A-Z0-9]+|GD32[A-Z0-9]+|NRF\d{4}[A-Z0-9]*|HC32[A-Z0-9]+|AT32[A-Z0-9]+|MM32[A-Z0-9]+)/ig;
const moduleRules=[['GPIO',/\bGPIO\b|IO_PORT/i],['UART',/\bUART\b|\bUSART\b/i],['SPI',/\bSPI\b|QSPI/i],['I2C',/\bI2C\b|\bIIC\b/i],['ADC',/\bADC\b/i],['PWM',/\bPWM\b/i],['TIMER',/\bTIMER\b|\bTIM\d/i],['USB',/\bUSB\b|CDC|HID|MSC/i],['CAN',/\bCAN\b|FDCAN/i],['BLE',/\bBLE\b|BLUETOOTH LOW ENERGY/i],['Bluetooth',/BLUETOOTH|BTSTACK/i],['WiFi',/WI-?FI|WLAN/i],['LCD',/\bLCD\b|LTDC|DISPLAY/i],['FLASH',/\bFLASH\b/i],['Audio',/AUDIO|CODEC|I2S/i],['LowPower',/LOW.?POWER|SLEEP|低功耗/i],['FreeRTOS',/FREERTOS/i],['LVGL',/LVGL/i]];
for(const e of selected){if(consumed>=maxBytes)break;let b=readEntry(e);if(!b||!b.length)continue;if(b.length>512*1024)b=b.subarray(0,512*1024);consumed+=b.length;let t=b.toString('utf8').replace(/\0/g,' ');samples.push(e);
 let m; const fre=/^[ \t]*(?:static\s+|extern\s+|inline\s+|__\w+\s+)*(?:[A-Za-z_][\w\s\*]*?\s+)?([A-Za-z_]\w*)\s*\([^;{}]*\)\s*(?:;|\{)/gm; while((m=fre.exec(t))&&functions.length<1500){if(!/^(if|for|while|switch|return|sizeof)$/.test(m[1]))functions.push(m[1]);}
 const mre=/^[ \t]*#define\s+([A-Za-z_]\w*)/gm;while((m=mre.exec(t))&&macros.length<2000)macros.push(m[1]);
 const sre=/\bstruct\s+([A-Za-z_]\w*)/g;while((m=sre.exec(t))&&structs.length<800)structs.push(m[1]);
 const ere=/\benum\s+([A-Za-z_]\w*)/g;while((m=ere.exec(t))&&enums.length<500)enums.push(m[1]);
 const tre1=/\btypedef\s+(?:struct|enum|union)\s*(?:[A-Za-z_]\w*)?\s*\{[\s\S]{0,12000}?\}\s*([A-Za-z_]\w*)\s*;/g;while((m=tre1.exec(t))&&typedefs.length<800)typedefs.push(m[1]); const tre2=/\btypedef\s+[^;{}\n]{1,220}\s+([A-Za-z_]\w*)\s*;/g;while((m=tre2.exec(t))&&typedefs.length<800)typedefs.push(m[1]);
 const ire=/\b([A-Za-z_]\w*(?:IRQHandler|_IRQn|_IRQ))\b/g;while((m=ire.exec(t))&&irqs.length<500)irqs.push(m[1]);
 const cre=/\b((?:CONFIG|TCFG|CFG|ENABLE|USE)_[A-Z0-9_]{2,})\b/g;while((m=cre.exec(t))&&configs.length<1000)configs.push(m[1]);
 const mm=t.match(modelRe);if(mm)models.push(...mm.map(x=>x.toUpperCase())); for(const [mod,r] of moduleRules)if(r.test(t)||r.test(e))modules.push(mod);
}
const topDirs=uniq(entries.map(x=>x.split('/')[0]).filter(Boolean)).slice(0,80); const examplePaths=entries.filter(x=>/(^|\/)(examples?|demos?|samples?)(\/|$)/i.test(x)).slice(0,120);
const result={schema_version:'1.0',source:path.basename(input),source_kind:st.isDirectory()?'directory':'zip',total_relevant_files:entries.length,indexed_files:samples.length,indexed_bytes:consumed,model_hints:uniq(models).slice(0,80),module_hints:uniq(modules),top_directories:topDirs,source_paths:samples.slice(0,250),example_paths:examplePaths,api_symbols:uniq(functions).slice(0,600),macros:uniq(macros).slice(0,700),structs:uniq(structs).slice(0,300),enums:uniq(enums).slice(0,250),typedefs:uniq(typedefs).slice(0,300),interrupts:uniq(irqs).slice(0,250),config_symbols:uniq(configs).slice(0,400),truncated:entries.length>selected.length||consumed>=maxBytes,warning:'这是静态快速源码索引，不等同于编译器/AST语义分析。AI必须结合当前SDK版本和原始源码复核函数签名、条件编译与调用关系。'};
process.stdout.write(JSON.stringify(result,null,2)+'\n');
