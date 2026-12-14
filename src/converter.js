/**
 * 中國《中圖法 (CLC)》↔ 台灣《中文圖書分類法 (CCL)》雙向轉換、複分合成與檢索核心引擎 v2.0
 */

const SC_STR =
  '学国语经济计算机软网络数据库艺术历医药农业电动绘画摄乐戏剧设筑环图书馆档体汉韩欧传记类总论编发财会贸销营证险军战宪诉讼逻辑伦气质遗卫护肿儿妇产园渔矿无线铁飞辞鉴杂诗词说视游资讯权钢简湾习实验观测导统处构华东亚苏联罗马宁泽邓义党团劳阶级税货币银闻运声韵鲜积几态内兽装烹饪饮车综丛录译释禅圣兰风养减针宠猫净废臺与为专从关兴决创制务区单变号问启基报场复奖审层岁广应开当户执扩换损断时显条标样检欢汇汤没沟沪满点热爱独现界疗疯监盘码礼离种稳竞笔筹签紧组织终结给续维职脑脸节范获补规觉订认讨让训议讲许访评审识试话询详误请诸读课调谈谋谱贝负贡贪贫购贯责贵贷费赏赖赚赛赞赠赢赵趋跃轨转轮轻载辅辆辈辉输辨达迁过迈还这进远违连迟适选递遥邮邻郑酿钟钥钦钱钻铸链锁错锦键镜长门闭闲间闷闹阁阅队阳阴阵陆陈随隐隶难雾静页顶项顺须顽顾顿颁颂预领颇频题颜额饭饰饱饼驱驳驻驾骑骗骚骤鱼鲁鸟鸣鸭鸿鹅麦黄齐齿龄龙龟';
const TC_STR =
  '學國語經濟計算機軟網絡數據庫藝術歷醫藥農業電動繪畫攝樂戲劇設築環圖書館檔體漢韓歐傳記類總論編發財會貿銷營證險軍戰憲訴訟邏輯倫氣質遺衛護腫兒婦產園漁礦無線鐵飛辭鑑雜詩詞說視遊資訊權鋼簡灣習實驗觀測導統處構華東亞蘇聯羅馬寧澤鄧義黨團勞階級稅貨幣銀聞運聲韻鮮積幾態內獸裝烹飪飲車綜叢錄譯釋禪聖蘭風養減針寵貓淨廢台與為專從關興決創製務區單變號問啟基報場複獎審層歲廣應開當戶執擴換損斷時顯條標樣檢歡匯湯沒溝滬滿點熱愛獨現界療瘋監盤碼禮離種穩競筆籌簽緊組織終結給續維職腦臉節範獲補規覺訂認討讓訓議講許訪評審識試話詢詳誤請諸讀課調談謀譜貝負貢貪貧購貫責貴貸費賞賴賺賽讚贈贏趙趨躍軌轉輪輕載輔輛輩輝輸辨達遷過邁還這進遠違連遲適選遞遙郵鄰鄭釀鐘鑰欽錢鑽鑄鏈鎖錯錦鍵鏡長門閉閒間悶鬧閣閱隊陽陰陣陸陳隨隱隸難霧靜頁頂項順須頑顧頓頒頌預領頗頻題顏額飯飾飽餅驅駁駐駕騎騙騷驟魚魯鳥鳴鴨鴻鵝麥黃齊齒齡龍龜';

const SC_TO_TC_MAP = {};
for (let i = 0; i < SC_STR.length; i++) {
  SC_TO_TC_MAP[SC_STR[i]] = TC_STR[i];
}

const VALID_CLC_LETTERS = new Set([
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'X', 'Z'
]);

/**
 * 合併基礎對照表、CCL 個位數主表、CCL 小數細目與複分規則表為統一資料集
 */
export function mergeDatasets(baseDataset, { auxTables = null, cclUnits = null, cclDecimals = null } = {}) {
  const byCcl = new Map();
  const extraClcEntries = [];

  // 1. 先載入 CCL 個位數主表（帶有最準確的 formZero 與 aux 複分設定）
  for (const u of cclUnits?.units || []) {
    const ccl = normalizeCode(u.ccl);
    const clc = normalizeCode(u.clc);
    byCcl.set(ccl, {
      id: `unit-${ccl}`,
      clc,
      clcName: u.clcName,
      ccl,
      cclName: u.cclName,
      altClc: u.altClc || [],
      altCcl: u.altCcl || [],
      keywords: [...(u.keywords || [])],
      relation: u.relation || 'exact',
      note: u.note || '',
      formZero: u.formZero || (ccl.endsWith('0') ? 'strip' : 'keep'),
      aux: u.aux || [],
      layer: 'unit'
    });
  }

  // 2. 載入 CCL 高頻小數點細目
  for (const d of cclDecimals?.decimals || []) {
    const ccl = normalizeCode(d.ccl);
    const clc = normalizeCode(d.clc);
    byCcl.set(ccl, {
      id: `dec-${ccl}`,
      clc,
      clcName: d.clcName,
      ccl,
      cclName: d.cclName,
      altClc: d.altClc || [],
      altCcl: d.altCcl || [],
      keywords: [...(d.keywords || [])],
      relation: d.relation || 'exact',
      note: d.note || '',
      formZero: d.formZero || 'keep',
      aux: d.aux || [],
      layer: 'decimal'
    });
  }

  // 3. 合併基礎對照表（保留中圖法主類、一對多備選與編目說明）
  for (const e of baseDataset?.entries || []) {
    const ccl = normalizeCode(e.ccl);
    const clc = normalizeCode(e.clc);
    const existing = byCcl.get(ccl);

    if (existing && existing.clc === clc) {
      // 同對照條目：合併關鍵字、備選類目與編目說明
      existing.keywords = [...new Set([...(existing.keywords || []), ...(e.keywords || [])])];
      existing.altClc = [...new Set([...(existing.altClc || []), ...(e.altClc || [])])];
      existing.altCcl = [...new Set([...(existing.altCcl || []), ...(e.altCcl || [])])];
      if (!existing.note && e.note) existing.note = e.note;
      if (e.relation && e.relation !== 'exact') existing.relation = e.relation;
    } else if (!existing) {
      byCcl.set(ccl, {
        ...e,
        clc,
        ccl,
        formZero: e.formZero || (ccl.length === 3 && ccl.endsWith('0') ? 'strip' : 'keep'),
        aux: e.aux || [],
        layer: 'base'
      });
    } else {
      // 中圖法主號不同（例如多對一或大類對照），額外保留供中圖法端查詢
      extraClcEntries.push({
        ...e,
        clc,
        ccl,
        formZero: existing.formZero,
        aux: existing.aux,
        layer: 'base'
      });
    }
  }

  return {
    meta: {
      ...(baseDataset?.meta || {}),
      version: '2.0.0'
    },
    clcMainClasses: baseDataset?.clcMainClasses || [],
    cclMainClasses: baseDataset?.cclMainClasses || [],
    synonyms: baseDataset?.synonyms || [],
    auxTables: auxTables || baseDataset?.auxTables || null,
    entries: [...byCcl.values(), ...extraClcEntries]
  };
}

