import { Request, Response, NextFunction } from 'express';
import { processApprovalAction } from '../../services/candidates/processApprovalAction';
import { logger } from '../../utils/logger';

export async function emailActionHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.query.token as string;
    const action = (req.query.action as string)?.toLowerCase();

    if (!token || !action || !['confirm', 'hold'].includes(action)) {
      return res.status(400).send(renderPage('Invalid Link', 'This approval link is malformed.', false));
    }

    const result = await processApprovalAction(token, action as 'confirm' | 'hold');

    if (result.action === 'hold') {
      return res.status(200).send(
        renderPage('Scheduling Held', 'No scheduling link was sent to the candidate. You can approve again from the Control Panel.', true)
      );
    }

    return res.status(200).send(
      renderPage(
        'Scheduling Link Sent',
        `A unique booking link was generated and sent to the candidate.<br><br><a href="${result.bookingUrl}" style="color:#7c9eff">Preview booking page</a>`,
        true
      )
    );
  } catch (error: any) {
    logger.error('Email action webhook failed', error);
    const message = error.message || 'Something went wrong processing this link.';
    return res.status(error.statusCode || 500).send(renderPage('Action Failed', message, false));
  }
}

function renderPage(title: string, message: string, success: boolean): string {
  const color = success ? '#4ade80' : '#f87171';
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${title}</title>
  <style>body{font-family:system-ui;background:#0f1117;color:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
  .card{background:#1a1d27;border:1px solid #2d3348;border-radius:12px;padding:2rem;max-width:480px;text-align:center}
  h1{color:${color};font-size:1.5rem}p{color:#94a3b8;line-height:1.6}a{color:#7c9eff}</style></head>
  <body><div class="card"><h1>${title}</h1><p>${message}</p></div></body></html>`;
}
