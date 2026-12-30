// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import App from '../demo/src/App';
import { buildRouteHref, parseRoute } from '../demo/src/router';

afterEach(() => {
  window.location.hash = '';
});

describe('Demo 全站中英双语路由与页面渲染', () => {
  it('parseRoute 与 buildRouteHref 正确归一化中英文路由及兼容别名', () => {
    expect(parseRoute('')).toEqual({ path: '/', locale: 'zh', rawPath: '/' });
    expect(parseRoute('#/en')).toEqual({ path: '/', locale: 'en', rawPath: '/en' });
    expect(parseRoute('#/?lang=en')).toEqual({ path: '/', locale: 'en', rawPath: '/en' });
    expect(parseRoute('#/markdown/en')).toEqual({
      path: '/markdown',
      locale: 'en',
      rawPath: '/markdown/en',
    });
    expect(parseRoute('#/en/mermaid')).toEqual({
      path: '/mermaid',
      locale: 'en',
      rawPath: '/mermaid/en',
    });
    expect(parseRoute('#/convert?lang=en')).toEqual({
      path: '/convert',
      locale: 'en',
      rawPath: '/convert/en',
    });
    expect(parseRoute('#docx-en')).toEqual({
      path: '/docx',
      locale: 'en',
      rawPath: '/docx/en',
    });

    expect(buildRouteHref('/', 'zh')).toBe('#/');
    expect(buildRouteHref('/', 'en')).toBe('#/en');
    expect(buildRouteHref('/markdown', 'en')).toBe('#/markdown/en');
    expect(buildRouteHref('/docs', 'zh')).toBe('#/docs');
  });

  it('全部 14 个模块英文路由均可渲染对应英文标题并保持顶栏切换指向中文版', () => {
    const cases: Array<[string, string, string]> = [
      ['#/en', 'Turn AI output', '#/'],
      ['#/markdown/en', 'Streaming', '#/markdown'],
      ['#/docx/en', 'Word Review & Compare', '#/docx'],
      ['#/mermaid/en', 'Mermaid Diagrams', '#/mermaid'],
      ['#/tiptap/en', 'Rich Editor', '#/tiptap'],
      ['#/collab/en', 'Collaboration', '#/collab'],
      ['#/convert/en', 'Conversion', '#/convert'],
      ['#/content/en', 'Detection & Sanitize', '#/content'],
      ['#/legal/en', 'Legal Normalization', '#/legal'],
      ['#/theme/en', 'Theme Tokens', '#/theme'],
      ['#/scenarios/en', 'Scenarios', '#/scenarios'],
      ['#/start/en', 'Get Started', '#/start'],
      ['#/docs/en', 'Docs', '#/docs'],
      ['#/bounds/en', 'Scope & Limits', '#/bounds'],
    ];

    window.location.hash = cases[0][0];
    render(<App />);

    for (const [hash, expectedHeading, expectedZhHref] of cases) {
      act(() => {
        window.location.hash = hash;
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      });
      const h1 = screen.getAllByRole('heading', { level: 1 })[0];
      expect(h1.textContent).toContain(expectedHeading);
      const navSwitchLinks = screen.getAllByRole('link', { name: '中文' });
      expect(navSwitchLinks[0]).toHaveAttribute('href', expectedZhHref);
      expect(document.documentElement.lang).toBe('en');
    }
  });

  it('在 #/docs 点击 README 内 English 链接切到 #/docs/en 渲染英文 README', () => {
    window.location.hash = '#/docs';
    render(<App />);

    const enLink = screen.getByRole('link', { name: 'English' });
    fireEvent.click(enLink);
    act(() => {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

    expect(window.location.hash).toBe('#/docs/en');
    expect(screen.getByText(/Full README \(English\)/)).toBeInTheDocument();
    expect(
      screen.getByText(/Content rendering and editing SDK for AI-agent frontends/),
    ).toBeInTheDocument();
  });
});
