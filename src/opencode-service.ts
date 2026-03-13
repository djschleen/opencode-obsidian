import { OpencodeClient, Session } from '@opencode-ai/sdk';

export class OpenCodeService {
  public sdk: OpencodeClient;

  constructor(sdk: OpencodeClient) {
    this.sdk = sdk;
  }

  async createSession(): Promise<Session | undefined> {
    const { data } = await this.sdk.session.create();
    return data;
  }

  async sendMessage(sessionId: string, message: string): Promise<any> {
    const { data } = await this.sdk.session.prompt({
      path: {
        id: sessionId,
      },
      body: {
        parts: [{ type: 'text', text: message }],
      }
    });
    return data;
  }

  async healthCheck(): Promise<void> {
    await this.sdk.project.current();
  }
}
