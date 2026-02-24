import * as cheerio from 'cheerio';

export type ProductParameter = {
  key: string;
  value: string;
  source: 'table' | 'definition-list' | 'list';
};

export type ScrapeResult = {
  title: string;
  parameters: ProductParameter[];
  rawText: string;
  warning?: string;
};

const normalizeText = (text: string) => text.replace(/\s+/g, ' ').trim();

const normalizeKey = (key: string) =>
  normalizeText(key)
    .replace(/[：:]+$/g, '')
    .replace(/^[\-•·]+\s*/g, '');

const isLikelyParameterKey = (key: string) => {
  if (!key) return false;
  if (key.length > 32) return false;
  if (/\s{2,}/.test(key)) return false;
  return true;
};

const cleanValue = (value: string) => normalizeText(value).replace(/[;；]+$/g, '');

const extractTableParams = ($: cheerio.CheerioAPI): ProductParameter[] => {
  const params: ProductParameter[] = [];

  $('table').each((_, table) => {
    const headers = $(table)
      .find('thead th')
      .toArray()
      .map((th) => normalizeText($(th).text()));

    $(table)
      .find('tr')
      .each((__, row) => {
        const cells = $(row)
          .find('th, td')
          .toArray()
          .map((c) => normalizeText($(c).text()));

        if (cells.length < 2) return;

        // 若是包含“参数/值”这类头部，跳过头部行
        const joined = cells.join('|').toLowerCase();
        if (joined.includes('参数') && joined.includes('值')) return;

        const key = normalizeKey(cells[0]);
        let value = cleanValue(cells.slice(1).join(' | '));

        // 有表头时尝试拼接列名，增强可读性
        if (headers.length > 1 && cells.length === headers.length) {
          value = cells
            .slice(1)
            .map((v, idx) => `${headers[idx + 1] || `列${idx + 2}`}: ${v}`)
            .join(' | ');
        }

        if (isLikelyParameterKey(key) && value) {
          params.push({ key, value, source: 'table' });
        }
      });
  });

  return params;
};

const extractDlParams = ($: cheerio.CheerioAPI): ProductParameter[] => {
  const params: ProductParameter[] = [];

  $('dl').each((_, dl) => {
    const dts = $(dl).find('dt').toArray();
    dts.forEach((dt) => {
      const key = normalizeKey($(dt).text());
      const dd = $(dt).nextAll('dd').first();
      const value = cleanValue(dd.text());
      if (isLikelyParameterKey(key) && value) {
        params.push({ key, value, source: 'definition-list' });
      }
    });
  });

  return params;
};

const extractListParams = ($: cheerio.CheerioAPI): ProductParameter[] => {
  const params: ProductParameter[] = [];

  $('ul li, ol li').each((_, li) => {
    const text = normalizeText($(li).text());
    if (!text) return;

    const pair = text.match(/^([^:：\-]{1,32})\s*[:：\-]\s*(.+)$/);
    if (!pair) return;

    const key = normalizeKey(pair[1]);
    const value = cleanValue(pair[2]);
    if (isLikelyParameterKey(key) && value) {
      params.push({ key, value, source: 'list' });
    }
  });

  return params;
};

const dedupeParams = (params: ProductParameter[]): ProductParameter[] => {
  const seen = new Set<string>();
  return params.filter((item) => {
    const marker = `${item.key.toLowerCase()}::${item.value.toLowerCase()}`;
    if (!item.key || !item.value || seen.has(marker)) return false;
    seen.add(marker);
    return true;
  });
};

export const parseProductInfo = (html: string): ScrapeResult => {
  const $ = cheerio.load(html);
  $('script, style, noscript').remove();

  const title =
    normalizeText(
      $('meta[property="og:title"]').attr('content') || $('meta[name="title"]').attr('content') || $('title').first().text()
    ) || '未识别标题';

  const tableParams = extractTableParams($);
  const dlParams = extractDlParams($);
  const listParams = extractListParams($);

  const parameters = dedupeParams([...tableParams, ...dlParams, ...listParams]).slice(0, 200);
  const rawText = normalizeText($('body').text()).slice(0, 3000);

  const warning =
    parameters.length === 0
      ? '未提取到明显参数结构，可能需要浏览器模式（动态渲染）。'
      : parameters.length < 3
        ? '参数数量较少，页面可能是动态渲染或参数区未命中。'
        : undefined;

  return { title, parameters, rawText, warning };
};
