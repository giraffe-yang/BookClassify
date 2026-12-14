import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ClassificationConverter,
  mergeDatasets,
  parseInput,
  buildClcPrefixes,
  buildCclPrefixes,
  normalizeText
} from '../src/converter.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const loadJson = (rel) => JSON.parse(readFileSync(resolve(__dirname, rel), 'utf8'));

const mergedDataset = mergeDatasets(loadJson('../data/mappings.json'), {
  auxTables: loadJson('../data/aux-tables.json'),
  cclUnits: loadJson('../data/ccl-units.json'),
  cclDecimals: loadJson('../data/ccl-decimals.json')
});

const converter = new ClassificationConverter(mergedDataset);

test('parseInput auto-detects CLC, CCL, call numbers, and keywords', () => {
  assert.deepEqual(parseInput('TP311.13/442'), {
    type: 'clc',
    raw: 'TP311.13/442',
    classCode: 'TP311.13',
    suffix: '/442'
  });

  assert.deepEqual(parseInput('857.7 4412:2'), {
    type: 'ccl',
    raw: '857.7 4412:2',
    classCode: '857.7',
    suffix: '4412:2'
  });

  assert.equal(parseInput('ＴＰ３１２').type, 'clc');
  assert.equal(parseInput('３１２．９３２').type, 'ccl');
  assert.equal(parseInput('O4-09').type, 'clc');
  assert.equal(parseInput('Python').type, 'keyword');
  assert.equal(parseInput('AI').type, 'keyword');
  assert.equal(parseInput('人工智能').type, 'keyword');
});

test('prefix builders follow CLC and CCL hierarchies', () => {
  assert.deepEqual(buildClcPrefixes('TP311.13'), [
    'TP311.13', 'TP311.1', 'TP311', 'TP31', 'TP3', 'TP', 'T'
  ]);
  assert.deepEqual(buildCclPrefixes('312.932'), [
    '312.932', '312.93', '312.9', '312', '310', '300'
  ]);
  assert.deepEqual(buildCclPrefixes('858'), ['858', '850', '800']);
});

test('Phase 1: General form subdivisions (strip-zero & keep-zero) work bidirectionally', () => {
  // 330 ends in 0 -> strip zero: 330.9 = 物理學史 -> O4-09
  const physHist = converter.convertCode('330.9');
  assert.equal(physHist.ok, true);
  assert.equal(physHist.matchType, 'synthesized');
  assert.equal(physHist.primary.targetCode, 'O4-09');
  assert.equal(physHist.synthesisSteps.length, 2);

  // 495 ends in non-zero -> keep zero: 495.04 = 會計辭典 -> F23-61
  const acctDict = converter.convertCode('495.04');
  assert.equal(acctDict.ok, true);
  assert.equal(acctDict.matchType, 'synthesized');
  assert.equal(acctDict.primary.targetCode, 'F23-61');

  // Reverse synthesis: O4-09 -> 330.9 (strip zero)
  const revPhys = converter.convertCode('O4-09');
  assert.equal(revPhys.ok, true);
  assert.equal(revPhys.matchType, 'synthesized');
  assert.equal(revPhys.primary.targetCode, '330.9');

  // Reverse synthesis: F23-61 -> 495.04 (keep zero)
  const revAcct = converter.convertCode('F23-61');
  assert.equal(revAcct.ok, true);
  assert.equal(revAcct.matchType, 'synthesized');
  assert.equal(revAcct.primary.targetCode, '495.04');
});

test('Phase 1: Enumerated subdivisions ALWAYS take priority over form synthesis', () => {
  // 312.9 is Computer Science (TP3), NOT 312 + .9 history!
  const cs = converter.convertCode('312.9');
  assert.equal(cs.matchType, 'exact');
  assert.equal(cs.primary.targetCode, 'TP3');

  // 495.4 is Cost/Management Accounting (F234.2), NOT Accounting Dictionary (495.04)!
  const costAcct = converter.convertCode('495.4');
  assert.equal(costAcct.matchType, 'exact');
  assert.equal(costAcct.primary.targetCode, 'F234.2');

  // 820.9 is Chinese Literature History (I209)
  const litHist = converter.convertCode('820.9');
  assert.equal(litHist.matchType, 'exact');
  assert.equal(litHist.primary.targetCode, 'I209');
});

test('Phase 1: Foreign literature genre synthesis works bidirectionally', () => {
  const jpNovel = converter.convertCode('861.5');
  assert.equal(jpNovel.matchType, 'synthesized');
  assert.equal(jpNovel.primary.targetCode, 'I313.4');

  const jpModernNovel = converter.convertCode('861.57 4412');
  assert.equal(jpModernNovel.matchType, 'synthesized');
  assert.equal(jpModernNovel.primary.targetCode, 'I313.45');
  assert.equal(jpModernNovel.primary.callNumberPreview, 'I313.45 4412');

  const usNovel = converter.convertCode('874.5');
  assert.equal(usNovel.matchType, 'synthesized');
  assert.equal(usNovel.primary.targetCode, 'I712.4');

  // Reverse CLC -> CCL
  const revJp = converter.convertCode('I313.45');
  assert.equal(revJp.matchType, 'synthesized');
  assert.equal(revJp.primary.targetCode, '861.57');

  const revUkPoem = converter.convertCode('I561.2');
  assert.equal(revUkPoem.matchType, 'synthesized');
  assert.equal(revUkPoem.primary.targetCode, '873.1');
});

