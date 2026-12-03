import nodemailer, { Transporter } from 'nodemailer';
import fs from 'fs-extra';
import path from 'path';

export interface SentEmailRecord {
  id: string;
  to: string;
  subject: string;
  type: 'verification' | 'welcome' | 'general';
  verificationLink?: string;
  sentAt: string;
  status: 'sent' | 'simulated' | 'failed';
  previewText?: string;
  error?: string;
}

const DB_DIR = path.resolve(process.cwd(), '../data');
const SENT_EMAILS_FILE = path.join(DB_DIR, 'sent_emails.json');

class EmailService {
  private transporter: Transporter | null = null;
  private sentEmails: SentEmailRecord[] = [];

  constructor() {
    fs.ensureDirSync(DB_DIR);
    this.loadSentEmails();
    this.initTransporter();
  }

  private loadSentEmails() {
    if (fs.existsSync(SENT_EMAILS_FILE)) {
      try {
        this.sentEmails = fs.readJsonSync(SENT_EMAILS_FILE);
      } catch {
        this.sentEmails = [];
      }
    }
  }

  private saveSentEmails() {
    try {
      fs.writeJsonSync(SENT_EMAILS_FILE, this.sentEmails.slice(-100), { spaces: 2 });
    } catch (err) {
      console.error('[EmailService] Failed to save sent emails:', err);
    }
  }