/**
 * 將簡體中文字元正規化為繁體並轉小寫，便於兩岸用語統一檢索
 */
export function normalizeText(str) {
  if (!str) return '';
  let out = '';
  const trimmed = String(str).trim().toLowerCase();
  for (const ch of trimmed) {
    out += SC_TO_TC_MAP[ch] || ch;
  }
  return out;
}

/**
 * 清理分類號格式（全形轉半形、去空白、統一大寫）
 */
export function normalizeCode(raw) {
  if (!raw) return '';
  return String(raw)
    .trim()
    .replace(/[Ａ-Ｚａ-ｚ０-９．／－：]/g, (c) =>
      String.fromCharCode(c.charCodeAt(0) - 0xfee0)
    )
    .toUpperCase();
}

/**
 * 解析使用者輸入，辨識為中圖法 (clc)、台灣中文圖書分類法 (ccl) 或主題關鍵字 (keyword)
 * 同時分離索書號後段的著者號 / 種次號 / 冊次號
 */
export function parseInput(rawInput, forcedMode = 'auto') {
  const cleaned = normalizeCode(rawInput);
  if (!cleaned) {
    return { type: 'empty', raw: rawInput, classCode: '', suffix: '' };
  }

  const splitMatch = cleaned.match(/^([^\s/]+)((?:\s+|\/).+)$/);
  const head = splitMatch ? splitMatch[1] : cleaned;
  const suffix = splitMatch ? splitMatch[2].trim() : '';

  const isCclPattern = /^\d{3}(?:\.\d+)?$/.test(head);
  const isClcPattern =
    /^[A-Z](?:[A-Z])?(?:\d+(?:\.\d+)*)?(?:-[A-Z0-9]+)?(?:[A-Z]{1,3}\d*)?$/.test(head) &&
    VALID_CLC_LETTERS.has(head[0]) &&
    (forcedMode === 'clc' ||
      /\d/.test(head) ||
      head.length === 1 ||
      (head[0] === 'T' && head.length === 2 && /^[BDFGHJKLMNPQSTUV]$/.test(head[1])));

  if (forcedMode === 'clc') {
    return { type: isClcPattern ? 'clc' : 'invalid', raw: rawInput, classCode: head, suffix };
  }
  if (forcedMode === 'ccl') {
    return { type: isCclPattern ? 'ccl' : 'invalid', raw: rawInput, classCode: head, suffix };
  }
  if (forcedMode === 'keyword') {
    return { type: 'keyword', raw: rawInput, classCode: '', suffix: '' };
  }

  if (isCclPattern) return { type: 'ccl', raw: rawInput, classCode: head, suffix };
  if (isClcPattern) return { type: 'clc', raw: rawInput, classCode: head, suffix };
  return { type: 'keyword', raw: rawInput, classCode: '', suffix: '' };
}

/**
 * 產生中圖法 (CLC) 由細到粗的階層前綴列表
 */
export function buildClcPrefixes(code) {
  const norm = normalizeCode(code);
  if (!norm) return [];
  const prefixes = [];
  let current = norm;
  while (current.length > 0) {
    if (!current.endsWith('.') && !current.endsWith('-')) {
      prefixes.push(current);
    }
    current = current.slice(0, -1);
  }
  return [...new Set(prefixes)];
}

/**
 * 產生台灣中文圖書分類法 (CCL) 由細到粗的階層前綴列表
 */
export function buildCclPrefixes(code) {
  const norm = normalizeCode(code);
  if (!norm) return [];
  const prefixes = [];
  let current = norm;
  while (current.length >= 3) {
    if (!current.endsWith('.')) {
      prefixes.push(current);
    }
    if (current.length === 3) break;
    current = current.slice(0, -1);
  }
  if (norm.length >= 3) {
    const base3 = norm.slice(0, 3);
    const tens = base3.slice(0, 2) + '0';
    const hundreds = base3.slice(0, 1) + '00';
    if (!prefixes.includes(tens)) prefixes.push(tens);
    if (!prefixes.includes(hundreds)) prefixes.push(hundreds);
  }
  return [...new Set(prefixes)];
}

/**
 * 依中圖法格式在數字第 3 位後插入小數點（如 D7 + 313 -> D731.3）
 */
function formatClcGeographic(clcBase, regionCode) {
  const m = clcBase.match(/^([A-Z]+)(\d*)$/);
  if (!m) return `${clcBase}${regionCode}`;
  const letters = m[1];
  const digits = m[2] + regionCode;
  if (digits.length <= 3) return `${letters}${digits}`;
  return `${letters}${digits.slice(0, 3)}.${digits.slice(3)}`;
}

function buildSynonymLookup(synonyms = []) {
  const map = new Map();
  for (const group of synonyms) {
    const normGroup = [...new Set(group.map((term) => normalizeText(term)).filter(Boolean))];
    for (const term of normGroup) {
      const existing = map.get(term) || new Set();
      for (const peer of normGroup) existing.add(peer);
      map.set(term, existing);
    }
  }
  return map;
}

/**
 * 轉換引擎類別（支援主表轉換、複分規則拆解合成、舊版號提醒、關鍵字檢索與批次處理）
 */
