import { useState } from 'react';

import { TARGET_IMAGE_MODEL_ID } from '@/config/brand';
import { parameterUnitCredits } from '@/config/creative-pricing';
import { messageLocale } from '@/config/locale/content';
import {
  creditPackEstimates,
  launchCreditPacks,
} from '@/lib/seedream-credit-estimate';
import { getLocale } from '@/paraglide/runtime.js';
import { ReferencePrice } from '@/blocks/price-reference';

const estimates = [
  ['generate', 'auto_1K'],
  ['edit', 'auto_1K'],
  ['generate', 'auto_2K'],
  ['edit', 'auto_2K'],
] as const;

const copy = {
  es: {
    heading: 'Cuánto cuesta una imagen con Seedream 5.5',
    note: 'Paquetes de créditos desde 2,99 USD, sin renovación automática. Si la generación falla, se devuelven los créditos correspondientes. Las estimaciones usan las tarifas actuales de los paquetes y no incluyen impuestos.',
    labels: [
      'Tarea',
      'Créditos',
      'Generación estándar',
      'Edición estándar con una referencia',
      'Generación de mayor tamaño',
      'Edición de mayor tamaño con una referencia',
    ],
  },
  en: {
    heading: 'What one Seedream 5.5 image costs',
    note: 'Credit packs from $2.99, no auto-renewal. Failed generations are refunded in credits. Estimates use the current pack rates and exclude taxes.',
    labels: [
      'Task',
      'Credits',
      'Standard generation',
      'Standard edit with one reference',
      'Larger generation',
      'Larger edit with one reference',
    ],
  },
  zh: {
    heading: 'Seedream 5.5 单张费用',
    note: '积分包 $2.99 起，单次购买，生成失败退回积分。估算按当前积分包单价计算，未计税费。',
    labels: [
      '任务',
      '积分',
      '标准尺寸生成',
      '标准尺寸编辑，含一张参考图',
      '较大尺寸生成',
      '较大尺寸编辑，含一张参考图',
    ],
  },
  ja: {
    heading: 'Seedream 5.5 の画像1枚あたりの費用',
    note: 'クレジットパックは $2.99 から。自動更新なし。失敗した生成にはクレジットが返還されます。現行のパック単価から税抜きで換算しています。',
    labels: [
      'タスク',
      'クレジット',
      '標準サイズの生成',
      '標準サイズの編集（参考画像1枚）',
      '大きいサイズの生成',
      '大きいサイズの編集（参考画像1枚）',
    ],
  },
};

