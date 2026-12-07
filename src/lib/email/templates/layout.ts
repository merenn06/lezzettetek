import { EMAIL_BRAND, resolveEmailLogoUrl, resolvePublicSiteUrl } from '../brand';

export function wrapEmailHtml(content: string): string {
  const siteUrl = resolvePublicSiteUrl();
  const logoUrl = resolveEmailLogoUrl();
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Tek Lezzet</title>
</head>
<body style="margin:0;padding:0;background-color:${EMAIL_BRAND.cream};font-family:Arial,Helvetica,sans-serif;color:#242424;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:${EMAIL_BRAND.cream};padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:${EMAIL_BRAND.white};border-radius:12px;overflow:hidden;border:1px solid ${EMAIL_BRAND.border};">
          <tr>
            <td style="background-color:${EMAIL_BRAND.olive};padding:20px 24px;text-align:center;">
              <a href="${siteUrl}" style="text-decoration:none;">
                <img src="${logoUrl}" alt="Tek Lezzet" width="180" style="max-width:180px;height:auto;border:0;display:inline-block;" />
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;">
              ${content}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px;background-color:${EMAIL_BRAND.cream};font-size:13px;color:${EMAIL_BRAND.muted};text-align:center;border-top:1px solid ${EMAIL_BRAND.border};">
              <p style="margin:0 0 8px;"><a href="${siteUrl}" style="color:${EMAIL_BRAND.olive};text-decoration:none;font-weight:600;">lezzettetek.com</a></p>
              <p style="margin:0;">Bu e-posta otomatik olarak gönderilmiştir.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function emailButton(href: string, label: string): string {
  return `<a href="${href}" style="display:inline-block;margin-top:16px;padding:12px 20px;background-color:${EMAIL_BRAND.olive};color:${EMAIL_BRAND.white};text-decoration:none;border-radius:8px;font-weight:600;font-size:15px;">${label}</a>`;
}