export class ClassificationConverter {
  constructor(dataset, customEntries = []) {
    this.meta = dataset.meta || {};
    this.clcMainClasses = dataset.clcMainClasses || [];
    this.cclMainClasses = dataset.cclMainClasses || [];
    this.synonyms = dataset.synonyms || [];
    this.auxTables = dataset.auxTables || {
      formSubdivisions: [],
      literatureGenres: [],
      worldRegions: [],
      chinaPeriods: [],
      legacyCclMap: []
    };
    this.synonymMap = buildSynonymLookup(this.synonyms);
    this.builtInEntries = (dataset.entries || []).map((e) => ({
      ...e,
      clc: normalizeCode(e.clc),
      ccl: normalizeCode(e.ccl),
      altClc: (e.altClc || []).map(normalizeCode),
      altCcl: (e.altCcl || []).map(normalizeCode),
      keywords: e.keywords || [],
      formZero: e.formZero || (normalizeCode(e.ccl).length === 3 && normalizeCode(e.ccl).endsWith('0') ? 'strip' : 'keep'),
      aux: e.aux || [],
      isCustom: false
    }));
    this.customEntries = [];
    this.setCustomEntries(customEntries);
  }

  setCustomEntries(customEntries = []) {
    this.customEntries = customEntries
      .filter((e) => e && e.clc && e.ccl)
      .map((e, idx) => ({
        id: e.id || `custom-${idx + 1}`,
        clc: normalizeCode(e.clc),
        clcName: String(e.clcName || '').trim() || normalizeCode(e.clc),
        ccl: normalizeCode(e.ccl),
        cclName: String(e.cclName || '').trim() || normalizeCode(e.ccl),
        altClc: (e.altClc || []).map(normalizeCode).filter(Boolean),
        altCcl: (e.altCcl || []).map(normalizeCode).filter(Boolean),
        keywords: Array.isArray(e.keywords)
          ? e.keywords
          : String(e.keywords || '')
              .split(/[,，、;\s]+/)
              .map((s) => s.trim())
              .filter(Boolean),
        relation: e.relation || 'exact',
        note: String(e.note || '').trim(),
        formZero: e.formZero || 'keep',
        aux: e.aux || [],
        isCustom: true
      }));
    this._rebuildIndexes();
  }

  getAllEntries() {
    return [...this.customEntries, ...this.builtInEntries];
  }

  _rebuildIndexes() {
    this.clcIndex = new Map();
    this.cclIndex = new Map();
    this.clcAltIndex = new Map();
    this.cclAltIndex = new Map();

    for (const entry of this.getAllEntries()) {
      if (!this.clcIndex.has(entry.clc)) this.clcIndex.set(entry.clc, []);
      this.clcIndex.get(entry.clc).push(entry);

      if (!this.cclIndex.has(entry.ccl)) this.cclIndex.set(entry.ccl, []);
      this.cclIndex.get(entry.ccl).push(entry);

      for (const alt of entry.altClc) {
        if (!this.clcAltIndex.has(alt)) this.clcAltIndex.set(alt, []);
        this.clcAltIndex.get(alt).push(entry);
      }
      for (const alt of entry.altCcl) {
        if (!this.cclAltIndex.has(alt)) this.cclAltIndex.set(alt, []);
        this.cclAltIndex.get(alt).push(entry);
      }
    }
  }

  /**
   * 檢查是否為台灣舊版分類號（例如賴永祥舊版 673.2 -> 2007年版 733）
   */
  checkLegacyCcl(code) {
    const map = [...(this.auxTables.legacyCclMap || [])].sort(
      (a, b) => b.legacy.length - a.legacy.length
    );
    for (const item of map) {
      if (code === item.legacy || code.startsWith(item.legacy)) {
        const rest = code.slice(item.legacy.length);
        // 避免誤中完全不同的數字（例如 673.20 仍屬 673.2）
        const modernCode = rest ? `${item.modern}${rest}` : item.modern;
        return {
          legacyCode: code,
          matchedLegacy: item.legacy,
          modernCode,
          note: item.note
        };
      }
    }
    return null;
  }

