import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { EnvService } from '../config/env';
import { inflateRawSync } from 'node:zlib';

export interface ParsedDocumentResult {
  jobId: string;
  text: string;
  filename: string;
}

const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'png',
  'jpg',
  'jpeg',
  'tiff',
  'tif',
  'docx',
]);

@Injectable()
export class SarvamDocAiService {
  constructor(private readonly env: EnvService) {}

  private assertConfigured(): void {
    if (!this.env.sarvamConfigured) {
      throw new ServiceUnavailableException(
        'SARVAM_API_KEY is not set. Add it to .env to enable Sarvam Document AI.',
      );
    }
  }

  private async upstreamError(res: Response, api: string): Promise<never> {
    const body = await res.text().catch(() => '');
    throw new BadGatewayException(
      `Sarvam ${api} failed (${res.status}): ${body.slice(0, 400) || res.statusText}`,
    );
  }

  /**
   * Parses a PDF, image, or DOCX using Sarvam Document AI (`POST /doc-ai/v1/job/parse`),
   * polls until completion, and downloads the extracted Markdown text.
   */
  async parseDocument(
    file: Express.Multer.File,
    language = 'en-IN',
    contentType: 'printed' | 'handwritten' | 'mixed' = 'mixed',
  ): Promise<ParsedDocumentResult> {
    this.assertConfigured();
    if (!file?.buffer?.length) {
      throw new BadRequestException('A document file (PDF, PNG, JPEG, TIFF, DOCX) is required.');
    }

    const originalName = file.originalname || 'manual.pdf';
    const ext = (originalName.split('.').pop() || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw new BadRequestException(
        `Unsupported file type ".${ext}". Allowed: PDF, PNG, JPEG, TIFF, DOCX.`,
      );
    }

    const form = new FormData();
    const blob = new Blob([new Uint8Array(file.buffer)], {
      type: file.mimetype || 'application/octet-stream',
    });
    form.append('file', blob, originalName);
    form.append('language', language || 'en-IN');
    form.append('output_format', 'md');
    form.append('content_type', contentType);
    form.append('model', 'sarvam-vision-v1');

    const startRes = await fetch(`${this.env.sarvamBaseUrl}/doc-ai/v1/job/parse`, {
      method: 'POST',
      headers: { 'api-subscription-key': this.env.sarvamApiKey },
      body: form,
    });
    if (!startRes.ok) await this.upstreamError(startRes, 'Document AI parse');

    const startJson = (await startRes.json()) as { job_id?: string; status?: string };
    const jobId = startJson.job_id;
    if (!jobId) {
      throw new BadGatewayException('Sarvam Document AI did not return a job_id');
    }

    // Poll job status until terminal state
    let status = startJson.status ?? 'pending';
    const deadline = Date.now() + 90_000;
    while (
      status !== 'completed' &&
      status !== 'partially_completed' &&
      status !== 'failed' &&
      status !== 'rejected'
    ) {
      if (Date.now() > deadline) {
        throw new BadGatewayException('Sarvam Document AI timed out waiting for document parsing.');
      }
      await new Promise((r) => setTimeout(r, 1500));

      const pollRes = await fetch(`${this.env.sarvamBaseUrl}/doc-ai/v1/job/${jobId}/status`, {
        headers: { 'api-subscription-key': this.env.sarvamApiKey },
      });
      if (!pollRes.ok) await this.upstreamError(pollRes, 'Document AI status');
      const pollJson = (await pollRes.json()) as {
        status?: string;
        documents?: Array<{ error?: { message?: string; code?: string } }>;
      };
      status = pollJson.status ?? status;
      if (status === 'failed' || status === 'rejected') {
        const docErr = pollJson.documents?.find((d) => d.error?.message)?.error?.message;
        throw new BadGatewayException(
          `Sarvam Document AI ${status}: ${docErr ?? 'Could not parse document.'}`,
        );
      }
    }

    const dlMetaRes = await fetch(
      `${this.env.sarvamBaseUrl}/doc-ai/v1/job/${jobId}/download-url`,
      {
        headers: { 'api-subscription-key': this.env.sarvamApiKey },
      },
    );
    if (!dlMetaRes.ok) await this.upstreamError(dlMetaRes, 'Document AI download-url');
    const dlMeta = (await dlMetaRes.json()) as {
      download_url?: string;
      url?: string;
      downloadUrl?: string;
    };
    const downloadUrl = dlMeta.download_url ?? dlMeta.url ?? dlMeta.downloadUrl;
    if (!downloadUrl) {
      throw new BadGatewayException('Sarvam Document AI returned no download URL');
    }

    const contentRes = await fetch(downloadUrl);
    if (!contentRes.ok) {
      throw new BadGatewayException(`Failed to download parsed document (${contentRes.status})`);
    }
    const buf = Buffer.from(await contentRes.arrayBuffer());
    const rawText = this.extractTextFromDownload(buf).trim();
    if (!rawText) {
      throw new BadGatewayException('Sarvam Document AI extracted empty text from the document.');
    }

    return {
      jobId,
      text: rawText.slice(0, 14000),
      filename: originalName,
    };
  }

  /**
   * Sarvam Document AI download URLs return a ZIP archive containing `.md` files.
   * Extracts readable text from ZIP entries (methods 0 & 8) or returns plain UTF-8 text.
   */
  private extractTextFromDownload(buf: Buffer): string {
    if (buf.length < 4 || buf[0] !== 0x50 || buf[1] !== 0x4b) {
      return buf.toString('utf8');
    }

    const parts: string[] = [];
    // Locate End of Central Directory (0x06054b50) to reliably read entry sizes
    let eocdOffset = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
      if (buf.readUInt32LE(i) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }

    if (eocdOffset === -1) {
      return buf.toString('utf8');
    }

    const totalEntries = buf.readUInt16LE(eocdOffset + 10);
    let cdOffset = buf.readUInt32LE(eocdOffset + 16);

    for (let idx = 0; idx < totalEntries && cdOffset + 46 <= buf.length; idx++) {
      if (buf.readUInt32LE(cdOffset) !== 0x02014b50) break;
      const compression = buf.readUInt16LE(cdOffset + 10);
      const compressedSize = buf.readUInt32LE(cdOffset + 20);
      const nameLen = buf.readUInt16LE(cdOffset + 28);
      const extraLen = buf.readUInt16LE(cdOffset + 30);
      const commentLen = buf.readUInt16LE(cdOffset + 32);
      const localHeaderOffset = buf.readUInt32LE(cdOffset + 42);
      const fileName = buf.toString('utf8', cdOffset + 46, cdOffset + 46 + nameLen);

      cdOffset += 46 + nameLen + extraLen + commentLen;

      if (fileName.endsWith('/') || !/\.(md|txt|html|json)$/i.test(fileName)) continue;
      if (localHeaderOffset + 30 > buf.length) continue;

      const lhNameLen = buf.readUInt16LE(localHeaderOffset + 26);
      const lhExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
      const slice = buf.subarray(dataStart, dataStart + compressedSize);

      try {
        const content =
          compression === 0
            ? slice.toString('utf8')
            : compression === 8
            ? inflateRawSync(slice).toString('utf8')
            : '';
        if (content.trim()) parts.push(content.trim());
      } catch {
        // Skip unreadable entry
      }
    }

    return parts.join('\n\n');
  }
}
