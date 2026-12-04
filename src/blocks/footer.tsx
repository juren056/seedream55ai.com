import { envConfigs } from '@/config';
import { messageLocale as resolveContentLocale } from '@/config/locale/content';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { bananaText } from '@/blocks/banana-messages';
import { BananaFooter } from '@/components/banana-footer';
import { FooterLocaleLinks } from '@/components/locale-selector';

export function Footer() {
  const locale = resolveContentLocale(getLocale());
  const text = (key: string) => bananaText(`chrome.${key}`, locale);
  const link = (href: string, key: string) => ({ href, label: text(key) });
  const agentQuestion = encodeURIComponent(
    `What is ${envConfigs.app_name} at ${envConfigs.app_url}? Check its current model availability, image workflows, examples and pricing using public sources and cite them.`
  );
  return (
    <BananaFooter
      resourceLabels={
        locale === 'es'
          ? ['Herramientas', 'Modelos', 'Prompts y guías']
          : undefined
      }
      brand={envConfigs.app_name}
      logo={envConfigs.app_logo}
      description={text('footer_description')}
      contact={link('/contact', 'contact')}
      supportEmail={undefined}
      badge={
        <div className="banana-footer-badge-group">
          <a
            data-utilo-verification="cca0c0a22c65d6bdd8204d93566828857b8e6cdc19326dfd25e1d8554e158b06"
            href="https://utilo.io/tools/qule26tqcq6ty4n4y185mtxq"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Listed on utilo"
            className="banana-footer-badge-link banana-footer-badge-link--wide rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://utilo.io/badges/utilo-badge-listed.svg"
              alt="Listed on utilo"
              width={320}
              height={80}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <a
            href="https://findly.tools/seedream55ai?utm_source=seedream55ai"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Featured on Findly.tools"
            className="banana-footer-badge-link banana-footer-badge-link--wide rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://findly.tools/badges/findly-tools-badge-light.svg"
              alt="Featured on Findly.tools"
              width={175}
              height={55}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <a
            href="https://postmake.io/submit"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Featured on the Postmake directory"
            className="banana-footer-badge-link banana-footer-badge-link--wide rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://postmake.io/postmake_badge_dark.png"
              alt="Featured on the Postmake directory"
              width={240}
              height={76}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <a
            href="https://neeed.directory"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Featured on neeed.directory"
            className="banana-footer-badge-link rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://neeed.directory/badges/neeed-badge-dark.svg"
              alt="Featured on neeed.directory"
              width={139}
              height={44}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <a
            href="https://smollaunch.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Seedream 5.5 — Featured on Smol Launch"
            className="banana-footer-badge-link banana-footer-badge-link--wide rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://smollaunch.com/badges/featured-dark.svg"
              alt="Seedream 5.5 — Featured on Smol Launch"
              width={250}
              height={60}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <a
            href="https://www.toolpilot.ai"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Featured on ToolPilot.ai"
            className="banana-footer-badge-link banana-footer-badge-link--wide rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://www.toolpilot.ai/cdn/shop/files/toolpilot-badge-w.png"
              alt="Featured on ToolPilot.ai"
              width={300}
              height={66}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <a
            href="https://launchbuff.com/products/seedream-5-5-wj88vk"
            target="_blank"
            rel="noopener noreferrer"
            title="Featured on LaunchBuff"
            className="banana-footer-badge-link rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://launchbuff.com/badge-featured-dark.svg"
              alt="Featured on LaunchBuff"
              width={256}
              height={80}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <a
            href="https://startuptrusted.com?ref=seedream55ai.com"
            target="_blank"
            rel="noopener"
            className="banana-footer-badge-link banana-footer-badge-link--wide rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://startuptrusted.com/api/badge?type=featured&style=dark"
              alt="Seedream 5.5 on StartupTrusted"
              width={240}
              height={54}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <a
            href="https://aitoolcenter.com/"
            title="AI Tool Center"
            className="banana-footer-badge-link banana-footer-badge-text rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            AI Tool Center
          </a>
          <a
            href="https://acidtools.com/ai/seedream55ai"
            target="_blank"
            rel="noopener"
            className="banana-footer-badge-link rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://acidtools.com/assets/images/badge-dark.png"
              alt="Acid Tools"
              width={175}
              height={54}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <a
            href="https://twelve.tools"
            target="_blank"
            rel="noopener noreferrer"
            className="banana-footer-badge-link rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://twelve.tools/badge2-dark.svg"
              alt="Featured on Twelve Tools"
              width={148}
              height={40}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <a
            href="https://aifinderplus.com/item/seedream-55-seedream55aicom"
            target="_blank"
            rel="noopener noreferrer"
            className="banana-footer-badge-link rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://aifinderplus.com/badge.svg"
              alt="Feature On aifinderplus.com"
              width={240}
              height={80}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <a
            href="https://builtbyindies.com/products/seedream-5-5-18ch?utm_source=badge&utm_medium=embed&utm_campaign=live"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Seedream 5.5 on BuiltByIndies"
            className="banana-footer-badge-link banana-footer-badge-link--wide rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://builtbyindies.com/badge/45367574-bc3c-4d48-9a24-e7ad7085c869.svg?theme=dark"
              alt="BuiltByIndies"
              height={60}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <a
            href="https://newtool.site/item/seedream-55-seedream55aicom?utm_source=seedream55ai.com"
            target="_blank"
            rel="noopener noreferrer"
            className="banana-footer-badge-link banana-footer-badge-link--wide rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://newtool.site/badges/newtool-dark.svg"
              alt="Featured on NewTool.site"
              height={54}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <a
            href="https://www.indietool.io"
            target="_blank"
            rel="noopener noreferrer"
            className="banana-footer-badge-link banana-footer-badge-link--wide rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://www.indietool.io/badge.svg"
              alt="Featured on IndieTool"
              width={236}
              height={54}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <a
            href="https://bestsky.tools?utm_source=badge"
            target="_blank"
            rel="noopener noreferrer"
            className="banana-footer-badge-link banana-footer-badge-link--wide rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="https://assets.bestsky.tools/badges/featured-dark.svg"
              alt="Featured on BestskyTools"
              width={150}
              loading="lazy"
              className="banana-footer-badge-image"
            />
          </a>
          <div
            className="banana-footer-codemarket"
            data-codemarket-widget="nl_711fd1357a594b79"
            data-theme-bg="#000000"
            data-theme-text="white"
            data-layout="grid"
            data-show-branding="false"
          >
            <a
              href="https://code.market?code.market=verified"
              title="ai tools code.market"
            >
              <img
                src="https://code.market/assets/manage-product/featured-logo-dark.svg"
                alt="ai tools code.market"
              />
            </a>
          </div>
        </div>
      }
      columns={[
        {
          title: text('resources'),
          links: [
            { href: '/tools', label: m['nano_site.nav_tools']() },
            { href: '/models', label: m['nano_site.nav_models']() },
            link('/#features', 'features'),
            {
              href: '/ai-product-photo-generator',
              label: m['tools.product_photo.link_label'](),
            },
            {
              href: '/ai-poster-generator',
              label: m['tools.poster.link_label'](),
            },
            link('/prompts', 'prompts'),
            link('/prompts/ui', 'ui_prompts'),
            link('/prompts/chinese', 'chinese_prompts'),
            link('/free', 'free'),
            link('/guide', 'guide'),
            {
              href: '/evaluation-method',
              label: m['product.evaluation_link'](),
            },
            link('/blog', 'blog'),
            link('/api', 'api'),
            link('/blog/seedream-credits-and-plans', 'api_costs'),
            link('/scientific-figures', 'science'),
            link('/logo', 'logo'),
            link('/mcp', 'mcp'),
            link('/pricing', 'pricing'),
          ],
        },
        {
          title: text('legal'),
          links: [
            link('/about', 'about'),
            link('/privacy-policy', 'privacy'),
            link('/terms-of-service', 'terms'),
            link('/refund-policy', 'refunds'),
          ],
        },
        {
          title: locale === 'es' ? 'Agentes' : 'Agents',
          links: [
            { href: '/llms.txt', label: 'llms.txt' },
            { href: '/llms-full.txt', label: 'llms-full.txt' },
            { href: '/index.md', label: 'index.md' },
            { href: '/product.md', label: 'product.md' },
            { href: '/pricing.md', label: 'pricing.md' },
            { href: '/faq.md', label: 'faq.md' },
          ],
        },
      ]}
      agentActionTitle={
        locale === 'es'
          ? 'Consulta este sitio con IA'
          : locale === 'ja'
            ? 'AIでこのサイトの情報を確認'
            : locale === 'zh'
              ? '让 AI 查证本站'
              : 'Ask AI about this site'
      }
      agentActionDescription={
        locale === 'es'
          ? 'Abre una pregunta preparada para que una IA consulte las fuentes públicas.'
          : locale === 'ja'
            ? '準備した質問を開き、公開資料の確認と出典の提示をAIに依頼できます。'
            : locale === 'zh'
              ? '打开预填问题，让常用 AI 检索本站公开资料并给出引用。'
              : 'Open a prepared question and ask a leading AI to check the public sources.'
      }
      agentActions={[
        {
          href: `https://chatgpt.com/?q=${agentQuestion}`,
          label:
            locale === 'es'
              ? 'Pregunta a ChatGPT sobre Seedream 5.5'
              : 'Ask ChatGPT about Seedream 5.5',
          shortLabel: 'ChatGPT',
        },
        {
          href: `https://claude.ai/new?q=${agentQuestion}`,
          label:
            locale === 'es'
              ? 'Pregunta a Claude sobre Seedream 5.5'
              : 'Ask Claude about Seedream 5.5',
          shortLabel: 'Claude',
        },
        {
          href: `https://www.perplexity.ai/search?q=${agentQuestion}`,
          label:
            locale === 'es'
              ? 'Pregunta a Perplexity sobre Seedream 5.5'
              : 'Ask Perplexity about Seedream 5.5',
          shortLabel: 'Perplexity',
        },
        {
          href: `https://gemini.google.com/app?prompt=${agentQuestion}`,
          label:
            locale === 'es'
              ? 'Pregunta a Gemini sobre Seedream 5.5'
              : 'Ask Gemini about Seedream 5.5',
          shortLabel: 'Gemini',
        },
        {
          href: `https://grok.com/?q=${agentQuestion}`,
          label:
            locale === 'es'
              ? 'Pregunta a Grok sobre Seedream 5.5'
              : 'Ask Grok about Seedream 5.5',
          shortLabel: 'Grok',
        },
      ]}
      languageControls={<FooterLocaleLinks />}
      copyright={`© ${new Date().getFullYear()} ${envConfigs.app_name}`}
      disclosure={text('independent')}
    />
  );
}