  private initTransporter() {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT) || 587;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (host && user && pass) {
      try {
        this.transporter = nodemailer.createTransport({
          host,
          port,
          secure: port === 465,
          auth: { user, pass }
        });
        console.log(`[EmailService] Connected to SMTP server ${host}:${port}`);
      } catch (err) {
        console.warn('[EmailService] Failed to initialize SMTP transport, using simulation mode:', err);
        this.transporter = null;
      }
    } else {
      // In development or when SMTP is not set, simulate email delivery with full archiving and link logging
      console.log('[EmailService] SMTP credentials not specified in env. Using simulated dispatch with storage to data/sent_emails.json.');
    }
  }

  /**
   * Dispatches an account activation email containing the verification link.
   */
  public async sendVerificationEmail(
    to: string,
    name: string,
    verificationToken: string,
    baseUrl: string = 'http://localhost:3001'
  ): Promise<{ success: boolean; verificationLink: string; messageId?: string }> {
    const verificationLink = `${baseUrl}/api/auth/verify-email?token=${verificationToken}`;
    const subject = 'Activate your EmbedXLab account — ChipCraftLab';

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #090d13; color: #f0f6fc; margin: 0; padding: 30px 15px; }
    .container { max-width: 600px; margin: 0 auto; background-color: #161b22; border: 1px solid #30363d; border-radius: 12px; overflow: hidden; box-shadow: 0 12px 36px rgba(0,0,0,0.5); }
    .header { background: linear-gradient(135deg, rgba(88,166,255,0.15) 0%, rgba(168,85,247,0.15) 100%); border-bottom: 1px solid #30363d; padding: 28px; text-align: center; }
    .brand { font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px; }
    .brand span { color: #58a6ff; }
    .subbrand { font-size: 11px; color: #8b949e; letter-spacing: 1px; margin-top: 4px; text-transform: uppercase; }
    .body { padding: 32px 28px; font-size: 14px; line-height: 1.6; color: #c9d1d9; }
    .btn-container { text-align: center; margin: 30px 0; }
    .btn { display: inline-block; background: linear-gradient(135deg, #1f6feb 0%, #238636 100%); color: #ffffff !important; text-decoration: none; font-weight: 700; font-size: 14px; padding: 14px 32px; border-radius: 8px; box-shadow: 0 4px 14px rgba(31,111,235,0.4); }
    .link-fallback { word-break: break-all; font-size: 12px; color: #58a6ff; background: rgba(88,166,255,0.08); padding: 12px; border-radius: 6px; border: 1px solid rgba(88,166,255,0.2); }
    .footer { background-color: #0d1117; border-top: 1px solid #21262d; padding: 20px; text-align: center; font-size: 11px; color: #8b949e; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="brand">EmbedX<span>Lab</span></div>
      <div class="subbrand">By ChipCraftLab • Embedded Silicon Cloud IDE</div>
    </div>
    <div class="body">
      <h2 style="color: #ffffff; font-size: 18px; margin-top: 0;">Welcome, ${name}!</h2>
      <p>Thank you for creating an account on <strong>EmbedXLab</strong>. To complete your registration and activate your development workspace, please verify your email address.</p>
      
      <div class="btn-container">
        <a href="${verificationLink}" class="btn" target="_blank">Activate Account &amp; Verify Email</a>
      </div>

      <p style="font-size: 13px; color: #8b949e;">If the button above does not work, please copy and paste the following verification URL directly into your web browser:</p>
      <div class="link-fallback">${verificationLink}</div>

      <p style="font-size: 12px; color: #8b949e; margin-top: 24px;">This activation link will expire in <strong>24 hours</strong>. If you did not create an account on EmbedXLab, please disregard this email.</p>
    </div>
    <div class="footer">
      <div>Copyright &copy; 2026 Naina Sharma / ChipCraftLab. All rights reserved.</div>
      <div style="margin-top: 6px;">Secure Bare-Metal C++ &amp; ARM Cortex-M Development Platform</div>
    </div>
  </div>
</body>
</html>
    `;

    const text = `
Welcome to EmbedXLab by ChipCraftLab, ${name}!

Thank you for creating an account. Please activate your account by visiting the verification link below:

${verificationLink}

This link is valid for 24 hours.

Copyright (c) 2026 Naina Sharma / ChipCraftLab. All rights reserved.
    `;

    let status: 'sent' | 'simulated' | 'failed' = 'simulated';
    let errorMsg: string | undefined;

    if (this.transporter) {
      try {
        await this.transporter.sendMail({
          from: process.env.SMTP_FROM || '"EmbedXLab Security" <no-reply@embedxlab.io>',
          to,
          subject,
          text,
          html
        });
        status = 'sent';
      } catch (err: any) {
        console.error('[EmailService] SMTP error sending verification email:', err);
        status = 'failed';
        errorMsg = err.message;
      }
    }

    const record: SentEmailRecord = {
      id: `mail_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      to,
      subject,
      type: 'verification',
      verificationLink,
      sentAt: new Date().toISOString(),
      status,
      previewText: `Activation link for ${name}: ${verificationLink}`,
      error: errorMsg
    };

    this.sentEmails.push(record);
    this.saveSentEmails();

    console.log(`\n================== [EMAIL DISPATCH] ==================`);
    console.log(`[To]: ${to}`);
    console.log(`[Subject]: ${subject}`);
    console.log(`[Status]: ${status.toUpperCase()}`);
    console.log(`[Verification Link]: ${verificationLink}`);
    console.log(`======================================================\n`);

    return {
      success: status !== 'failed',
      verificationLink
    };
  }

  /**
   * Dispatches a welcome email for newly provisioned Google OAuth users.
   */
  public async sendWelcomeEmail(
    to: string,
    name: string,
    frontendUrl: string = 'http://localhost:5173'
  ): Promise<{ success: boolean }> {
    const subject = 'Welcome to EmbedXLab Cloud IDE — ChipCraftLab';

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #090d13; color: #f0f6fc; margin: 0; padding: 30px 15px; }
    .container { max-width: 600px; margin: 0 auto; background-color: #161b22; border: 1px solid #30363d; border-radius: 12px; overflow: hidden; box-shadow: 0 12px 36px rgba(0,0,0,0.5); }
    .header { background: linear-gradient(135deg, rgba(66,133,244,0.15) 0%, rgba(52,168,83,0.15) 100%); border-bottom: 1px solid #30363d; padding: 28px; text-align: center; }
    .brand { font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px; }
    .brand span { color: #58a6ff; }
    .subbrand { font-size: 11px; color: #8b949e; letter-spacing: 1px; margin-top: 4px; text-transform: uppercase; }
    .body { padding: 32px 28px; font-size: 14px; line-height: 1.6; color: #c9d1d9; }
    .feature-box { background: rgba(255,255,255,0.03); border: 1px solid #30363d; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .feature-item { margin: 8px 0; font-size: 13px; color: #f0f6fc; display: flex; align-items: center; }
    .btn-container { text-align: center; margin: 28px 0; }
    .btn { display: inline-block; background: linear-gradient(135deg, #1f6feb 0%, #a855f7 100%); color: #ffffff !important; text-decoration: none; font-weight: 700; font-size: 14px; padding: 14px 32px; border-radius: 8px; box-shadow: 0 4px 14px rgba(31,111,235,0.4); }
    .footer { background-color: #0d1117; border-top: 1px solid #21262d; padding: 20px; text-align: center; font-size: 11px; color: #8b949e; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="brand">EmbedX<span>Lab</span></div>
      <div class="subbrand">By ChipCraftLab • Google Account Activated</div>
    </div>
    <div class="body">
      <h2 style="color: #ffffff; font-size: 18px; margin-top: 0;">Welcome, ${name}!</h2>
      <p>Your Google account has been verified and registered with <strong>EmbedXLab</strong>. Your embedded firmware engineering workspace is now active and ready for use.</p>
      
      <div class="feature-box">
        <div style="font-weight: 600; color: #58a6ff; margin-bottom: 8px; font-size: 13px;">YOUR WORKSPACE INCLUDES:</div>
        <div class="feature-item">🚀 <strong>ARM GCC 14.2 Toolchain</strong>: Sub-second bare-metal builds with Ninja parallel compilation</div>
        <div class="feature-item">⚡ <strong>WebSerial Flashing</strong>: Direct USB flashing to ST-Link, DAPLink, and ESP32 directly from Chrome</div>
        <div class="feature-item">🐞 <strong>Hardware Debugger</strong>: Live PyOCD GDB sessions with real-time SVD register bitfields</div>
        <div class="feature-item">📊 <strong>200kHz Oscilloscope</strong>: Real-time telemetry waveform plotter</div>
      </div>

      <div class="btn-container">
        <a href="${frontendUrl}" class="btn" target="_blank">Launch EmbedXLab Workspace</a>
      </div>

      <p style="font-size: 12px; color: #8b949e;">If you have any questions or need assistance, check our in-IDE documentation or contact the ChipCraftLab team.</p>
    </div>
    <div class="footer">
      <div>Copyright &copy; 2026 Naina Sharma / ChipCraftLab. All rights reserved.</div>
      <div style="margin-top: 6px;">Zero Toolchain Setup • Physical Silicon in the Cloud</div>
    </div>
  </div>
</body>
</html>
    `;

    const text = `
Welcome to EmbedXLab by ChipCraftLab, ${name}!

Your Google account is verified and your development workspace is active.
Launch your workspace at: ${frontendUrl}

Copyright (c) 2026 Naina Sharma / ChipCraftLab. All rights reserved.
    `;

    let status: 'sent' | 'simulated' | 'failed' = 'simulated';
    let errorMsg: string | undefined;

    if (this.transporter) {
      try {
        await this.transporter.sendMail({
          from: process.env.SMTP_FROM || '"EmbedXLab Security" <no-reply@embedxlab.io>',
          to,
          subject,
          text,
          html
        });
        status = 'sent';
      } catch (err: any) {
        console.error('[EmailService] SMTP error sending welcome email:', err);
        status = 'failed';
        errorMsg = err.message;
      }
    }

    const record: SentEmailRecord = {
      id: `mail_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      to,
      subject,
      type: 'welcome',
      sentAt: new Date().toISOString(),
      status,
      previewText: `Welcome email for Google user ${name}`,
      error: errorMsg
    };

    this.sentEmails.push(record);
    this.saveSentEmails();

    console.log(`\n================== [WELCOME EMAIL DISPATCH] ==================`);
    console.log(`[To]: ${to}`);
    console.log(`[Subject]: ${subject}`);
    console.log(`[Status]: ${status.toUpperCase()} (Google Pre-Verified Account)`);
    console.log(`==============================================================\n`);

    return { success: status !== 'failed' };
  }

  public getSentEmails(): SentEmailRecord[] {
    return this.sentEmails;
  }
}

export const emailService = new EmailService();
