/**
 * SmartQ — Google Apps Script Email Web App
 *
 * Deploy as Web App:
 *   1. Open https://script.google.com and create a New Project.
 *   2. Paste this entire file into Code.gs and save.
 *   3. Click Deploy -> New deployment -> Select type: Web app
 *      - Execute as: Me
 *      - Who has access: Anyone
 *   4. Copy the Web App URL (ends with /exec) and paste it into
 *      APPS_SCRIPT_EMAIL_URL in index.html (or set it in localStorage).
 */

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var to = (data.to || '').toString().trim();
    var subject = (data.subject || 'SmartQ Clinic Notification').toString();
    var body = (data.body || '').toString();

    if (!to || !body) {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: false, error: 'Missing to or body' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    MailApp.sendEmail({
      to: to,
      subject: subject,
      body: body
    });

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService
    .createTextOutput('SmartQ Email Web App is running.')
    .setMimeType(ContentService.MimeType.TEXT);
}
