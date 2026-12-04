import { toast as rawToast } from 'sonner';

import { localizeNotice } from './localized-notice';

type Title = Parameters<typeof rawToast.error>[0];
type Options = Parameters<typeof rawToast.error>[1];
function title(value: Title, error = false): Title {
  if (typeof value === 'string')
    return localizeNotice(value, undefined, error ? 'error' : 'preserve');
  if (typeof value === 'function')
    return () => {
      const rendered = value();
      return typeof rendered === 'string'
        ? localizeNotice(rendered, undefined, error ? 'error' : 'preserve')
        : rendered;
    };
  return value;
}
function options(value: Options, error = false): Options {
  if (!value) return value;
  return {
    ...value,
    ...(typeof value.description === 'string'
      ? { description: title(value.description, error) }
      : {}),
  };
}

/** Same Sonner API, translated at the final display boundary only. */
export const toast: typeof rawToast = Object.assign(
  (message: Title, value?: Options) => rawToast(title(message), options(value)),
  rawToast,
  {
    error: (message: Title, value?: Options) =>
      rawToast.error(title(message, true), options(value, true)),
    success: (message: Title, value?: Options) =>
      rawToast.success(title(message), options(value)),
    warning: (message: Title, value?: Options) =>
      rawToast.warning(title(message), options(value)),
    info: (message: Title, value?: Options) =>
      rawToast.info(title(message), options(value)),
    loading: (message: Title, value?: Options) =>
      rawToast.loading(title(message), options(value)),
    message: (message: Title, value?: Options) =>
      rawToast.message(title(message), options(value)),
  }
);