  /**
   * 嘗試以複分規則拆解並合成目標分類號（CCL -> CLC）
   */
  _trySynthesizeCclToClc(code, suffix) {
    const dotIdx = code.indexOf('.');
    if (dotIdx === -1) return null;

    const baseCode = code.slice(0, dotIdx);
    const decTail = code.slice(dotIdx + 1);
    if (!decTail) return null;

    const baseHits = this.cclIndex.get(baseCode);
    if (!baseHits || baseHits.length === 0) return null;
    // 優先取帶複分設定的主表條目
    const baseEntry =
      baseHits.find((e) => e.layer === 'unit' || (e.aux && e.aux.length > 0)) || baseHits[0];

    const wrapSuffix = (target) =>
      suffix ? `${target}${suffix.startsWith('/') ? suffix : ' ' + suffix}` : target;

    // 規則 1：各國文學文體複分（861–889）
    if (baseEntry.aux.includes('litGenre')) {
      const genres = [...(this.auxTables.literatureGenres || [])].sort(
        (a, b) => b.cclSuffix.length - a.cclSuffix.length
      );
      for (const g of genres) {
        if (decTail === g.cclSuffix || decTail.startsWith(g.cclSuffix)) {
          const extra = decTail.slice(g.cclSuffix.length);
          const targetCode = `${baseEntry.clc}${g.clcSuffix}`;
          const targetName = `${baseEntry.clcName.replace(/文學$/, '')}${g.clcName}`;
          const sourceName = `${baseEntry.cclName.replace(/文學$/, '')}${g.name}`;
          return {
            matchedPrefix: baseCode,
            unmatchedTail: extra,
            synthesisSteps: [
              { role: 'base', source: baseCode, label: baseEntry.cclName, target: baseEntry.clc, targetLabel: baseEntry.clcName },
              { role: 'aux', table: '各國文學文體複分表', source: `.${g.cclSuffix}`, label: g.name, target: g.clcSuffix, targetLabel: g.clcName }
            ],
            candidate: {
              targetCode,
              targetName,
              sourceCode: code,
              sourceName,
              relation: 'synthesized',
              note: `依台灣「各國文學複分表」拆解：${baseCode}（${baseEntry.cclName}）＋ .${g.cclSuffix}（${g.name}）→ 中圖法 ${targetCode}（${targetName}）。`,
              altTargets: [],
              keywords: baseEntry.keywords || [],
              isCustom: false,
              viaAlt: false,
              callNumberPreview: wrapSuffix(targetCode)
            }
          };
        }
      }
    }

    // 規則 2：直接世界分國複分（如 574.31 日本政治、552.52 美國經濟、583.31 日本法律）
    if (baseEntry.aux.includes('region')) {
      const regions = [...(this.auxTables.worldRegions || [])].sort(
        (a, b) => b.cclCode.length - a.cclCode.length
      );
      for (const reg of regions) {
        if (decTail === reg.cclCode || decTail.startsWith(reg.cclCode)) {
          const extra = decTail.slice(reg.cclCode.length);
          const targetCode = formatClcGeographic(baseEntry.clc, reg.clcCode);
          const targetName = `${reg.clcName} — ${baseEntry.clcName}`;
          const sourceName = `${reg.name}${baseEntry.cclName.replace(/^各國/, '')}`;
          return {
            matchedPrefix: baseCode,
            unmatchedTail: extra,
            synthesisSteps: [
              { role: 'base', source: baseCode, label: baseEntry.cclName, target: baseEntry.clc, targetLabel: baseEntry.clcName },
              { role: 'aux', table: '世界分國表（表 5）', source: `.${reg.cclCode}`, label: reg.name, target: reg.clcCode, targetLabel: reg.clcName }
            ],
            candidate: {
              targetCode,
              targetName,
              sourceCode: code,
              sourceName,
              relation: 'synthesized',
              note: `依「世界分國表」區域複分合成：${baseCode}（${baseEntry.cclName}）＋ ${reg.cclCode}（${reg.name}）→ 中圖法 ${targetCode}。`,
              altTargets: [],
              keywords: baseEntry.keywords || [],
              isCustom: false,
              viaAlt: false,
              callNumberPreview: wrapSuffix(targetCode)
            }
          };
        }
      }
    }

    // 規則 3：中國時代表複分（如 851.3 隋唐詩）
    if (baseEntry.aux.includes('period')) {
      const periods = this.auxTables.chinaPeriods || [];
      for (const per of periods) {
        if (decTail === per.cclCode) {
          const targetCode = formatClcGeographic(baseEntry.clc, per.clcCode);
          const targetName = `${baseEntry.clcName}（${per.clcName}）`;
          const sourceName = `${per.name}${baseEntry.cclName}`;
          return {
            matchedPrefix: baseCode,
            unmatchedTail: '',
            synthesisSteps: [
              { role: 'base', source: baseCode, label: baseEntry.cclName, target: baseEntry.clc, targetLabel: baseEntry.clcName },
              { role: 'aux', table: '中國時代表（表 2）', source: `.${per.cclCode}`, label: per.name, target: per.clcCode, targetLabel: per.clcName }
            ],
            candidate: {
              targetCode,
              targetName,
              sourceCode: code,
              sourceName,
              relation: 'synthesized',
              note: `依「中國時代表」斷代複分合成：${baseCode} ＋ .${per.cclCode}（${per.name}）。`,
              altTargets: [],
              keywords: baseEntry.keywords || [],
              isCustom: false,
              viaAlt: false,
              callNumberPreview: wrapSuffix(targetCode)
            }
          };
        }
      }
    }

    // 規則 4：總論複分表（表 1，支援去零/保留零/雙零，以及 .09/.9 後串接世界分國表）
    const formRule = baseEntry.formZero || 'keep';
    if (formRule !== 'none') {
      const forms = this.auxTables.formSubdivisions || [];
      for (const f of forms) {
        let matchedFormPrefix = null;
        let zeroRuleDesc = '';

        if (formRule === 'strip') {
          if (decTail.startsWith(f.cclStrip)) {
            matchedFormPrefix = f.cclStrip;
            zeroRuleDesc = '去零規則';
          } else if (decTail.startsWith(f.cclCode)) {
            matchedFormPrefix = f.cclCode;
            zeroRuleDesc = '完整碼';
          }
        } else if (formRule === 'keep') {
          if (decTail.startsWith(f.cclCode)) {
            matchedFormPrefix = f.cclCode;
            zeroRuleDesc = '保留零規則';
          }
        } else if (formRule === 'double') {
          const dbl = `0${f.cclCode}`;
          if (decTail.startsWith(dbl)) {
            matchedFormPrefix = dbl;
            zeroRuleDesc = '雙零規則';
          }
        }

        if (!matchedFormPrefix) continue;

        const restAfterForm = decTail.slice(matchedFormPrefix.length);

        // 若為 .09/.9（歷史與現況）且後方有地區碼，嘗試串接「世界分國表」
        if (restAfterForm && f.supportsRegion) {
          const regions = [...(this.auxTables.worldRegions || [])].sort(
            (a, b) => b.cclCode.length - a.cclCode.length
          );
          const reg = regions.find(
            (r) => restAfterForm === r.cclCode || restAfterForm.startsWith(r.cclCode)
          );
          if (reg) {
            const extra = restAfterForm.slice(reg.cclCode.length);
            const targetCode = `${baseEntry.clc}${f.clcCode}`;
            // 特殊高頻例：教育 520.9 + 分國 -> 中圖法各國教育 G5 + 地區碼
            const regionSpecCode =
              baseCode === '520'
                ? formatClcGeographic('G5', reg.clcCode)
                : formatClcGeographic(baseEntry.clc, reg.clcCode);
            const primaryTarget = baseCode === '520' ? regionSpecCode : targetCode;
            const targetName = `${reg.clcName}${baseEntry.clcName}（${f.clcName}）`;
            const sourceName = `${reg.name}${baseEntry.cclName.replace(/總論$/, '')}（${f.name}）`;

            return {
              matchedPrefix: baseCode,
              unmatchedTail: extra,
              synthesisSteps: [
                { role: 'base', source: baseCode, label: baseEntry.cclName, target: baseEntry.clc, targetLabel: baseEntry.clcName },
                { role: 'aux', table: `總論複分表（${zeroRuleDesc}）`, source: `.${matchedFormPrefix}`, label: f.name, target: f.clcCode, targetLabel: f.clcName },
                { role: 'aux', table: '世界分國表（表 5）', source: reg.cclCode, label: reg.name, target: reg.clcCode, targetLabel: reg.clcName }
              ],
              candidate: {
                targetCode: primaryTarget,
                targetName,
                sourceCode: code,
                sourceName,
                relation: 'synthesized',
                note: `串接複分拆解：${baseCode}（${baseEntry.cclName}）＋ 總論複分 .${matchedFormPrefix}（${f.name}）＋ 世界分國 ${reg.cclCode}（${reg.name}）。中圖法可歸 ${primaryTarget}${primaryTarget !== targetCode ? ` 或 ${targetCode}` : ''}。`,
                altTargets: primaryTarget !== targetCode ? [targetCode] : [],
                keywords: baseEntry.keywords || [],
                isCustom: false,
                viaAlt: false,
                callNumberPreview: wrapSuffix(primaryTarget)
              }
            };
          }
        }

        // 純總論複分（無多餘尾碼）
        if (!restAfterForm) {
          const targetCode = `${baseEntry.clc}${f.clcCode}`;
          const targetName = `${baseEntry.clcName}：${f.clcName}`;
          const sourceName = `${baseEntry.cclName.replace(/總論$/, '')}：${f.name}`;
          return {
            matchedPrefix: baseCode,
            unmatchedTail: '',
            synthesisSteps: [
              { role: 'base', source: baseCode, label: baseEntry.cclName, target: baseEntry.clc, targetLabel: baseEntry.clcName },
              { role: 'aux', table: `總論複分表（${zeroRuleDesc}）`, source: `.${matchedFormPrefix}`, label: f.name, target: f.clcCode, targetLabel: f.clcName }
            ],
            candidate: {
              targetCode,
              targetName,
              sourceCode: code,
              sourceName,
              relation: 'synthesized',
              note: `依「總論複分表（${zeroRuleDesc}）」自動合成：${baseCode}（${baseEntry.cclName}）＋ .${matchedFormPrefix}（${f.name}）→ 中圖法 ${targetCode}（${f.clcName}）。`,
              altTargets: (f.altClc || []).map((a) => `${baseEntry.clc}${a}`),
              keywords: baseEntry.keywords || [],
              isCustom: false,
              viaAlt: false,
              callNumberPreview: wrapSuffix(targetCode)
            }
          };
        }
      }
    }

    return null;
  }

