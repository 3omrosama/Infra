import { store } from '../db/store.js';
import { Alert, NotificationItem, AlertSeverity } from '../../src/types/index.js';
import nodemailer from 'nodemailer';
import { decryptSecret } from '../crypto.js';

export async function sendSmtpMessage(message: { to: string; subject: string; text: string }, passwordOverride?: string, overrides: Partial<typeof store.settings> = {}) {
  const { smtpHost, smtpPort, smtpSecure, smtpUser, smtpFrom, smtpPasswordEncrypted, smtpPasswordIv, smtpPasswordTag } = { ...store.settings, ...overrides };
  if (!smtpHost || !smtpPort || !smtpFrom) throw new Error('Configure the SMTP host, port, and sender first.');
  const password = passwordOverride || decryptSecret(smtpPasswordEncrypted || '', smtpPasswordIv || '', smtpPasswordTag || '');
  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: Boolean(smtpSecure),
    auth: smtpUser ? { user: smtpUser, pass: password } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
  await transporter.sendMail({ from: smtpFrom, to: message.to, subject: message.subject, text: message.text });
}

export async function dispatchNotification(alert: Alert) {
  // 1. In-App Notification
  const notif: NotificationItem = {
    id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    title: alert.title,
    message: alert.message,
    severity: alert.severity,
    isRead: false,
    channel: 'IN_APP',
    payload: { alertId: alert.id, source: alert.source },
    createdAt: new Date().toISOString()
  };
  store.saveNotification(notif);

  // 2. Webhook Notification (if configured)
  const webhookUrl = store.settings.webhookUrl;
  if (webhookUrl && webhookUrl.startsWith('http')) {
    try {
      const payload = {
        event: 'infrastructure.alert',
        timestamp: new Date().toISOString(),
        alert: {
          id: alert.id,
          title: alert.title,
          message: alert.message,
          severity: alert.severity,
          source: alert.source,
          resourceType: alert.resourceType,
          resourceId: alert.resourceId,
          valueObserved: alert.valueObserved,
          threshold: alert.threshold
        }
      };

      fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).catch(err => {
        console.warn(`[Notifier] Webhook dispatch warning: ${err.message}`);
      });
    } catch (err) {
      console.error('[Notifier] Webhook dispatch error:', err);
    }
  }

  // 3. Email Notification (if configured)
  if (store.settings.emailAlertsEnabled && store.settings.smtpHost && store.settings.smtpTo) {
    sendSmtpMessage({
      to: store.settings.smtpTo,
      subject: `[${alert.severity}] ${alert.title}`,
      text: `${alert.message}\n\nSource: ${alert.source}\nAlert ID: ${alert.id}`
    }).catch(err => console.error(`[Notifier] SMTP dispatch failed: ${err.message}`));
  }
}
