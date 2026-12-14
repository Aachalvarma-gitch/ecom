const nodemailer = require("nodemailer")
const config = require("../config")

// The mailer is created once and reused. Previously a new transport (and a new
// SMTP connection pool) was created for every message.
let transporter = null

const getTransporter = () => {
    if (!transporter) {
        transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: config.EMAIL,
                pass: config.EMAIL_PASS,
            },
        })
    }
    return transporter
}

const ensureConfigured = () => {
    if (!config.EMAIL || !config.EMAIL_PASS) {
        throw new Error("Email service is not configured (EMAIL/EMAIL_PASS missing)")
    }
}

/**
 * Low level send helper. Resolves only when Gmail has accepted the message, so
 * callers can safely report success/failure. `html` is optional and falls back
 * to the plain-text `message`.
 */
const sendEmail = async ({ to, subject, message, html }) => {
    ensureConfigured()
    const mailer = getTransporter()

    const info = await mailer.sendMail({
        from: `"${config.APP_NAME || "ShopEase"}" <${config.EMAIL}>`,
        to,
        subject,
        text: message,
        ...(html ? { html } : {}),
    })

    return info
}

const escapeHtml = (value) =>
    String(value == null ? "" : value).replace(/[&<>"']/g, (char) => {
        switch (char) {
            case "&":
                return "&amp;"
            case "<":
                return "&lt;"
            case ">":
                return "&gt;"
            case '"':
                return "&quot;"
            default:
                return "&#39;"
        }
    })

/** Professional, responsive OTP email body. */
const buildOtpTemplate = ({ name, email, otp, expiresInMinutes, appName }) => {
    const brand = appName || config.APP_NAME || "ShopEase"
    const greeting = name ? `Hi ${escapeHtml(name)},` : "Hello,"
    const safeOtp = escapeHtml(otp)

    const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f4f6fb;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 10px rgba(16,24,40,.06);">
            <tr>
              <td style="background:#2563eb;padding:20px 28px;">
                <span style="color:#ffffff;font-size:20px;font-weight:700;letter-spacing:.3px;">${escapeHtml(brand)}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0 0 12px;color:#111827;font-size:16px;">${greeting}</p>
                <p style="margin:0 0 20px;color:#4b5563;font-size:15px;line-height:22px;">
                  Use the verification code below to sign in to your ${escapeHtml(brand)} account.
                </p>
                <div style="text-align:center;margin:24px 0;">
                  <span style="display:inline-block;padding:14px 24px;background:#eff4ff;border:1px dashed #2563eb;border-radius:10px;color:#1d4ed8;font-size:30px;font-weight:700;letter-spacing:8px;">${safeOtp}</span>
                </div>
                <p style="margin:0 0 8px;color:#4b5563;font-size:14px;">
                  This code expires in <strong>${expiresInMinutes} minutes</strong>.
                </p>
                <p style="margin:0;color:#b91c1c;font-size:14px;line-height:20px;">
                  <strong>Security notice:</strong> never share this code with anyone. ${escapeHtml(brand)} support will never ask you for it.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px;background:#f9fafb;border-top:1px solid #eef1f7;">
                <p style="margin:0;color:#9ca3af;font-size:12px;line-height:18px;">
                  If you did not request this code, you can safely ignore this email.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`

    const message = [
        `${greeting}`,
        "",
        `Your ${brand} verification code is: ${otp}`,
        "",
        `This code expires in ${expiresInMinutes} minutes.`,
        "Never share this code with anyone.",
        "",
        "If you did not request this code, you can safely ignore this email.",
    ].join("\n")

    return { subject: `${brand} verification code`, message, html }
}

/**
 * Send a login OTP using the shared Gmail transporter. Rejects when delivery
 * fails so the API never reports success for an email that was not sent.
 */
const sendOtpEmail = async ({ to, name, otp, expiresInMinutes }) => {
    const { subject, message, html } = buildOtpTemplate({
        name,
        otp,
        expiresInMinutes,
        appName: config.APP_NAME,
    })

    return sendEmail({ to, subject, message, html })
}

// Preserve the original `require("../utils/email")` callable contract while
// exposing the OTP helper for the customer authentication flow.
sendEmail.sendEmail = sendEmail
sendEmail.sendOtpEmail = sendOtpEmail
sendEmail.buildOtpTemplate = buildOtpTemplate

module.exports = sendEmail
