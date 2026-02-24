import { NextRequest, NextResponse } from 'next/server';
import { parseProductInfo } from '@/lib/scraper';

const TIMEOUT_MS = 12000;

const isValidHttpUrl = (input: string) => {
  try {
    const url = new URL(input);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

const withCors = (response: NextResponse) => {
  response.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type');
  return response;
};

export async function OPTIONS() {
  return withCors(new NextResponse(null, { status: 204 }));
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const url = String(body?.url ?? '').trim();

    if (!isValidHttpUrl(url)) {
      return withCors(NextResponse.json({ error: '请输入有效的 HTTP/HTTPS 商品网址。' }, { status: 400 }));
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    let html = '';
    try {
      const res = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml'
        },
        redirect: 'follow'
      });

      if (!res.ok) {
        return withCors(NextResponse.json({ error: `抓取失败：目标页面返回 ${res.status}` }, { status: 502 }));
      }

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('text/html')) {
        return withCors(NextResponse.json({ error: '目标链接不是 HTML 页面，暂不支持解析。' }, { status: 415 }));
      }

      html = await res.text();
      if (!html.trim()) {
        return withCors(NextResponse.json({ error: '页面内容为空，无法解析参数。' }, { status: 422 }));
      }
    } catch (error) {
      if ((error as Error).name === 'AbortError') {
        return withCors(NextResponse.json({ error: '抓取超时，请稍后重试。' }, { status: 504 }));
      }
      return withCors(NextResponse.json({ error: '抓取失败，请检查网址是否可访问。' }, { status: 502 }));
    } finally {
      clearTimeout(timeout);
    }

    const result = parseProductInfo(html);
    return withCors(NextResponse.json({ ...result, sourceUrl: url }));
  } catch {
    return withCors(NextResponse.json({ error: '请求格式错误，请传入 JSON: {"url":"..."}' }, { status: 400 }));
  }
}
