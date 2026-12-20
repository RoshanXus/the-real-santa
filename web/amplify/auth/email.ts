// The email Cognito sends with a 6-digit code: signing up, and resetting a password use the same one.
// Email apps ignore most CSS, so it's tables and inline styles. Fraunces shows where web fonts load (Apple Mail,
// iOS); everywhere else falls back to Georgia. The picture is served from the live site (Gmail shows only images it
// can fetch by URL), as a PNG since Outlook can't show WebP.
const SITE = 'https://main.d36xtlg4z8wfey.amplifyapp.com';

// Gmail offers a one-tap "Copy code" when it recognises a one-time code: the words "verification code" in the
// subject and a plain "Your verification code is 123456" sentence, with the code as one run of text.
export const subject = 'Your verification code for The Real Santa';

export const body = (code: string) => `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&display=swap" rel="stylesheet">
<title>${subject}</title></head>
<body style="margin:0;padding:0;background:#f6efe3;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6efe3;padding:28px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fffbf4;border:1px solid #e3d8c4;border-radius:20px;">
<tr><td align="center" style="padding:28px 28px 0;">
<p style="margin:0;font:600 20px/1.2 'Fraunces',Georgia,'Times New Roman',serif;color:#1e2a22;">The Real Santa</p>
</td></tr>
<tr><td align="center" style="padding:16px 28px 0;">
<img src="${SITE}/email/santa-wave.png" width="104" height="161" alt="Santa waving" style="display:block;border:0;">
</td></tr>
<tr><td align="center" style="padding:16px 28px 0;">
<h1 style="margin:0;font:600 26px/1.25 'Fraunces',Georgia,'Times New Roman',serif;color:#1e2a22;">Your verification code</h1>
<p style="margin:10px 0 0;font:400 15px/1.5 Arial,Helvetica,sans-serif;color:#4f5a50;">Type it into The Real Santa to confirm your email or set a new password.</p>
</td></tr>
<tr><td align="center" style="padding:22px 28px 0;">
<p style="margin:0 0 10px;font:400 15px/1.5 Arial,Helvetica,sans-serif;color:#1e2a22;">Your verification code is</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="background:#1f4d3a;border-radius:14px;padding:14px 26px;font:700 32px/1 'Courier New',Courier,monospace;letter-spacing:8px;color:#fffbf4;">${code}</td>
</tr></table>
<p style="margin:12px 0 0;font:400 13px/1.5 Arial,Helvetica,sans-serif;color:#4f5a50;">Use it soon: it expires. Didn't ask for it? You can ignore this email.</p>
</td></tr>
<tr><td align="center" style="padding:24px 28px 28px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="border-top:1px solid #e3d8c4;padding-top:16px;font:400 12px/1.6 Arial,Helvetica,sans-serif;color:#7a7365;text-align:center;">
Swap the gifts you won't use for ones you will.<br>
<a href="${SITE}" style="color:#1f4d3a;">Visit the site</a> · <a href="${SITE}/faq.html" style="color:#1f4d3a;">FAQ</a> · <a href="${SITE}/privacy.html" style="color:#1f4d3a;">Privacy</a>
</td></tr></table>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
