#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function arg(name) { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; }
function uniq(a) { return [...new Set(a.filter(Boolean))]; }
function sha256(file) {
  const h = crypto.createHash('sha256');
  const fd = fs.openSync(file, 'r');
  const b = Buffer.allocUnsafe(1024 * 1024);
  let n;
  try { while ((n = fs.readSync(fd, b, 0, b.length, null)) > 0) h.update(b.subarray(0, n)); }
  finally { fs.closeSync(fd); }
  return h.digest('hex');
}
function readTextSample(file, max=512*1024) {
  const ext = path.extname(file).toLowerCase();
  const textExt = new Set(['.c','.h','.hpp','.cpp','.s','.asm','.ld','.lds','.map','.mk','.cmake','.txt','.md','.json','.yaml','.yml','.xml','.ini','.cfg','.conf','.kconfig','.dts','.dtsi','.ioc','.uvprojx','.ewp','.project']);
  if (!textExt.has(ext)) return '';
  const fd = fs.openSync(file,'r'); const b=Buffer.alloc(Math.min(max, fs.statSync(file).size));
  try { fs.readSync(fd,b,0,b.length,0); } finally { fs.closeSync(fd); }
  return b.toString('utf8').replace(/\u0000/g,' ');
}
function scanZipNames(file, maxNames=5000) {
  if (path.extname(file).toLowerCase() !== '.zip') return [];
  const st=fs.statSync(file), size=Math.min(st.size,16*1024*1024), start=st.size-size;
  const fd=fs.openSync(file,'r'), b=Buffer.alloc(size); fs.readSync(fd,b,0,size,start); fs.closeSync(fd);
  const out=[]; let i=0;
  while (i+46 <= b.length && out.length < maxNames) {
    const sig=b.readUInt32LE(i);
    if (sig===0x02014b50) {
      const fn=b.readUInt16LE(i+28), ex=b.readUInt16LE(i+30), cm=b.readUInt16LE(i+32);
      if (i+46+fn > b.length) { i++; continue; }
      out.push(b.subarray(i+46,i+46+fn).toString('utf8'));
      i += 46+fn+ex+cm; continue;
    }
    i++;
  }
  return out;
}
const file=arg('--file');
if (!file || !fs.existsSync(file)) { console.error('Usage: node scripts/mcu-kb-preflight.cjs --file <path>'); process.exit(2); }
const st=fs.statSync(file);
if (!st.isFile()) { console.error('Only files are supported'); process.exit(2); }
const name=path.basename(file), ext=path.extname(file).toLowerCase();
const text=readTextSample(file);
const zipNames=scanZipNames(file);
const corpus=[name,text,...zipNames.slice(0,2000)].join('\n');
const vendors=[];
const rules=[
 ['st',/(STM32|STM8|STM32CUBE|STMICROELECTRONICS)/i],['jieli',/(JIELI|杰理|\bAC6[39]\d|\bAC7\d\d|\bJL7\d|BR30)/i],
 ['espressif',/(ESP32|ESP8266|ESP-IDF|ESPRESSIF)/i],['wch',/(\bCH32|\bCH5[789]|WCH|沁恒)/i],['gd',/(\bGD32|GIGADEVICE|兆易创新)/i],
 ['nordic',/(\bNRF5[1234]|NORDIC)/i],['nxp',/(\bLPC\d|KINETIS|I\.MX RT|\bMCX\w|\bNXP\b)/i],['ti',/(MSP430|TM4C|CC13\d|CC26\d|TEXAS INSTRUMENTS)/i],
 ['microchip',/(\bPIC\d|\bAVR\b|ATSAM|MICROCHIP)/i],['renesas',/(RENESAS|\bRA[2468]\w|\bRL78|\bRX\d)/i],
 ['infineon',/(INFINEON|CYPRESS|PSOC|AURIX|\bXMC\d)/i],['bouffalo',/(BOUFFALO|\bBL60[28]|\bBL616|\bBL70[2]|\bBL808)/i],
 ['hc32',/(\bHC32|HDSC)/i],['artery',/(\bAT32|ARTERY)/i],['mindmotion',/(\bMM32|MINDMOTION)/i],['raspberrypi',/(RP2040|RP2350|RASPBERRY PI PICO)/i]
];
for (const [k,r] of rules) if (r.test(corpus)) vendors.push(k);
const models=[];
const modelRegexes=[/STM32[A-Z]\d{3}[A-Z0-9]*/ig,/STM8[A-Z0-9]+/ig,/AC\d{3,5}[A-Z0-9]*/ig,/JL\d{3,5}[A-Z0-9]*/ig,/ESP32(?:-[A-Z0-9]+)?/ig,/CH32[A-Z0-9]+/ig,/GD32[A-Z0-9]+/ig,/NRF\d{4}[A-Z0-9]*/ig,/RP(?:2040|2350)/ig,/HC32[A-Z0-9]+/ig,/AT32[A-Z0-9]+/ig,/MM32[A-Z0-9]+/ig];
for (const r of modelRegexes) { const m=corpus.match(r); if (m) models.push(...m.slice(0,30).map(x=>x.toUpperCase())); }
const modules=[];
const moduleRules=[['GPIO',/\bGPIO\b|IO PORT|IO_PORT/i],['UART',/\bUART\b|\bUSART\b/i],['SPI',/\bSPI\b|QSPI/i],['I2C',/\bI2C\b|\bIIC\b/i],['ADC',/\bADC\b/i],['PWM',/\bPWM\b/i],['TIMER',/\bTIMER\b|\bTIM\d/i],['USB',/\bUSB\b|CDC|HID|MSC/i],['CAN',/\bCAN\b|FDCAN/i],['BLE',/\bBLE\b|BLUETOOTH LOW ENERGY/i],['Bluetooth',/BLUETOOTH|BTSTACK/i],['WiFi',/WI-?FI|WLAN/i],['LCD',/\bLCD\b|LTDC|DISPLAY/i],['FLASH',/\bFLASH\b|NOR FLASH/i],['Audio',/AUDIO|CODEC|I2S|MIC/i],['LowPower',/LOW.?POWER|SLEEP|STOP MODE|低功耗/i],['FreeRTOS',/FREERTOS/i],['LVGL',/LVGL/i]];
for (const [m,r] of moduleRules) if (r.test(corpus)) modules.push(m);
let documentType='other', artifactKind='unknown';
const l=name.toLowerCase();
if (/datasheet|data sheet|数据手册/.test(l)) {documentType='datasheet';artifactKind='chip_document';}
else if (/reference.?manual|rm\d{3,}|参考手册|technical reference/.test(l)) {documentType='reference_manual';artifactKind='chip_document';}
else if (/errata|勘误/.test(l)) {documentType='errata';artifactKind='chip_document';}
else if (/app.?note|application.?note|应用笔记|\ban\d{3,}/.test(l)) {documentType='app_note';artifactKind='chip_document';}
else if (/schematic|原理图|pcb/.test(l) || ['.sch','.brd','.pcbdoc','.schdoc'].includes(ext)) {documentType='schematic';artifactKind='schematic_pcb';}
else if (/sdk|bsp|firmware|source/.test(l) || ext==='.zip' && zipNames.some(x=>/\.(c|h|cpp|hpp)$/i.test(x))) {documentType='sdk';artifactKind='sdk_archive';}
else if (['.c','.h','.cpp','.hpp','.s','.asm'].includes(ext)) {documentType='api';artifactKind='source_code';}
else if (/example|demo|sample|例程/.test(l)) {documentType='example';artifactKind='example_project';}
else if (/keil|iar|openocd|jlink|j-link|烧录|tool/.test(l)) {documentType='toolchain';artifactKind='tool';}
else if (/note|笔记|踩坑|faq/.test(l)) {documentType='development_note';artifactKind='development_note';}
let scopeHint='chip_specific', genericCategory='';
if (!models.length && /(freertos|zephyr|rtos)/i.test(corpus)) { scopeHint='generic_technology'; genericCategory='RTOS'; }
else if (!models.length && /(modbus|canopen|mqtt|coap|matter|zigbee|thread)/i.test(corpus)) { scopeHint='generic_technology'; genericCategory='通信协议'; }
else if (!models.length && /(jlink|j-link|openocd|gdb|swd|jtag)/i.test(corpus)) { scopeHint='generic_technology'; genericCategory='调试与工具链'; }
else if (!models.length && /(lvgl|littlevgl|gui)/i.test(corpus)) { scopeHint='generic_technology'; genericCategory='图形与GUI'; }
else if (/development.?board|dev.?kit|evk|开发板|模组|module/i.test(name)) scopeHint='board_module';
else if (/template|project|工程模板|project.?base/i.test(name)) scopeHint='project_template';
const hints={schema_version:'1.0',file:name,extension:ext,size:st.size,sha256:sha256(file),artifact_kind_hint:artifactKind,knowledge_scope_hint:scopeHint,generic_category_hint:genericCategory,document_type_hint:documentType,vendor_key_hints:uniq(vendors),model_hints:uniq(models).slice(0,40),module_hints:uniq(modules),text_sample_available:Boolean(text),archive_entry_count:zipNames.length,archive_sample:zipNames.slice(0,120),warning:'这些字段只是本地预检提示。最终分类必须由 AI 根据正文/夸克 summary/qa 复核，不能只凭文件名。'};
process.stdout.write(JSON.stringify(hints,null,2)+'\n');