  /**
   * 嘗試以複分規則反向拆解並合成台灣分類號（CLC -> CCL）
   */
  _trySynthesizeClcToCcl(code, suffix) {
    const wrapSuffix = (target) =>
      suffix ? `${target}${suffix.startsWith('/') ? suffix : ' ' + suffix}` : target;

    // 情況 1：中圖法總論複分號（含連字號，例如 O4-09、F23-61、G4-53）
    const dashIdx = code.indexOf('-');
    if (dashIdx > 0) {
      const clcBase = code.slice(0, dashIdx);
      const clcAux = code.slice(dashIdx); // e.g. '-09', '-61'
      const baseHits = this.clcIndex.get(clcBase);
      if (baseHits && baseHits.length > 0) {
        const baseEntry = baseHits[0];
        const forms = this.auxTables.formSubdivisions || [];
        const form = forms.find(
          (f) => f.clcCode === clcAux || (f.altClc || []).includes(clcAux)
        );
        if (form) {
          const cclBase = baseEntry.ccl;
          const zeroRule = baseEntry.formZero || (cclBase.length === 3 && cclBase.endsWith('0') ? 'strip' : 'keep');
          const cclAuxPart =
            zeroRule === 'strip'
              ? form.cclStrip
              : zeroRule === 'double'
                ? `0${form.cclCode}`
                : form.cclCode;
          const targetCode = cclBase.includes('.')
            ? `${cclBase}${cclAuxPart}`
            : `${cclBase}.${cclAuxPart}`;
          const zeroDesc =
            zeroRule === 'strip' ? '去零規則' : zeroRule === 'double' ? '雙零規則' : '保留零規則';

          return {
            matchedPrefix: clcBase,
            unmatchedTail: '',
            synthesisSteps: [
              { role: 'base', source: clcBase, label: baseEntry.clcName, target: cclBase, targetLabel: baseEntry.cclName },
              { role: 'aux', table: `中圖法總論複分 → 台灣總論複分（${zeroDesc}）`, source: clcAux, label: form.clcName, target: `.${cclAuxPart}`, targetLabel: form.name }
            ],
            candidate: {
              targetCode,
              targetName: `${baseEntry.cclName.replace(/總論$/, '')}：${form.name}`,
              sourceCode: code,
              sourceName: `${baseEntry.clcName}：${form.clcName}`,
              relation: 'synthesized',
              note: `反向複分合成：中圖法 ${clcBase}（${baseEntry.clcName}）＋ 總論複分 ${clcAux}（${form.clcName}），套用台灣「${zeroDesc}」合成為 ${targetCode}。`,
              altTargets: [],
              keywords: baseEntry.keywords || [],
              isCustom: false,
              viaAlt: false,
              callNumberPreview: wrapSuffix(targetCode)
            }
          };
        }
      }
    }

    // 情況 2：中圖法外國文學文體複分（如 I313.4 日本小說、I313.45 日本當代小說、I561.2 英國詩）
    const dotIdx = code.indexOf('.');
    if (dotIdx > 0 && code.startsWith('I')) {
      const clcBase = code.slice(0, dotIdx);
      const clcTail = code.slice(dotIdx); // e.g. '.45'
      const baseHits = this.clcIndex.get(clcBase);
      if (baseHits && baseHits.length > 0) {
        const baseEntry = baseHits.find((e) => e.aux && e.aux.includes('litGenre')) || baseHits[0];
        if (baseEntry.aux && baseEntry.aux.includes('litGenre')) {
          const genres = [...(this.auxTables.literatureGenres || [])].sort(
            (a, b) => b.clcSuffix.length - a.clcSuffix.length
          );
          for (const g of genres) {
            if (clcTail === g.clcSuffix) {
              const targetCode = `${baseEntry.ccl}.${g.cclSuffix}`;
              const targetName = `${baseEntry.cclName.replace(/文學$/, '')}${g.name}`;
              return {
                matchedPrefix: clcBase,
                unmatchedTail: '',
                synthesisSteps: [
                  { role: 'base', source: clcBase, label: baseEntry.clcName, target: baseEntry.ccl, targetLabel: baseEntry.cclName },
                  { role: 'aux', table: '各國文學文體複分表', source: g.clcSuffix, label: g.clcName, target: `.${g.cclSuffix}`, targetLabel: g.name }
                ],
                candidate: {
                  targetCode,
                  targetName,
                  sourceCode: code,
                  sourceName: `${baseEntry.clcName.replace(/文學$/, '')}${g.clcName}`,
                  relation: 'synthesized',
                  note: `依各國文學文體複分反向合成：${clcBase}（${baseEntry.clcName}）＋ ${g.clcSuffix}（${g.clcName}）→ 台灣 ${targetCode}（${targetName}）。`,
                  altTargets: [],
                  keywords: baseEntry.keywords || [],
                  isCustom: false,
                  viaAlt: false,
                  callNumberPreview: wrapSuffix(targetCode)
                }
              };
            }
          }
        }
      }
    }

    return null;
  }

