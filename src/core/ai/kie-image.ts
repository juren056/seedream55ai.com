import { sanitizeProviderError } from '@/lib/generation-errors';

import { buildKieImageRequest } from './kie-image-routing';
import {
  AITaskStatus,
  type AIGenerateParams,
  type AIProvider,
  type AITaskResult,
  type SaveFilesFunction,
} from './types';

type KieEnvelope = { code: number; data?: unknown; msg?: string };
type KieRecord = {
  taskId?: string;
  state?: string;
  resultJson?: string;
  failCode?: string;
  failMsg?: string;
};
export class KieImageProvider implements AIProvider {
  readonly name = 'kie';
  constructor(
    public configs: {
      apiKey: string;
      saveFiles?: SaveFilesFunction;
      customStorage?: boolean;
    }
  ) {}

  private async request(path: string, body?: unknown): Promise<unknown> {
    const response = await fetch(`https://api.kie.ai/api/v1/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${this.configs.apiKey}`,
        'Content-Type': 'application/json',
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(20_000),
    });
    if (body && response.status >= 500)
      throw new Error(
        `Kie submission outcome unknown (${response.status}); no request_id`
      );
    if (!response.ok)
      throw new Error(`Kie request failed (${response.status})`);
    let envelope: KieEnvelope;
    try {
      envelope = (await response.json()) as KieEnvelope;
    } catch {
      throw new Error(
        body
          ? 'Kie submission outcome unknown; no request_id'
          : 'Invalid Kie status response'
      );
    }
    if (envelope.code !== 200) {
      const detail =
        typeof envelope.msg === 'string'
          ? sanitizeProviderError(
              envelope.msg
                .split(this.configs.apiKey)
                .join('[redacted]')
                .slice(0, 400)
            )
          : '';
      throw new Error(
        `Kie request rejected (${Number(envelope.code) || 'invalid response'}): ${detail}`
      );
    }
    return envelope.data;
  }

  /** Read-only credential/IP access check. Does not submit or charge generation. */
  async balance() {
    const value = await this.request('chat/credit');
    if (typeof value !== 'number' || !Number.isFinite(value))
      throw new Error('Invalid Kie balance response');
    return value;
  }

  async generate({
    params,
  }: {
    params: AIGenerateParams;
  }): Promise<AITaskResult> {
    const payload = buildKieImageRequest(params);
    if (!payload)
      throw new Error(
        'This image request cannot be mapped to Kie without changing its settings'
      );
    // Never forward the Fal webhook; polling uses the provider stored on the task.
    const data = (await this.request('jobs/createTask', payload)) as
      | KieRecord
      | undefined;
    if (!data || typeof data.taskId !== 'string' || !data.taskId)
      throw new Error('Kie submission outcome unknown; no request_id/taskId');
    return {
      taskId: data.taskId,
      taskStatus: AITaskStatus.PENDING,
      taskResult: {
        taskId: data.taskId,
        model: payload.model,
        outputFormat: payload.input.output_format || 'png',
      },
    };
  }

  async query({
    taskId,
    taskResult,
  }: {
    taskId: string;
    taskResult?: unknown;
  }): Promise<AITaskResult> {
    const data = (await this.request(
      `jobs/recordInfo?taskId=${encodeURIComponent(taskId)}`
    )) as KieRecord | undefined;
    if (!data || (data.taskId && data.taskId !== taskId))
      throw new Error('Invalid Kie task response');
    const statuses: Record<string, AITaskStatus> = {
      waiting: AITaskStatus.PENDING,
      queuing: AITaskStatus.PENDING,
      generating: AITaskStatus.PROCESSING,
      success: AITaskStatus.SUCCESS,
      fail: AITaskStatus.FAILED,
    };
    const taskStatus = statuses[data.state || ''];
    if (!taskStatus) throw new Error('Unknown Kie task status');
    if (taskStatus === AITaskStatus.FAILED) {
      const failure = sanitizeProviderError(
        String(data.failMsg || 'Image generation failed')
          .split(this.configs.apiKey)
          .join('[redacted]')
      );
      return {
        taskId,
        taskStatus,
        taskInfo: {
          status: data.state,
          errorCode: data.failCode,
          errorMessage: failure,
        },
        taskResult: { errorCode: data.failCode, errorMessage: failure },
      };
    }
    if (taskStatus !== AITaskStatus.SUCCESS)
      return { taskId, taskStatus, taskInfo: { status: data.state } };
    let urls: unknown;
    try {
      urls = JSON.parse(data.resultJson || '{}').resultUrls;
    } catch {
      throw new Error('Invalid Kie result JSON');
    }
    if (
      !Array.isArray(urls) ||
      urls.length !== 1 ||
      urls.some((url) => typeof url !== 'string' || !/^https:\/\//.test(url))
    )
      throw new Error('Invalid Kie image result');
    let images = (urls as string[]).map((imageUrl) => ({ imageUrl }));
    if (this.configs.customStorage && this.configs.saveFiles) {
      const format =
        taskResult &&
        typeof taskResult === 'object' &&
        'outputFormat' in taskResult
          ? taskResult.outputFormat
          : undefined;
      const jpeg = format === 'jpg' || format === 'jpeg';
      const files = await this.configs.saveFiles(
        images.map(({ imageUrl }, index) => ({
          url: imageUrl,
          key: `kie/image/${crypto.randomUUID()}.${jpeg ? 'jpg' : 'png'}`,
          contentType: jpeg ? 'image/jpeg' : 'image/png',
          type: 'image',
          index,
        }))
      );
      if (
        !files ||
        files.length !== images.length ||
        files.some((file) => !file.url)
      )
        throw new Error('Failed to persist Kie image');
      images = files.map((file) => ({ imageUrl: file.url }));
    }
    return {
      taskId,
      taskStatus,
      taskInfo: { status: 'success', images },
      taskResult: { images },
    };
  }
}
