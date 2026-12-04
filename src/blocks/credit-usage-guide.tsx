import { Link } from '@/core/i18n/navigation';
import { getLocale } from '@/paraglide/runtime.js';

const content = {
  en: [
    'Before you generate',
    'Choose a model, size and image count, then check the credit quote next to Generate. Browsing examples and copying prompts does not spend credits. Your available balance and any eligibility requirements are shown in your account.',
    'For a failed request, check the task status and credit history before retrying. A content restriction needs a revised prompt; purchasing credits does not remove it.',
    'Review plans and credits',
    'View credit history',
  ],
  zh: [
    '生成前确认',
    '选择模型、尺寸和图片数量后，查看生成按钮旁的积分报价。浏览示例和复制提示词不消耗积分；可用余额及领取条件以账户内显示为准。',
    '请求失败时，请先查看任务状态和积分记录再重试。内容限制需要修改提示词，购买积分不会解除限制。',
    '查看套餐和积分',
    '查看积分记录',
  ],
  ja: [
    '生成前に確認',
    'モデル、サイズ、枚数を選び、「生成」の横に表示される必要クレジットを確認してください。作例の閲覧やプロンプトのコピーではクレジットを消費しません。残高や特典の対象条件はアカウント内で確認できます。',
    '失敗した場合は、再試行する前にタスクの状態とクレジット履歴を確認してください。コンテンツの制限にはプロンプトの修正が必要です。クレジットを購入しても制限は解除されません。',
    'プランとクレジットを見る',
    'クレジット履歴を見る',
  ],
  es: [
    'Antes de generar',
    'Elige el modelo, el tamaño y el número de imágenes; después revisa el coste junto al botón de generar. Consultar ejemplos y copiar prompts no consume créditos. El saldo disponible y los requisitos de las recompensas se muestran en tu cuenta.',
    'Si una solicitud falla, comprueba su estado y el historial de créditos antes de reintentarlo. Si se ha bloqueado por su contenido, modifica el prompt; comprar créditos no elimina esa restricción.',
    'Ver planes y créditos',
    'Ver historial de créditos',
  ],
};
export function CreditUsageGuide() {
  const c = content[getLocale() as keyof typeof content] ?? content.en;
  return (
    <section className="border-border my-7 rounded-xl border p-5 text-sm leading-7">
      <h2 className="text-lg font-semibold">{c[0]}</h2>
      <p className="text-muted-foreground mt-3">{c[1]}</p>
      <p className="text-muted-foreground mt-3">{c[2]}</p>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
        <Link href="/pricing" className="text-primary underline">
          {c[3]}
        </Link>
        <Link href="/settings/credits" className="text-primary underline">
          {c[4]}
        </Link>
      </div>
    </section>
  );
}