  /**
   * 複分合成試算器：由主類號與所選複分項目直接預覽台灣 CCL 與中國 CLC 合成結果
   */
  synthesizePreview(cclBaseCode, auxType, auxCode, regionCode = '') {
    const base = normalizeCode(cclBaseCode);
    const hits = this.cclIndex.get(base);
    if (!hits || !hits.length) return null;
    const entry = hits.find((e) => e.layer === 'unit') || hits[0];

    if (auxType === 'form') {
      const f = (this.auxTables.formSubdivisions || []).find((x) => x.cclCode === auxCode);
      if (!f) return null;
      const zeroRule = entry.formZero || (base.endsWith('0') ? 'strip' : 'keep');
      const cclPart = zeroRule === 'strip' ? f.cclStrip : zeroRule === 'double' ? `0${f.cclCode}` : f.cclCode;
      let cclResult = `${base}.${cclPart}`;
      let clcResult = `${entry.clc}${f.clcCode}`;
      let desc = `${entry.cclName.replace(/總論$/, '')}：${f.name}`;
      if (f.supportsRegion && regionCode) {
        const reg = (this.auxTables.worldRegions || []).find((r) => r.cclCode === regionCode);
        if (reg) {
          cclResult += reg.cclCode;
          clcResult = base === '520' ? formatClcGeographic('G5', reg.clcCode) : `${entry.clc}${f.clcCode}（${reg.clcName}）`;
          desc = `${reg.name}${entry.cclName.replace(/總論$/, '')}（${f.name}）`;
        }
      }
      return { cclResult, clcResult, desc, zeroRule };
    }

    if (auxType === 'litGenre') {
      const g = (this.auxTables.literatureGenres || []).find((x) => x.cclSuffix === auxCode);
      if (!g) return null;
      return {
        cclResult: `${base}.${g.cclSuffix}`,
        clcResult: `${entry.clc}${g.clcSuffix}`,
        desc: `${entry.cclName.replace(/文學$/, '')}${g.name}`,
        zeroRule: 'direct'
      };
    }

    if (auxType === 'region') {
      const r = (this.auxTables.worldRegions || []).find((x) => x.cclCode === auxCode);
      if (!r) return null;
      return {
        cclResult: `${base}.${r.cclCode}`,
        clcResult: formatClcGeographic(entry.clc, r.clcCode),
        desc: `${r.name}${entry.cclName.replace(/^各國/, '')}`,
        zeroRule: 'direct'
      };
    }

    return null;
  }

  /**
   * 建立單筆分類號對應的階層麵包屑路徑
   */
  getHierarchy(code, system) {
    const prefixes = system === 'clc' ? buildClcPrefixes(code) : buildCclPrefixes(code);
    const index = system === 'clc' ? this.clcIndex : this.cclIndex;
    const trail = [];
    for (const prefix of [...prefixes].reverse()) {
      const hits = index.get(prefix);
      if (hits && hits.length > 0) {
        trail.push({
          code: prefix,
          name: system === 'clc' ? hits[0].clcName : hits[0].cclName
        });
      }
    }
    return trail;
  }

