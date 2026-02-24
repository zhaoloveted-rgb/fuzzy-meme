'use client';

import { useMemo, useState } from 'react';

type ProductParameter = {
  key: string;
  value: string;
  source: 'table' | 'definition-list' | 'list';
};

type ScrapeResult = {
  title: string;
  parameters: ProductParameter[];
  rawText: string;
  warning?: string;
  sourceUrl: string;
};

export default function HomePage() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const [result, setResult] = useState<ScrapeResult | null>(null);

  const prettyJSON = useMemo(() => (result ? JSON.stringify(result, null, 2) : ''), [result]);

  const handleScrape = async () => {
    setError('');
    setCopyMessage('');
    setResult(null);

    if (!url.trim()) {
      setError('请先输入商品 URL。');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? '抓取失败');
        return;
      }

      setResult(data);
    } catch {
      setError('请求失败，请检查网络连接。');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyJson = async () => {
    if (!prettyJSON) return;
    try {
      await navigator.clipboard.writeText(prettyJSON);
      setCopyMessage('JSON 已复制到剪贴板。');
      setTimeout(() => setCopyMessage(''), 2000);
    } catch {
      setCopyMessage('复制失败，请手动复制。');
    }
  };

  return (
    <main className="container">
      <h1>商品参数抓取器（MVP）</h1>
      <p className="subtitle">输入商品详情页地址，自动解析参数结构并展示结果（优先静态页面）。</p>

      <section className="card">
        <label htmlFor="url">商品网址</label>
        <div className="inputRow">
          <input
            id="url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/product/123"
          />
          <button onClick={handleScrape} disabled={loading}>
            {loading ? '抓取中...' : '抓取参数'}
          </button>
        </div>
        <p className="hint">提示：动态渲染页面可能提取不完整，后续可接入浏览器模式。</p>
        {error && <p className="error">{error}</p>}
      </section>

      {result && (
        <section className="card result">
          <h2>抓取结果</h2>
          <p>
            <strong>标题：</strong>
            {result.title}
          </p>
          <p>
            <strong>来源：</strong>
            {result.sourceUrl}
          </p>
          <p>
            <strong>参数数量：</strong>
            {result.parameters.length}
          </p>
          {result.warning && <p className="warning">提示：{result.warning}</p>}

          <h3>参数表</h3>
          {result.parameters.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>参数名</th>
                  <th>参数值</th>
                  <th>来源结构</th>
                </tr>
              </thead>
              <tbody>
                {result.parameters.map((item, idx) => (
                  <tr key={`${item.key}-${idx}`}>
                    <td>{item.key}</td>
                    <td>{item.value}</td>
                    <td>{item.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="empty">暂无可展示参数。</p>
          )}

          <div className="jsonHeader">
            <h3>结构化 JSON</h3>
            <button onClick={handleCopyJson}>复制 JSON</button>
          </div>
          {copyMessage && <p className="copyMessage">{copyMessage}</p>}
          <pre>{prettyJSON}</pre>

          <h3>rawText（节选）</h3>
          <p className="rawText">{result.rawText || '无正文文本'}</p>
        </section>
      )}
    </main>
  );
}
