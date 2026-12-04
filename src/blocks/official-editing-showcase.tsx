import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';

import { messageLocale } from '@/config/locale/content';
import { getLocale } from '@/paraglide/runtime.js';

import '@/styles/official-editing-showcase.css';

const copy = {
  es: {
    title: 'Una escena. Muchas posibilidades.',
    subtitle:
      'Explora la edición por etapas con siete ejemplos de ByteDance Seed.',
    source: 'Ejemplos oficiales de Seed',
    note: 'Fuente: ByteDance Seed. Demostraciones oficiales del modelo, no resultados generados en este sitio.',
    previous: 'Ejemplo anterior',
    next: 'Siguiente ejemplo',
    pause: 'Pausar animaciones',
    play: 'Reproducir animaciones',
    names: [
      'Una habitación renovada',
      'Estilo en movimiento',
      'Un juego, fotograma a fotograma',
      'Naturaleza muerta en evolución',
      'Transformaciones de retratos',
      'Un mundo pintado con tinta',
      'Cada detalle de la esfera',
    ],
  },
  en: {
    title: 'One scene. Many possibilities.',
    subtitle:
      'Explore multi-turn editing through seven examples from ByteDance Seed.',
    source: 'Official Seed examples',
    note: 'Source: ByteDance Seed · Official model demonstrations, not results generated on this website.',
    previous: 'Previous example',
    next: 'Next example',
    pause: 'Pause animations',
    play: 'Play animations',
    names: [
      'A room, reimagined',
      'Style in motion',
      'A game, frame by frame',
      'Still life, evolving',
      'Portrait transformations',
      'An ink-painted world',
      'Every detail on the dial',
    ],
  },
  zh: {
    title: '一幅画面，多种可能',
    subtitle: '跟随字节跳动 Seed 的七组官方案例，探索连续编辑的变化。',
    source: 'Seed 官方案例',
    note: '来源：字节跳动 Seed · 官方模型展示，非本站生成实测结果。',
    previous: '上一个案例',
    next: '下一个案例',
    pause: '暂停动画',
    play: '播放动画',
    names: [
      '空间焕新',
      '造型变奏',
      '逐帧游戏',
      '静物生长',
      '人像演绎',
      '水墨意境',
      '表盘细节',
    ],
  },
  ja: {
    title: 'ひとつのシーン、広がる可能性',
    subtitle:
      'ByteDance Seed の7つの公式事例で、繰り返し編集の変化をご覧ください。',
    source: 'Seed 公式事例',
    note: '出典：ByteDance Seed · 公式モデルのデモであり、当サイトでの生成結果ではありません。',
    previous: '前の事例',
    next: '次の事例',
    pause: 'アニメーションを一時停止',
    play: 'アニメーションを再生',
    names: [
      '空間を再構成',
      'スタイルの変化',
      'ゲームの各フレーム',
      '静物の変化',
      'ポートレートの変化',
      '水墨の世界',
      '文字盤の細部',
    ],
  },
};
const transparency = {
  es: {
    title: 'Recursos transparentes listos para crear.',
    subtitle:
      'Explora seis demostraciones oficiales de recursos transparentes y semitransparentes.',
    names: [
      'Un personaje en movimiento',
      'Un flamenco bordado',
      'Una colección de pegatinas',
      'Letras con textura',
      'Personajes para combinar',
      'Plumas al detalle',
    ],
  },
  en: {
    title: 'Transparent assets, ready to create.',
    subtitle:
      'Explore six official demonstrations of transparent and semi-transparent assets.',
    names: [
      'A character in motion',
      'An embroidered flamingo',
      'A collection of stickers',
      'Type with texture',
      'Characters to combine',
      'Feathers in detail',
    ],
  },
  zh: {
    title: '透明素材，一步生成',
    subtitle: '浏览六组官方透明与半透明素材案例，探索更多创作方式。',
    names: [
      '角色连续动作',
      '火烈鸟刺绣',
      '创意贴纸集合',
      '质感立体文字',
      '角色自由组合',
      '羽毛微距细节',
    ],
  },
  ja: {
    title: '透過素材から、次の制作へ',
    subtitle: '透明・半透明素材の6つの公式デモをご覧ください。',
    names: [
      'キャラクターの動き',
      'フラミンゴの刺繍',
      'ステッカー集',
      '質感のある文字',
      '組み合わせるキャラクター',
      '羽毛の細部',
    ],
  },
};
export function OfficialEditingShowcase({
  kind = 'editing',
}: {
  kind?: 'editing' | 'transparency';
}) {
  const locale = messageLocale(getLocale());
  const text =
    kind === 'transparency'
      ? { ...copy[locale], ...transparency[locale] }
      : copy[locale];
  const mediaRoot = `/images/seedream55/official-${kind}`;
  const titleId = `official-${kind}-title`;
  const rail = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    const videos = Array.from(rail.current?.querySelectorAll('video') ?? []);
    const sync = (video: HTMLVideoElement) => {
      if (playing && !document.hidden && video.dataset.visible === 'true')
        void video.play().catch(() => {});
      else video.pause();
    };
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          const video = entry.target as HTMLVideoElement;
          video.dataset.visible = String(entry.isIntersecting);
          sync(video);
        }),
      { threshold: 0.15 }
    );
    const posters = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const video = entry.target as HTMLVideoElement;
          video.poster = video.dataset.poster ?? '';
          posters.unobserve(video);
        });
      },
      { rootMargin: '200px' }
    );
    videos.forEach((video) => {
      observer.observe(video);
      posters.observe(video);
    });
    const visibility = () => videos.forEach(sync);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      observer.disconnect();
      posters.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      videos.forEach((video) => video.pause());
    };
  }, [playing]);
  const move = (direction: number) => {
    const element = rail.current;
    if (!element) return;
    const width =
      element.querySelector('article')?.getBoundingClientRect().width ?? 350;
    element.scrollBy({ left: direction * (width + 20), behavior: 'smooth' });
  };
  return (
    <section
      className="banana-container official-editing"
      aria-labelledby={titleId}
    >
      <header className="official-editing__header">
        <div>
          <span className="official-editing__eyebrow">
            SEEDREAM 5.5 / BYTEDANCE SEED
          </span>
          <h2 id={titleId}>{text.title}</h2>
          <p>{text.subtitle}</p>
        </div>
        <div className="official-editing__controls">
          <button
            type="button"
            onClick={() => setPlaying(!playing)}
            aria-label={playing ? text.pause : text.play}
            aria-pressed={!playing}
          >
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label={text.previous}
          >
            <ArrowLeft size={18} />
          </button>
          <button type="button" onClick={() => move(1)} aria-label={text.next}>
            <ArrowRight size={18} />
          </button>
        </div>
      </header>
      <div
        className="official-editing__rail"
        ref={rail}
        tabIndex={0}
        aria-label={text.source}
      >
        {text.names.map((name, index) => (
          <article className="official-editing__card" key={index}>
            <div className="official-editing__media">
              <video
                muted
                loop
                playsInline
                preload="none"
                controls
                data-poster={`${mediaRoot}/${index + 1}.webp`}
                src={`${mediaRoot}/${index + 1}.mp4`}
                aria-label={name}
              />
            </div>
            <div className="official-editing__caption">
              <span>0{index + 1}</span>
              <h3>{name}</h3>
              <ArrowUpRight size={16} aria-hidden="true" />
            </div>
          </article>
        ))}
      </div>
      <footer>
        <p>{text.note}</p>
        <a
          href="https://seed.bytedance.com/zh/seedream5_5"
          target="_blank"
          rel="noopener noreferrer"
        >
          {text.source}
          <ArrowUpRight size={14} />
        </a>
      </footer>
    </section>
  );
}