export function SeedreamCreditEstimate() {
  const text = copy[messageLocale(getLocale())];
  return (
    <section className="bg-card my-8 rounded-xl border p-5">
      <h2 className="mb-2 text-xl font-semibold">{text.heading}</h2>
      <p className="text-muted-foreground mb-4">{text.note}</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead>
            <tr>
              {[
                ...text.labels.slice(0, 2),
                ...launchCreditPacks.map((pack) => pack.planName),
              ].map((label) => (
                <th key={label} scope="col" className="px-2 py-2">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {estimates.map(([operation, size], i) => {
              const cost = parameterUnitCredits(
                TARGET_IMAGE_MODEL_ID,
                operation,
                0,
                undefined,
                { size }
              );
              return (
                <tr key={operation + size} className="border-t">
                  <th scope="row" className="px-2 py-2 font-normal">
                    {text.labels[i + 2]}
                  </th>
                  <td className="px-2 py-2">{cost}</td>
                  {creditPackEstimates(cost).map((price, pack) => (
                    <td key={pack} className="px-2 py-2 tabular-nums">
                      <ReferencePrice
                        cents={price * 100}
                        compact
                        estimateOnly
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const requestCopy = {
  es: [
    'Estimar el coste de un lote',
    'Operación',
    'Generar',
    'Editar',
    'Tamaño',
    'Estándar',
    'Mayor',
    'Imágenes de referencia',
    'Solicitudes de una imagen',
    'Total estimado',
    'Tres imágenes de producto estándar cuestan 36 créditos. Dos ediciones estándar con dos referencias cada una cuestan 30 créditos. Consulta el presupuesto final en el generador.',
  ],
  en: [
    'Estimate a batch',
    'Operation',
    'Generate',
    'Edit',
    'Size',
    'Standard',
    'Larger',
    'Reference images',
    'Single-image requests',
    'Estimated total',
    'Three standard product images cost 36 credits. Two standard edits with two references each cost 30 credits. Final credits are quoted in the generator.',
  ],
  zh: [
    '估算一批图片的费用',
    '操作',
    '文生图',
    '参考图编辑',
    '尺寸',
    '标准尺寸',
    '较大尺寸',
    '参考图数量',
    '单图请求次数',
    '预计总费用',
    '生成 3 张标准商品图需 36 积分。编辑 2 张标准图，每张带 2 张参考图，共需 30 积分。最终以生成器的请求报价为准。',
  ],
  ja: [
    'まとめて生成する費用を試算',
    '操作',
    '画像生成',
    '参照画像で編集',
    'サイズ',
    '標準サイズ',
    '大きいサイズ',
    '参照画像数',
    '1枚ずつ生成する回数',
    '合計の目安',
    '標準サイズの商品画像3枚の生成は36クレジット。参照画像2枚を使う標準編集の出力2枚は30クレジットです。最終的な必要数は生成ツールで確認してください。',
  ],
};

export function SeedreamRequestEstimate() {
  const [edit, setEdit] = useState(false);
  const [large, setLarge] = useState(false);
  const [references, setReferences] = useState(1);
  const [count, setCount] = useState(1);
  const [
    heading,
    operation,
    generate,
    editLabel,
    size,
    standard,
    larger,
    referenceLabel,
    outputLabel,
    total,
    examples,
  ] = requestCopy[messageLocale(getLocale())];
  const credits =
    count *
    parameterUnitCredits(
      TARGET_IMAGE_MODEL_ID,
      edit ? 'edit' : 'generate',
      0,
      undefined,
      {
        size: large ? 'auto_2K' : 'auto_1K',
        referenceCount: edit ? references : 0,
      }
    );
  const fieldClass =
    'bg-background border-border min-h-11 w-full rounded-md border px-2';
  const counts = (limit: number) =>
    Array.from({ length: limit }, (_, index) => (
      <option key={index + 1} value={index + 1}>
        {index + 1}
      </option>
    ));

  return (
    <section
      className="bg-card my-8 space-y-4 rounded-xl border p-5"
      data-seedream-request-estimate
    >
      <h2 className="text-xl font-semibold">{heading}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span>{operation}</span>
          <select
            className={fieldClass}
            value={edit ? 'edit' : 'generate'}
            onChange={(event) => setEdit(event.target.value === 'edit')}
          >
            <option value="generate">{generate}</option>
            <option value="edit">{editLabel}</option>
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span>{size}</span>
          <select
            className={fieldClass}
            value={large ? 'large' : 'standard'}
            onChange={(event) => setLarge(event.target.value === 'large')}
          >
            <option value="standard">{standard}</option>
            <option value="large">{larger}</option>
          </select>
        </label>
        {edit && (
          <label className="space-y-1 text-sm">
            <span>{referenceLabel}</span>
            <select
              className={fieldClass}
              value={references}
              onChange={(event) => setReferences(Number(event.target.value))}
            >
              {counts(10)}
            </select>
          </label>
        )}
        <label className="space-y-1 text-sm">
          <span>{outputLabel}</span>
          <select
            className={fieldClass}
            value={count}
            onChange={(event) => setCount(Number(event.target.value))}
          >
            {counts(10)}
          </select>
        </label>
      </div>
      <dl
        className="bg-muted grid gap-2 rounded-lg p-3 text-sm sm:grid-cols-2"
        aria-live="polite"
      >
        <div>
          <dt>{total}</dt>
          <dd className="font-semibold tabular-nums">
            {credits} {copy[messageLocale(getLocale())].labels[1]}
          </dd>
        </div>
        {creditPackEstimates(credits).map((amount, index) => (
          <div key={launchCreditPacks[index].productId}>
            <dt>{launchCreditPacks[index].planName}</dt>
            <dd className="font-semibold tabular-nums">
              USD {amount.toFixed(4)}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-muted-foreground text-sm leading-6">{examples}</p>
    </section>
  );
}