test('Phase 1: Chained World Region + Form synthesis and direct Region synthesis', () => {
  // 520.931 = 520 (教育) + .9 (史與現況) + 31 (日本) -> G531.3
  const jpEdu = converter.convertCode('520.931');
  assert.equal(jpEdu.ok, true);
  assert.equal(jpEdu.matchType, 'synthesized');
  assert.equal(jpEdu.primary.targetCode, 'G531.3');
  assert.equal(jpEdu.synthesisSteps.length, 3);

  // 574.31 = 574 (各國政治) + 31 (日本) -> D731.3
  const jpPol = converter.convertCode('574.31');
  assert.equal(jpPol.ok, true);
  assert.equal(jpPol.matchType, 'synthesized');
  assert.equal(jpPol.primary.targetCode, 'D731.3');

  // 552.52 = 552 (各國經濟) + 52 (美國) -> F171.2
  const usEcon = converter.convertCode('552.52');
  assert.equal(usEcon.ok, true);
  assert.equal(usEcon.matchType, 'synthesized');
  assert.equal(usEcon.primary.targetCode, 'F171.2');
});

test('Phase 1: Legacy CCL edition codes detect and auto-remap to 2007 edition', () => {
  const oldTw = converter.convertCode('673.2');
  assert.equal(oldTw.ok, true);
  assert.ok(oldTw.legacyNotice);
  assert.equal(oldTw.legacyNotice.modernCode, '733');
  assert.equal(oldTw.primary.targetCode, 'K295.8');

  const oldTwTravel = converter.convertCode('673.29');
  assert.equal(oldTwTravel.ok, true);
  assert.equal(oldTwTravel.legacyNotice.modernCode, '733.9');
  assert.equal(oldTwTravel.primary.targetCode, 'K928.9');

  const oldComp = converter.convertCode('471.5');
  assert.equal(oldComp.ok, true);
  assert.equal(oldComp.legacyNotice.modernCode, '312.9');
  assert.equal(oldComp.primary.targetCode, 'TP3');
});

test('Phase 2: Complete CCL 000-999 units-place entries resolve directly', () => {
  assert.equal(converter.convertCode('023').primary.targetCode, 'G254');
  assert.equal(converter.convertCode('091').primary.targetCode, 'B221');
  assert.equal(converter.convertCode('292').primary.targetCode, 'B992');
  assert.equal(converter.convertCode('427').primary.targetCode, 'TS972');
  assert.equal(converter.convertCode('547').primary.targetCode, 'C916');
  assert.equal(converter.convertCode('745').primary.targetCode, 'K546');
  assert.equal(converter.convertCode('992').primary.targetCode, 'G895');

  // Verify every 000..990 ten-class and all 22 CLC main classes resolve
  for (const mc of mergedDataset.clcMainClasses) {
    assert.equal(converter.convertCode(mc.code).ok, true, `CLC ${mc.code} should resolve`);
  }
  for (let n = 0; n <= 990; n += 10) {
    const code = String(n).padStart(3, '0');
    assert.equal(converter.convertCode(code).ok, true, `CCL ${code} should resolve`);
  }
});

test('Phase 3: Deep decimal subdivisions resolve accurately', () => {
  assert.equal(converter.convertCode('733.24').primary.targetCode, 'K295.8');
  assert.equal(converter.convertCode('733.9').primary.targetCode, 'K928.9');
  assert.equal(converter.convertCode('312.835').primary.targetCode, 'TP181');
  assert.equal(converter.convertCode('312.931').primary.targetCode, 'TP311.12');
  assert.equal(converter.convertCode('563.53').primary.targetCode, 'F830.91');
  assert.equal(converter.convertCode('584.4').primary.targetCode, 'D913.9');
  assert.equal(converter.convertCode('427.5').primary.targetCode, 'TS213.2');
  assert.equal(converter.convertCode('964.5').primary.targetCode, 'J524');
});

test('Interactive synthesizePreview calculates zero-stripping accurately', () => {
  const s1 = converter.synthesizePreview('330', 'form', '09');
  assert.equal(s1.cclResult, '330.9');
  assert.equal(s1.clcResult, 'O4-09');
  assert.equal(s1.zeroRule, 'strip');

  const s2 = converter.synthesizePreview('495', 'form', '04');
  assert.equal(s2.cclResult, '495.04');
  assert.equal(s2.clcResult, 'F23-61');
  assert.equal(s2.zeroRule, 'keep');

  const s3 = converter.synthesizePreview('520', 'form', '09', '31');
  assert.equal(s3.cclResult, '520.931');
  assert.equal(s3.clcResult, 'G531.3');
});

test('keyword search, batch conversion, and custom rule overrides work with merged v2 dataset', () => {
  assert.equal(normalizeText('人工智能数据库'), '人工智能數據庫');
  const aiHits = converter.searchByKeyword('深度学习');
  assert.ok(aiHits.some((h) => h.entry.ccl === '312.835'));

  const twHits = converter.searchByKeyword('日治時期');
  assert.ok(twHits.some((h) => h.entry.ccl === '733.24'));

  const batchInput = [
    '分類號,書名',
    '330.9,物理學史',
    '861.57 4412,日本現代推理小說',
    '520.931,日本教育制度史',
    '673.2,舊版台灣史地',
    '312.835,深度學習實戰'
  ].join('\n');
  const { results, stats } = converter.convertBatch(batchInput);
  assert.equal(stats.total, 5);
  assert.equal(stats.exact, 2); // 673.2 -> 733 exact, 312.835 exact
  assert.equal(stats.synthesized, 3); // 330.9, 861.57, 520.931

  const csv = converter.exportBatchToCsv(results);
  assert.ok(csv.includes('規則合成對應'));
  assert.ok(csv.includes('I313.45 4412'));
});
