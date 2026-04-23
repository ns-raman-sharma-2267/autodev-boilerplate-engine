import type { Request, Response } from 'express';

export class HealthController {
  /**
   * Returns service liveness information for monitoring and readiness checks.
   */
  static check(_request: Request, response: Response): void {
    response.json({
      service: 'auto-dev-boilerplate-engine',
      status: 'ok',
    });
  }
}