  /**
   * 執行分類號轉換（優先順序：自訂精確 -> 舊版號轉譯 -> 主表固有細目精確 -> 複分規則合成 -> 最長前綴回退）
   */
  convertCode(rawInput, forcedDirection = 'auto') {
    const forcedMode =
      forcedDirection === 'clc-to-ccl'
        ? 'clc'
        : forcedDirection === 'ccl-to-clc'
          ? 'ccl'
          : 'auto';
    const parsed = parseInput(rawInput, forcedMode);

    if (parsed.type === 'empty' || parsed.type === 'invalid' || parsed.type === 'keyword') {
      return {
        ok: false,
        input: rawInput,
        parsed,
        direction: forcedDirection,
        matchType: 'none',
        candidates: [],
        primary: null,
        hierarchy: [],
        synthesisSteps: [],
        legacyNotice: null
      };
    }

    const fromSystem = parsed.type;
    const direction = fromSystem === 'clc' ? 'clc-to-ccl' : 'ccl-to-clc';
    let code = parsed.classCode;
    let legacyNotice = null;

    // 檢查舊版 CCL 號碼並自動轉為 2007 新版號解析
    if (fromSystem === 'ccl') {
      const legacy = this.checkLegacyCcl(code);
      if (legacy) {
        legacyNotice = legacy;
        code = legacy.modernCode;
      }
    }

    const prefixes = fromSystem === 'clc' ? buildClcPrefixes(code) : buildCclPrefixes(code);
    const primaryIndex = fromSystem === 'clc' ? this.clcIndex : this.cclIndex;
    const altIndex = fromSystem === 'clc' ? this.clcAltIndex : this.cclAltIndex;

    // 步驟 1 & 2：精確匹配（自訂規則優先於內建固有細目）
    const exactPrimary = primaryIndex.get(code) || [];
    const exactAlt = altIndex.get(code) || [];
    if (exactPrimary.length > 0 || exactAlt.length > 0) {
      return this._formatMatchedResult({
        rawInput,
        parsed,
        resolvedCode: code,
        direction,
        fromSystem,
        matchType: 'exact',
        matchedPrefix: code,
        unmatchedTail: '',
        matchedEntries: this._dedupeEntries(exactPrimary, exactAlt),
        synthesisSteps: [],
        legacyNotice
      });
    }

    // 步驟 3：複分規則拆解與動態合成
    const synth =
      fromSystem === 'ccl'
        ? this._trySynthesizeCclToClc(code, parsed.suffix)
        : this._trySynthesizeClcToCcl(code, parsed.suffix);

    if (synth) {
      const candidates = [synth.candidate];
      for (const altT of synth.candidate.altTargets || []) {
        candidates.push({
          ...synth.candidate,
          targetCode: altT,
          relation: 'alternative',
          viaAlt: true,
          callNumberPreview: parsed.suffix
            ? `${altT}${parsed.suffix.startsWith('/') ? parsed.suffix : ' ' + parsed.suffix}`
            : altT
        });
      }
      return {
        ok: true,
        input: rawInput,
        parsed,
        resolvedCode: code,
        direction,
        fromSystem,
        toSystem: fromSystem === 'clc' ? 'ccl' : 'clc',
        matchType: 'synthesized',
        matchedPrefix: synth.matchedPrefix,
        unmatchedTail: synth.unmatchedTail,
        primary: candidates[0],
        candidates,
        hierarchy: this.getHierarchy(code, fromSystem),
        synthesisSteps: synth.synthesisSteps,
        legacyNotice
      };
    }

    // 步驟 4：最長前綴 / 大類回退匹配
    for (let i = 1; i < prefixes.length; i++) {
      const prefix = prefixes[i];
      const pHits = primaryIndex.get(prefix) || [];
      const aHits = altIndex.get(prefix) || [];
      if (pHits.length > 0 || aHits.length > 0) {
        const matchType =
          (fromSystem === 'clc' && prefix.length === 1) ||
          (fromSystem === 'ccl' && prefix.endsWith('00'))
            ? 'main-class'
            : 'prefix';
        const unmatchedTail = code.startsWith(prefix)
          ? code.slice(prefix.length).replace(/^\./, '')
          : '';
        return this._formatMatchedResult({
          rawInput,
          parsed,
          resolvedCode: code,
          direction,
          fromSystem,
          matchType,
          matchedPrefix: prefix,
          unmatchedTail,
          matchedEntries: this._dedupeEntries(pHits, aHits),
          synthesisSteps: [],
          legacyNotice
        });
      }
    }

    return {
      ok: false,
      input: rawInput,
      parsed,
      resolvedCode: code,
      direction,
      fromSystem,
      toSystem: fromSystem === 'clc' ? 'ccl' : 'clc',
      matchType: 'none',
      matchedPrefix: '',
      unmatchedTail: '',
      primary: null,
      candidates: [],
      hierarchy: [],
      synthesisSteps: [],
      legacyNotice
    };
  }

