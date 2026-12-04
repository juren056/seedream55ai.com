import { useState } from 'react';
import {
  ClipboardCheck,
  Coins,
  FileText,
  MessageCircle,
  Repeat,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';

import { envConfigs } from '@/config';
import {
  renderSupportEmailTemplate,
  supportEmailTemplateKinds,
} from '@/lib/support-email-templates';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function SupportEmailTemplates({
  disabled,
  hasDraft,
  onApply,
}: {
  disabled: boolean;
  hasDraft: () => boolean;
  onApply: (draft: { subject: string; body: string }) => void;
}) {
  const [language, setLanguage] = useState(getLocale());
  const [selected, setSelected] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const templates = [
    {
      label: m['support_email.templates.restored'],
      icon: ShieldCheck,
      tone: 'green',
    },
    {
      label: m['support_email.templates.restricted'],
      icon: ShieldAlert,
      tone: 'amber',
    },
    {
      label: m['support_email.templates.purchase'],
      icon: ShoppingBag,
      tone: 'blue',
    },
    {
      label: m['support_email.templates.subscription'],
      icon: Repeat,
      tone: 'violet',
    },
    { label: m['support_email.templates.refund'], icon: Coins, tone: 'green' },
    {
      label: m['support_email.templates.reply'],
      icon: MessageCircle,
      tone: 'blue',
    },
    {
      label: m['support_email.templates.feedback'],
      icon: ClipboardCheck,
      tone: 'violet',
    },
  ];
  const { subject, body } = renderSupportEmailTemplate({
    kind: supportEmailTemplateKinds[selected],
    locale: language,
    appName: envConfigs.app_name,
    appUrl: envConfigs.app_url,
  });
  const apply = () => {
    onApply({ subject, body });
    setConfirm(false);
  };
  return (
    <aside className="support-template-panel">
      <div className="support-template-heading">
        <FileText aria-hidden="true" />
        <h2>{m['support_email.templates.title']()}</h2>
      </div>
      <p className="text-muted-foreground text-sm leading-relaxed">
        {m['support_email.templates.description']()}
      </p>
      <fieldset disabled={disabled} className="mt-5 space-y-4">
        <legend className="sr-only">
          {m['support_email.templates.choose']()}
        </legend>
        <div className="support-template-list">
          {templates.map((item, index) => (
            <button
              key={index}
              type="button"
              data-tone={item.tone}
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
            >
              <item.icon aria-hidden="true" />
              <span>{item.label()}</span>
            </button>
          ))}
        </div>
        <label className="grid gap-2 text-sm font-medium">
          {m['support_email.templates.language']()}
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as typeof language)}
            className="bg-background rounded-lg border p-2"
          >
            <option value="en">English</option>
            <option value="zh">简体中文</option>
            <option value="ja">日本語</option>
            <option value="es">Español</option>
          </select>
        </label>
        <section
          className="support-template-preview"
          aria-label={m['support_email.templates.preview']()}
        >
          <p className="text-muted-foreground text-xs font-medium">
            {m['support_email.templates.preview']()}
          </p>
          <h3>{subject}</h3>
          <p className="support-template-preview-body">{body}</p>
        </section>
        <p className="text-muted-foreground text-xs leading-relaxed">
          {m['support_email.templates.placeholder_note']()}
        </p>
        <Button
          type="button"
          className="w-full"
          disabled={disabled}
          onClick={() => (hasDraft() ? setConfirm(true) : apply())}
        >
          {m['support_email.templates.apply']()}
        </Button>
        <p className="text-muted-foreground text-xs leading-relaxed">
          {m['support_email.templates.draft_note']()}
        </p>
      </fieldset>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {m['support_email.templates.replace_title']()}
            </DialogTitle>
            <DialogDescription>
              {m['support_email.templates.replace_note']()}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirm(false)}>
              {m['support_email.templates.cancel']()}
            </Button>
            <Button disabled={disabled} onClick={apply}>
              {m['support_email.templates.replace']()}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </aside>
  );
}
