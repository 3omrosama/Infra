import { Router, Response } from 'express';
import { store } from '../db/store.js';
import { authenticateToken, requireRole, AuthenticatedRequest } from '../auth.js';
import { logAuditAction } from '../monitoring/audit.js';
import { monitoringPoller } from '../monitoring/poller.js';
import { encryptSecret } from '../crypto.js';
import { sendSmtpMessage } from '../monitoring/notifier.js';

const router = Router();

// Get settings
router.get('/', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const { smtpPasswordEncrypted, smtpPasswordIv, smtpPasswordTag, ...safeSettings } = store.settings;
  res.json({ ...safeSettings, smtpPasswordConfigured: Boolean(smtpPasswordEncrypted) });
});

// Update settings (Admin only)
router.put('/', authenticateToken, requireRole('ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  const { 
    pollIntervalSec, 
    metricRetentionDays, 
    demoMode, 
    webhookUrl, 
    emailAlertsEnabled, 
    smtpHost, 
    smtpPort, 
    smtpUser, 
    smtpFrom, 
    smtpTo,
    smtpSecure,
    smtpPassword,
    autoResolveMinutes 
  } = req.body;

  if (pollIntervalSec) store.settings.pollIntervalSec = Math.max(5, parseInt(pollIntervalSec, 10));
  if (metricRetentionDays) store.settings.metricRetentionDays = parseInt(metricRetentionDays, 10);
  if (demoMode !== undefined) store.settings.demoMode = Boolean(demoMode);
  if (webhookUrl !== undefined) store.settings.webhookUrl = webhookUrl;
  if (emailAlertsEnabled !== undefined) store.settings.emailAlertsEnabled = Boolean(emailAlertsEnabled);
  if (smtpHost !== undefined) store.settings.smtpHost = smtpHost;
  if (smtpPort !== undefined) store.settings.smtpPort = parseInt(smtpPort, 10);
  if (smtpUser !== undefined) store.settings.smtpUser = smtpUser;
  if (smtpFrom !== undefined) store.settings.smtpFrom = smtpFrom;
  if (smtpTo !== undefined) store.settings.smtpTo = smtpTo;
  if (smtpSecure !== undefined) store.settings.smtpSecure = Boolean(smtpSecure);
  if (smtpPassword) {
    const encrypted = encryptSecret(smtpPassword);
    store.settings.smtpPasswordEncrypted = encrypted.encrypted;
    store.settings.smtpPasswordIv = encrypted.iv;
    store.settings.smtpPasswordTag = encrypted.tag;
  }
  if (autoResolveMinutes) store.settings.autoResolveMinutes = parseInt(autoResolveMinutes, 10);

  // Persist to PostgreSQL
  await store.saveSettings(store.settings);

  // Restart monitoring poller with new interval
  monitoringPoller.start();

  logAuditAction({
    userId: req.user?.id,
    username: req.user?.username,
    action: 'SYSTEM_CONFIG_UPDATE',
    resourceType: 'SETTINGS',
    details: `Updated system settings (Poll interval: ${store.settings.pollIntervalSec}s, Demo mode: ${store.settings.demoMode})`,
    ipAddress: req.ip,
    status: 'SUCCESS'
  });

  const { smtpPasswordEncrypted, smtpPasswordIv, smtpPasswordTag, ...safeSettings } = store.settings;
  res.json({ ...safeSettings, smtpPasswordConfigured: Boolean(smtpPasswordEncrypted) });
});

router.post('/test-smtp', authenticateToken, requireRole('ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  const recipient = String(req.body?.recipient || store.settings.smtpTo || '').trim();
  if (!recipient) {
    res.status(400).json({ error: 'Enter a test recipient email address.' });
    return;
  }

  try {
    await sendSmtpMessage({
      to: recipient,
      subject: 'NOC Manager SMTP test',
      text: 'SMTP is configured correctly. This is a test message from NOC Manager.'
    }, req.body?.smtpPassword, {
      smtpHost: req.body?.smtpHost || store.settings.smtpHost,
      smtpPort: Number(req.body?.smtpPort) || store.settings.smtpPort,
      smtpSecure: req.body?.smtpSecure ?? store.settings.smtpSecure,
      smtpUser: req.body?.smtpUser ?? store.settings.smtpUser,
      smtpFrom: req.body?.smtpFrom || store.settings.smtpFrom
    });
    res.json({ success: true, message: `Test email sent to ${recipient}.` });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'SMTP test failed.' });
  }
});

// Re-seed demo infrastructure
router.post('/reset-demo', authenticateToken, requireRole('ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  await store.seedDemoData();

  logAuditAction({
    userId: req.user?.id,
    username: req.user?.username,
    action: 'SYSTEM_CONFIG_UPDATE',
    resourceType: 'DEMO_DATA',
    details: 'Reset and re-seeded demo infrastructure cluster topology',
    ipAddress: req.ip,
    status: 'SUCCESS'
  });

  res.json({ success: true, message: 'Demo infrastructure successfully reset' });
});

export default router;
