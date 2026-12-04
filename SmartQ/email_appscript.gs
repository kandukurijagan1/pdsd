/**
 * SmartQ — Google Apps Script Email Web App (HTML + Structured Details)
 *
 * Deploy as Web App:
 *   1. Open https://script.google.com and create a New Project.
 *   2. Paste this entire file into Code.gs and save.
 *   3. Click Deploy -> New deployment -> Select type: Web app
 *      - Execute as: Me
 *      - Who has access: Anyone
 *   4. Copy the Web App URL (ends with /exec) and set it in
 *      APPS_SCRIPT_EMAIL_URL in index.html or localStorage('smartq_apps_script_url').
 */

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHtmlEmail(data) {
  var type = (data.type || 'NOTIFICATION').toUpperCase();
  var clinicName = escapeHtml(data.clinicName || 'SmartQ Clinic');
  var patientName = escapeHtml(data.patientName || 'Patient');
  var tokenNumber = escapeHtml(data.tokenNumber || '-');
  var department = escapeHtml(data.department || 'General');
  var counter = escapeHtml(data.counter || '1');
  var trackingUrl = data.trackingUrl ? String(data.trackingUrl) : '';
  var timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  var isRx = type === 'PRESCRIPTION';
  var accentColor = isRx ? '#059669' : '#2563eb';
  var titleText = isRx ? 'Digital Prescription & Visit Summary' : 'Queue Token Confirmation';

  var detailsHtml = '';
  if (isRx) {
    var diagnosis = escapeHtml(data.diagnosis || 'N/A');
    var notes = escapeHtml(data.notes || 'None');
    var medicines = Array.isArray(data.medicines) ? data.medicines : [];
    var medsHtml = medicines.length
      ? '<ul style="margin:8px 0 0 18px;padding:0;color:#1e293b;">' +
        medicines.map(function (m) {
          return '<li style="margin-bottom:4px;">' + escapeHtml(m) + '</li>';
        }).join('') +
        '</ul>'
      : '<p style="margin:6px 0 0;color:#64748b;">No medicines listed.</p>';

    detailsHtml =
      '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px;margin-top:16px;">' +
      '  <p style="margin:0 0 8px;"><strong>Diagnosis:</strong> ' + diagnosis + '</p>' +
      '  <p style="margin:0 0 8px;"><strong>Doctor Notes:</strong> ' + notes + '</p>' +
      '  <p style="margin:0;"><strong>Prescribed Medicines:</strong></p>' +
      medsHtml +
      '</div>';
  } else {
    detailsHtml =
      '<table style="width:100%;border-collapse:collapse;margin-top:16px;font-size:14px;">' +
      '  <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;color:#64748b;">Patient Name</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:600;">' + patientName + '</td></tr>' +
      '  <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;color:#64748b;">Department</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:600;">' + department + '</td></tr>' +
      '  <tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;color:#64748b;">Counter</td><td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:600;">Counter ' + counter + '</td></tr>' +
      '  <tr><td style="padding:8px;color:#64748b;">Issued At</td><td style="padding:8px;font-weight:600;">' + escapeHtml(timestamp) + '</td></tr>' +
      '</table>';
  }

  var buttonHtml = trackingUrl
    ? '<div style="margin-top:20px;text-align:center;">' +
      '  <a href="' + escapeHtml(trackingUrl) + '" style="display:inline-block;background:' + accentColor + ';color:#ffffff;text-decoration:none;padding:10px 20px;border-radius:6px;font-weight:600;font-size:14px;">Track Live Queue Status</a>' +
      '</div>'
    : '';

  return (
    '<div style="font-family:Arial,Helvetica,sans-serif;background:#f1f5f9;padding:24px;">' +
    '  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">' +
    '    <div style="background:' + accentColor + ';color:#ffffff;padding:18px 24px;">' +
    '      <div style="font-size:12px;opacity:0.9;text-transform:uppercase;letter-spacing:0.5px;">' + clinicName + '</div>' +
    '      <h2 style="margin:4px 0 0;font-size:20px;">' + titleText + '</h2>' +
    '    </div>' +
    '    <div style="padding:24px;color:#0f172a;font-size:14px;line-height:1.5;">' +
    '      <p style="margin:0 0 12px;">Hello <strong>' + patientName + '</strong>,</p>' +
    '      <div style="display:inline-block;background:#eff6ff;border:1px solid #bfdbfe;color:#1d4ed8;padding:8px 14px;border-radius:8px;font-size:16px;font-weight:700;">Token #' + tokenNumber + '</div>' +
           detailsHtml +
           buttonHtml +
    '      <p style="margin:24px 0 0;font-size:12px;color:#64748b;">This is an automated message from ' + clinicName + '.</p>' +
    '    </div>' +
    '  </div>' +
    '</div>'
  );
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var to = (data.to || '').toString().trim();
    var subject = (data.subject || 'SmartQ Clinic Notification').toString();
    var body = (data.body || '').toString();

    if (!to) {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: false, error: 'Missing recipient email (to)' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var htmlBody = data.type ? buildHtmlEmail(data) : null;

    MailApp.sendEmail({
      to: to,
      subject: subject,
      body: body || 'Please view this email in an HTML-capable client.',
      htmlBody: htmlBody || undefined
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
    .createTextOutput('SmartQ Email Web App (HTML) is running.')
    .setMimeType(ContentService.MimeType.TEXT);
}
