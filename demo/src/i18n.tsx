/**
 * i18n — Demo 站全局语言上下文（zh / en）
 *
 * 与 hash 路由（#/<page> 与 #/<page>/en）绑定，不新增第三方依赖。
 */
import { createContext, useContext } from 'react';

export type DemoLocale = 'zh' | 'en';

export const LocaleContext = createContext<DemoLocale>('zh');

export function useLocale(): DemoLocale {
  return useContext(LocaleContext);
}

export function pickLocale<T>(locale: DemoLocale, zh: T, en: T): T {
  return locale === 'en' ? en : zh;
}
