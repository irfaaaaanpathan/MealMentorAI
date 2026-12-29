import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { query } from '../config/database.js';
import { ensureSchema } from '../database/ensureSchema.js';
import * as UserModel from '../models/userModel.js';
import { generateToken } from '../middleware/auth.js';
import { formatProfile } from './profileController.js';

let cachedCerts = null;
let cachedCertsExpiry = 0;

async function getFirebasePublicCerts() {
  if (cachedCerts && Date.now() < cachedCertsExpiry) {
    return cachedCerts;
  }
  const res = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!res.ok) {
    throw new Error('Could not fetch Firebase public certificates');
  }
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSec = maxAgeMatch ? parseInt(maxAgeMatch[1], 10) : 3600;
  cachedCerts = await res.json();
  cachedCertsExpiry = Date.now() + maxAgeSec * 1000;
  return cachedCerts;
}

async function verifyFirebaseIdToken(idToken) {
  const decodedHeader = jwt.decode(idToken, { complete: true });
  const kid = decodedHeader?.header?.kid;
  if (!kid) throw new Error('Invalid Firebase token header');

  const certs = await getFirebasePublicCerts();
  const cert = certs[kid];
  if (!cert) throw new Error('Unknown Firebase signing key');

  const payload = jwt.verify(idToken, cert, {
    algorithms: ['RS256'],
    audience: 'mealmentorai21',
    issuer: 'https://securetoken.google.com/mealmentorai21',
  });
  return payload;
}

/**
 * POST /api/auth/register
 */
export async function register(req, res) {
  try {
    const { fullName, email, phone, password } = req.body;

    const existing = await UserModel.findByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const user = await UserModel.createUser({ fullName, email, phone, password });
    const token = generateToken({ id: user.id, email: user.email });

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    if (error.code === '23505') {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    res.status(500).json({ error: 'Failed to create account. Please try again.' });
  }
}

/**
 * POST /api/auth/login
 */
export async function login(req, res) {
  try {
    const { email, password } = req.body;

    const user = await UserModel.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const validPassword = await UserModel.verifyPassword(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = generateToken({ id: user.id, email: user.email });

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone,
        onboardingCompleted: user.onboarding_completed,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
}

/**
 * POST /api/auth/firebase
 * Exchange a Firebase Auth session (Google or Email/Password) for an Azure PostgreSQL JWT.
 */
export async function firebaseSync(req, res) {
  try {
    const { idToken, firebaseUid, email, fullName, photoURL } = req.body || {};

    let verifiedUid = firebaseUid || null;
    let verifiedEmail = email || null;
    let verifiedName = fullName || null;
    let verifiedPhoto = photoURL || null;

    if (idToken) {
      try {
        const claims = await verifyFirebaseIdToken(idToken);
        verifiedUid = claims.user_id || claims.sub || verifiedUid;
        verifiedEmail = claims.email || verifiedEmail;
        verifiedName = claims.name || verifiedName;
        verifiedPhoto = claims.picture || verifiedPhoto;
      } catch (verifyErr) {
        console.warn('Firebase token verification error:', verifyErr.message);
        return res.status(401).json({ error: 'Invalid Firebase ID token.' });
      }
    } else if (!verifiedUid || !verifiedEmail) {
      return res.status(400).json({ error: 'Firebase credentials are required.' });
    }

    const user = await UserModel.upsertFirebaseUser({
      firebaseUid: verifiedUid,
      email: verifiedEmail,
      fullName: verifiedName,
      photoURL: verifiedPhoto,
    });

    const token = generateToken({ id: user.id, email: user.email });

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        firebaseUid: user.firebase_uid,
        fullName: user.full_name,
        email: user.email,
        onboardingCompleted: user.onboarding_completed,
      },
      profile: formatProfile(user),
    });
  } catch (error) {
    console.error('Firebase sync auth error:', error);
    res.status(500).json({ error: 'Failed to synchronize profile with Azure' });
  }
}

/**
 * GET /api/auth/me — Verify token and return current user
 */
export async function getMe(req, res) {
  try {
    const user = await UserModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      user: formatProfile(user),
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ error: 'Failed to fetch user data' });
  }
}

/**
 * POST /api/auth/send-otp
 * Generates a 6-digit OTP stored in Azure PostgreSQL and sends it via Gmail SMTP or Resend.
 */