  _dedupeEntries(exactPrimary, exactAlt) {
    const out = [];
    const seen = new Set();
    for (const item of [...exactPrimary, ...exactAlt]) {
      const key = `${item.clc}->${item.ccl}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push({ entry: item, viaAlt: !exactPrimary.includes(item) });
      }
    }
    return out;
  }

  _formatMatchedResult({
    rawInput,
    parsed,
    resolvedCode,
    direction,
    fromSystem,
    matchType,
    matchedPrefix,
    unmatchedTail,
    matchedEntries,
    synthesisSteps,
    legacyNotice
  }) {
    const candidates = [];
    const seenTargets = new Set();

    for (const { entry, viaAlt } of matchedEntries) {
      const targetCode = fromSystem === 'clc' ? entry.ccl : entry.clc;
      const targetName = fromSystem === 'clc' ? entry.cclName : entry.clcName;
      const sourceCode = fromSystem === 'clc' ? entry.clc : entry.ccl;
      const sourceName = fromSystem === 'clc' ? entry.clcName : entry.cclName;
      const altTargets = fromSystem === 'clc' ? entry.altCcl : entry.altClc;

      if (!seenTargets.has(targetCode)) {
        seenTargets.add(targetCode);
        candidates.push({
          targetCode,
          targetName,
          sourceCode,
          sourceName,
          relation: entry.relation || 'exact',
          note: entry.note || '',
          altTargets,
          keywords: entry.keywords || [],
          isCustom: Boolean(entry.isCustom),
          viaAlt,
          callNumberPreview: parsed.suffix
            ? `${targetCode}${parsed.suffix.startsWith('/') ? parsed.suffix : ' ' + parsed.suffix}`
            : targetCode
        });
      }

      for (const altTarget of altTargets) {
        if (!seenTargets.has(altTarget)) {
          seenTargets.add(altTarget);
          const targetLookup = fromSystem === 'clc' ? this.cclIndex : this.clcIndex;
          const refHits = targetLookup.get(altTarget);
          const refName =
            refHits && refHits.length > 0
              ? fromSystem === 'clc'
                ? refHits[0].cclName
                : refHits[0].clcName
              : `${targetName}（備選類目）`;
          candidates.push({
            targetCode: altTarget,
            targetName: refName,
            sourceCode,
            sourceName,
            relation: 'alternative',
            note: entry.note || `依圖書側重主題，亦可考慮歸入 ${altTarget}。`,
            altTargets: [],
            keywords: entry.keywords || [],
            isCustom: Boolean(entry.isCustom),
            viaAlt: true,
            callNumberPreview: parsed.suffix
              ? `${altTarget}${parsed.suffix.startsWith('/') ? parsed.suffix : ' ' + parsed.suffix}`
              : altTarget
          });
        }
      }
    }

    return {
      ok: candidates.length > 0,
      input: rawInput,
      parsed,
      resolvedCode,
      direction,
      fromSystem,
      toSystem: fromSystem === 'clc' ? 'ccl' : 'clc',
      matchType,
      matchedPrefix,
      unmatchedTail,
      primary: candidates[0] || null,
      candidates,
      hierarchy: this.getHierarchy(resolvedCode, fromSystem),
      synthesisSteps,
      legacyNotice
    };
  }

  /**
   * 關鍵字搜尋（支援繁簡容錯與兩岸同義詞自動展開）
   */
  searchByKeyword(query, limit = 40) {
    const normQuery = normalizeText(query);
    if (!normQuery) return [];

    const rawTokens = normQuery.split(/[\s,，、/+]+/).filter(Boolean);
    const expandedTokenGroups = rawTokens.map((token) => {
      const group = new Set([token]);
      if (this.synonymMap.has(token)) {
        for (const syn of this.synonymMap.get(token)) group.add(syn);
      }
      for (const [synKey, synPeers] of this.synonymMap.entries()) {
        if (synKey.length >= 2 && token.includes(synKey)) {
          for (const peer of synPeers) group.add(peer);
        }
      }
      return [...group];
    });

    const scored = [];
    const seenPairs = new Set();
    for (const entry of this.getAllEntries()) {
      const pairKey = `${entry.clc}|${entry.ccl}`;
      if (seenPairs.has(pairKey)) continue;

      const clcNorm = entry.clc.toLowerCase();
      const cclNorm = entry.ccl.toLowerCase();
      const clcNameNorm = normalizeText(entry.clcName);
      const cclNameNorm = normalizeText(entry.cclName);
      const keywordsNorm = entry.keywords.map(normalizeText);
      const noteNorm = normalizeText(entry.note || '');

      let score = 0;
      let matchedGroupCount = 0;
      const matchedTerms = new Set();

      for (const group of expandedTokenGroups) {
        let groupBest = 0;
        let hitTerm = '';
        for (const term of group) {
          let s = 0;
          if (clcNorm === term || cclNorm === term) s = 120;
          else if (clcNameNorm === term || cclNameNorm === term) s = 100;
          else if (keywordsNorm.includes(term)) s = 90;
          else if (clcNameNorm.includes(term) || cclNameNorm.includes(term)) s = 65;
          else if (keywordsNorm.some((k) => k.includes(term) || term.includes(k))) s = 50;
          else if (clcNorm.startsWith(term) || cclNorm.startsWith(term)) s = 45;
          else if (noteNorm.includes(term)) s = 20;
          if (s > groupBest) {
            groupBest = s;
            hitTerm = term;
          }
        }
        if (groupBest > 0) {
          matchedGroupCount++;
          score += groupBest;
          matchedTerms.add(hitTerm);
        }
      }

      if (matchedGroupCount > 0) {
        seenPairs.add(pairKey);
        if (matchedGroupCount === expandedTokenGroups.length && expandedTokenGroups.length > 1) {
          score += 40;
        }
        if (entry.isCustom) score += 5;
        scored.push({ entry, score, matchedTerms: [...matchedTerms] });
      }
    }

    scored.sort((a, b) => b.score - a.score || a.entry.ccl.localeCompare(b.entry.ccl));
    return scored.slice(0, limit);
  }

  /**
   * 批次轉換多行輸入（支援純分類號或 CSV 格式）
   */
  convertBatch(lines, forcedDirection = 'auto') {
    const items = Array.isArray(lines)
      ? lines
      : String(lines || '')
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);

    const results = [];
    const stats = { total: 0, exact: 0, synthesized: 0, prefix: 0, mainClass: 0, unmatched: 0 };

    for (const rawLine of items) {
      const cols = parseCsvLine(rawLine);
      const codeCol = (cols[0] || '').trim();
      const extraLabel = cols.slice(1).join(' / ').trim();
      if (!codeCol || /^(分類號|分类号|索書號|索书号|code|clc|ccl)$/i.test(codeCol)) {
        continue;
      }

      const res = this.convertCode(codeCol, forcedDirection);
      stats.total++;
      if (res.matchType === 'exact') stats.exact++;
      else if (res.matchType === 'synthesized') stats.synthesized++;
      else if (res.matchType === 'prefix') stats.prefix++;
      else if (res.matchType === 'main-class') stats.mainClass++;
      else stats.unmatched++;

      results.push({ rawLine, inputCode: codeCol, extraLabel, ...res });
    }

    return { results, stats };
  }

  /**
   * 匯出批次轉換結果為 UTF-8 BOM CSV
   */
  exportBatchToCsv(batchResults) {
    const header = [
      '輸入分類號',
      '備註/書名',
      '方向',
      '匹配等級',
      '主要轉換結果',
      '目標類目名稱',
      '完整索書號預覽',
      '備選類目',
      '來源對應類目 / 複分公式',
      '對照說明'
    ];
    const matchLabels = {
      exact: '精確對應',
      synthesized: '規則合成對應',
      prefix: '上級前綴對應',
      'main-class': '大類回退對應',
      none: '無法辨識'
    };
    const rows = [header];
    for (const r of batchResults) {
      const p = r.primary;
      const alts = (r.candidates || [])
        .slice(1)
        .map((c) => `${c.targetCode}(${c.targetName})`)
        .join(' ; ');
      const formula =
        r.synthesisSteps && r.synthesisSteps.length
          ? r.synthesisSteps.map((s) => `${s.source}(${s.label})`).join(' + ')
          : p
            ? `${r.matchedPrefix} ${p.sourceName}`
            : '';
      rows.push([
        r.inputCode,
        r.extraLabel || '',
        r.direction === 'clc-to-ccl' ? '中圖法→台灣' : r.direction === 'ccl-to-clc' ? '台灣→中圖法' : '-',
        matchLabels[r.matchType] || r.matchType,
        p ? p.targetCode : '',
        p ? p.targetName : '',
        p ? p.callNumberPreview : '',
        alts,
        formula,
        p ? p.note : ''
      ]);
    }
    return '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
  }

  /**
   * 解析自訂對照表 CSV 或 JSON 文字
   */
  static parseCustomImport(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return [];

    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : parsed.entries || [];
      return arr.filter((e) => e && e.clc && e.ccl);
    }

    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim());
    const entries = [];
    for (let i = 0; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      if (cols.length < 2) continue;
      if (i === 0 && /^(clc|中圖法|中图法)/i.test(cols[0].trim())) continue;
      const clc = cols[0]?.trim();
      const ccl = cols.length === 2 ? cols[1]?.trim() : cols[2]?.trim();
      const clcName = cols.length === 2 ? clc : cols[1]?.trim();
      const cclName = cols.length >= 4 ? cols[3]?.trim() : ccl;
      const keywords = cols[4] ? cols[4].split(/[;、\s]+/).filter(Boolean) : [];
      const note = cols[5]?.trim() || '';
      if (clc && ccl) {
        entries.push({ clc, clcName, ccl, cclName, keywords, note });
      }
    }
    return entries;
  }
}

export function parseCsvLine(line) {
  if (line.includes('\t') && !line.includes(',')) {
    return line.split('\t').map((s) => s.trim());
  }
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

export function escapeCsvCell(val) {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}
