import { isMagi2Model } from '@/config/magi2';
import { sanitizeProviderError } from '@/lib/generation-errors';

import {
  AIMediaType,
  AITaskStatus,
  type AIGenerateParams,
  type AIProvider,
  type AITaskResult,
  type UploadFileFunction,
} from './types';

/** Separate from Kie's image/Sora adapters: MAGI uses duration, not n_frames. */
export class KieMagiProvider implements AIProvider {
  readonly name = 'kie-magi';
  constructor(
    public configs: { apiKey: string; uploadFile: UploadFileFunction }
  ) {}
  private async request(
    path: string,
    body?: unknown
  ): Promise<Record<string, any>> {
    let response: Response;
    try {
      response = await fetch(`https://api.kie.ai/api/v1/${path}`, {
        method: body ? 'POST' : 'GET',
        headers: {
          Authorization: `Bearer ${this.configs.apiKey}`,
          'Content-Type': 'application/json',
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      throw new Error(
        body
          ? 'Kie submission outcome unknown; no request_id'
          : 'Kie status temporarily unavailable'
      );
    }
    if (body && response.status >= 500)
      throw new Error('Kie submission outcome unknown; no request_id');
    if (!response.ok)
      throw new Error(`Kie request rejected (${response.status})`);
    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error(
        body
          ? 'Kie submission outcome unknown; no request_id'
          : 'Invalid Kie status response'
      );
    }
    if (data.code !== 200)
      throw new Error(
        `Kie request rejected: ${sanitizeProviderError(
          String(data.msg || 'Provider rejected request')
            .replaceAll(this.configs.apiKey, '[redacted]')
            .slice(0, 300)
        )}`
      );
    return data.data;
  }
  async generate({
    params,
  }: {
    params: AIGenerateParams;
  }): Promise<AITaskResult> {
    if (params.mediaType !== AIMediaType.VIDEO || !isMagi2Model(params.model))
      throw new Error('Unsupported MAGI-2 request');
    const data = await this.request('jobs/createTask', {
      model: params.model,
      input: { ...params.options, prompt: params.prompt },
    });
    if (!data?.taskId || typeof data.taskId !== 'string')
      throw new Error('Kie submission outcome unknown; no request_id');
    return {
      taskId: data.taskId,
      taskStatus: AITaskStatus.PENDING,
      taskResult: { taskId: data.taskId },
    };
  }
  async query({ taskId }: { taskId: string }): Promise<AITaskResult> {
    const data = await this.request(
      `jobs/recordInfo?taskId=${encodeURIComponent(taskId)}`
    );
    if (!data || (data.taskId && data.taskId !== taskId))
      throw new Error('Invalid Kie task identity');
    if (data.state === 'fail')
      return {
        taskId,
        taskStatus: AITaskStatus.FAILED,
        taskInfo: {
          errorMessage: sanitizeProviderError(
            String(data.failMsg || 'Video generation failed').replaceAll(
              this.configs.apiKey,
              '[redacted]'
            )
          ),
        },
      };
    if (['waiting', 'queuing', 'generating'].includes(data.state))
      return {
        taskId,
        taskStatus:
          data.state === 'generating'
            ? AITaskStatus.PROCESSING
            : AITaskStatus.PENDING,
      };
    if (data.state !== 'success') throw new Error('Unknown Kie task state');
    const urls = JSON.parse(data.resultJson || '{}').resultUrls;
    if (
      !Array.isArray(urls) ||
      urls.length !== 1 ||
      typeof urls[0] !== 'string'
    )
      throw new Error('Invalid Kie video output');
    const url = new URL(urls[0]);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      !['kie.ai', 'tempfile.ai', 'aiquickdraw.com'].some(
        (host) => url.hostname === host || url.hostname.endsWith(`.${host}`)
      )
    )
      throw new Error('Unrecognized Kie media host');
    const response = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(60_000),
    });
    if (
      !response.ok ||
      !response.body ||
      !response.headers.get('content-type')?.startsWith('video/')
    )
      throw new Error('Video storage pending');
    const reader = response.body.getReader(),
      parts: Uint8Array[] = [];
    let length = 0;
    try {
      while (true) {
        const next = await reader.read();
        if (next.done) break;
        length += next.value.length;
        if (length > 64 * 1024 ** 2)
          throw new Error('Video exceeds storage limit');
        parts.push(next.value);
      }
    } finally {
      await reader.cancel().catch(() => undefined);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const part of parts) {
      bytes.set(part, offset);
      offset += part.length;
    }
    if (length < 12 || new TextDecoder().decode(bytes.slice(4, 8)) !== 'ftyp')
      throw new Error('Invalid MP4 bytes');
    const saved = await this.configs.uploadFile({
      body: bytes,
      key: `kie/video/${encodeURIComponent(taskId)}.mp4`,
      contentType: 'video/mp4',
    });
    const videos = [{ videoUrl: saved.url }];
    return {
      taskId,
      taskStatus: AITaskStatus.SUCCESS,
      taskInfo: { videos },
      taskResult: { videos },
    };
  }
}