export async function sendOtp(req, res) {
  try {
    await ensureSchema();
    const { email, fullName } = req.body || {};
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({ error: 'Valid email address is required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const code = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await query(
      `INSERT INTO email_otps (email, code, expires_at, verified, created_at)
       VALUES ($1, $2, $3, false, CURRENT_TIMESTAMP)
       ON CONFLICT (email)
       DO UPDATE SET code = EXCLUDED.code, expires_at = EXCLUDED.expires_at, verified = false, created_at = CURRENT_TIMESTAMP`,
      [cleanEmail, code, expiresAt]
    );

    const htmlBody = `<div style="font-family:Segoe UI,Arial,sans-serif;padding:24px;background:#f8fafc;"><div style="max-width:480px;margin:auto;background:#ffffff;border-radius:16px;padding:28px;border:1px solid #e2e8f0;"><h2 style="color:#005c55;margin-top:0;">MealMentor AI Verification</h2><p>Hi ${fullName || 'there'},</p><p>Use this 6-digit verification code to complete your account setup:</p><div style="font-size:32px;font-weight:800;letter-spacing:8px;color:#005c55;background:#e6f4f1;padding:14px 20px;border-radius:12px;text-align:center;margin:20px 0;">${code}</div><p style="color:#64748b;font-size:13px;">This code expires in 10 minutes. Do not share it with anyone.</p></div></div>`;

    let emailSent = false;
    let deliveryError = null;

    // Option 1: Google / Gmail SMTP (App Password) via nodemailer
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    if (smtpUser && smtpPass) {
      try {
        const port = Number(process.env.SMTP_PORT || 465);
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || 'smtp.gmail.com',
          port,
          secure: port === 465,
          auth: {
            user: smtpUser.trim(),
            pass: smtpPass.replace(/\s+/g, ''),
          },
        });
        await transporter.sendMail({
          from: process.env.OTP_FROM_EMAIL || `MealMentor AI <${smtpUser.trim()}>`,
          to: cleanEmail,
          subject: `Your MealMentor AI Verification Code: ${code}`,
          text: `Your MealMentor AI 6-digit verification code is ${code}. It expires in 10 minutes.`,
          html: htmlBody,
        });
        emailSent = true;
      } catch (smtpErr) {
        console.error('SMTP OTP send error:', smtpErr.message);
        deliveryError = smtpErr.message;
      }
    }

    // Option 2: Resend API fallback if configured
    const resendKey = process.env.RESEND_API_KEY;
    if (!emailSent && resendKey && typeof fetch === 'function') {
      try {
        const fromAddr = process.env.OTP_FROM_EMAIL || 'MealMentor AI <onboarding@resend.dev>';
        const mailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${resendKey}`,
          },
          body: JSON.stringify({
            from: fromAddr,
            to: [cleanEmail],
            subject: `Your MealMentor AI Verification Code: ${code}`,
            html: htmlBody,
          }),
        });
        if (mailRes.ok) {
          emailSent = true;
        } else {
          const errText = await mailRes.text().catch(() => '');
          deliveryError = `Email API status ${mailRes.status}: ${errText}`;
        }
      } catch (mailErr) {
        deliveryError = mailErr.message;
      }
    }

    if (!emailSent) {
      return res.status(503).json({
        success: false,
        emailSent: false,
        error: smtpUser || resendKey
          ? `Could not send verification email (${deliveryError || 'SMTP error'}). Check Gmail App Password settings.`
          : 'Email OTP sender is not configured yet. Set SMTP_USER & SMTP_PASS (Google App Password) in Azure App Settings.',
      });
    }

    res.json({
      success: true,
      emailSent: true,
      deliveryMode: 'email',
      expiresInSeconds: 600,
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ error: 'Failed to generate OTP.' });
  }
}

/**
 * POST /api/auth/verify-otp
 */
export async function verifyOtp(req, res) {
  try {
    await ensureSchema();
    const { email, code } = req.body || {};
    if (!email || !code) {
      return res.status(400).json({ error: 'Email and 6-digit OTP code are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = String(code).trim();

    const result = await query(
      `SELECT code, expires_at FROM email_otps WHERE email = $1`,
      [cleanEmail]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'No active verification code found. Please tap Resend.' });
    }

    const row = result.rows[0];
    if (new Date(row.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'Verification code expired. Please tap Resend.' });
    }

    if (String(row.code).trim() !== cleanCode) {
      return res.status(400).json({ error: 'Invalid verification code. Please check and try again.' });
    }

    await query(`UPDATE email_otps SET verified = true WHERE email = $1`, [cleanEmail]);
    res.json({ success: true });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ error: 'OTP verification failed.' });
  }
}
