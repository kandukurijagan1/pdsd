/**
 * SmartQ — Google Apps Script Email Web App (Professional Clinic Template)
 *
 * Deploy as Web App:
 *   1. Open https://script.google.com and create a New Project.
 *   2. Paste this entire file into Code.gs and save.
 *   3. Click Deploy -> Manage deployments -> Edit -> New version -> Deploy
 *      (or New deployment -> Web app -> Execute as: Me -> Who has access: Anyone).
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
  var department = escapeHtml(data.department || 'General Consultation');
  var counter = escapeHtml(data.counter || '1');
  var trackingUrl = data.trackingUrl ? String(data.trackingUrl) : '';
  var timestamp = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  var isRx = type === 'PRESCRIPTION';
  var headerBg = isRx
    ? 'linear-gradient(135deg,#065f46 0%,#059669 100%)'
    : 'linear-gradient(135deg,#1e3a8a 0%,#2563eb 100%)';
  var accentColor = isRx ? '#059669' : '#2563eb';
  var badgeBg = isRx ? '#ecfdf5' : '#eff6ff';
  var badgeBorder = isRx ? '#a7f3d0' : '#bfdbfe';
  var badgeText = isRx ? '#065f46' : '#1e40af';
  var statusLabel = isRx ? 'CONSULTATION COMPLETED' : 'QUEUE CONFIRMED';
  var titleText = isRx ? 'Digital Prescription & Visit Summary' : 'Queue Token Confirmation';
  var ctaLabel = isRx ? 'View & Download Digital Prescription' : 'Track Live Queue Status';

  var bodySection = '';
  if (isRx) {
    var diagnosis = escapeHtml(data.diagnosis || 'N/A');
    var notes = escapeHtml(data.notes || 'Follow prescribed dosage and stay hydrated.');
    var medicines = Array.isArray(data.medicines) ? data.medicines : [];

    var medsRows = medicines.length
      ? medicines.map(function (m, idx) {
          var rowBg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
          return (
            '<tr style="background:' + rowBg + ';">' +
            '  <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px;width:36px;">' + (idx + 1) + '</td>' +
            '  <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13px;font-weight:600;">' + escapeHtml(m) + '</td>' +
            '</tr>'
          );
        }).join('')
      : '<tr><td colspan="2" style="padding:12px;color:#64748b;font-size:13px;">No medicines prescribed.</td></tr>';

    bodySection =
      '<div style="margin-top:20px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px;">' +
      '  <div style="font-size:11px;font-weight:700;letter-spacing:0.8px;color:#64748b;text-transform:uppercase;margin-bottom:10px;">Clinical Summary</div>' +
      '  <table style="width:100%;border-collapse:collapse;font-size:13px;">' +
      '    <tr><td style="padding:5px 0;color:#64748b;width:120px;vertical-align:top;">Patient</td><td style="padding:5px 0;color:#0f172a;font-weight:600;">' + patientName + '</td></tr>' +
      '    <tr><td style="padding:5px 0;color:#64748b;vertical-align:top;">Diagnosis</td><td style="padding:5px 0;color:#0f172a;font-weight:600;">' + diagnosis + '</td></tr>' +
      '    <tr><td style="padding:5px 0;color:#64748b;vertical-align:top;">Doctor Notes</td><td style="padding:5px 0;color:#334155;">' + notes + '</td></tr>' +
      '    <tr><td style="padding:5px 0;color:#64748b;vertical-align:top;">Completed At</td><td style="padding:5px 0;color:#334155;">' + escapeHtml(timestamp) + '</td></tr>' +
      '  </table>' +
      '</div>' +
      '<div style="margin-top:18px;">' +
      '  <div style="font-size:11px;font-weight:700;letter-spacing:0.8px;color:#64748b;text-transform:uppercase;margin-bottom:8px;">Prescribed Medicines (Rx)</div>' +
      '  <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">' +
      '    <thead><tr style="background:#f1f5f9;">' +
      '      <th style="padding:8px 12px;text-align:left;font-size:11px;color:#475569;text-transform:uppercase;border-bottom:1px solid #e2e8f0;">#</th>' +
      '      <th style="padding:8px 12px;text-align:left;font-size:11px;color:#475569;text-transform:uppercase;border-bottom:1px solid #e2e8f0;">Medicine &amp; Dosage</th>' +
      '    </tr></thead>' +
      '    <tbody>' + medsRows + '</tbody>' +
      '  </table>' +
      '</div>';
  } else {
    bodySection =
      '<div style="margin-top:20px;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">' +
      '  <div style="background:#f8fafc;padding:10px 16px;border-bottom:1px solid #e2e8f0;font-size:11px;font-weight:700;letter-spacing:0.8px;color:#64748b;text-transform:uppercase;">Appointment &amp; Queue Details</div>' +
      '  <table style="width:100%;border-collapse:collapse;font-size:13px;">' +
      '    <tr><td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;color:#64748b;width:140px;">Patient Name</td><td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-weight:600;">' + patientName + '</td></tr>' +
      '    <tr><td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;color:#64748b;">Consultation Type</td><td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-weight:600;">' + department + '</td></tr>' +
      '    <tr><td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;color:#64748b;">Assigned Counter</td><td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-weight:600;">Counter ' + counter + '</td></tr>' +
      '    <tr><td style="padding:11px 16px;color:#64748b;">Issued At</td><td style="padding:11px 16px;color:#0f172a;font-weight:600;">' + escapeHtml(timestamp) + '</td></tr>' +
      '  </table>' +
      '</div>';
  }

  var buttonHtml = trackingUrl
    ? '<div style="margin-top:24px;text-align:center;">' +
      '  <a href="' + escapeHtml(trackingUrl) + '" style="display:inline-block;background:' + accentColor + ';color:#ffffff;text-decoration:none;padding:12px 26px;border-radius:8px;font-weight:600;font-size:14px;letter-spacing:0.2px;">' + ctaLabel + '</a>' +
      '</div>'
    : '';

  return (
    '<div style="margin:0;padding:28px 16px;background:#f1f5f9;font-family:\'Segoe UI\',Roboto,Arial,sans-serif;">' +
    '  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 16px rgba(15,23,42,0.06);">' +
    '    <div style="background:' + headerBg + ';padding:24px 28px;color:#ffffff;">' +
    '      <table style="width:100%;border-collapse:collapse;"><tr>' +
    '        <td>' +
    '          <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;opacity:0.88;">' + clinicName + '</div>' +
    '          <h1 style="margin:6px 0 0;font-size:21px;font-weight:700;line-height:1.3;">' + titleText + '</h1>' +
    '        </td>' +
    '        <td style="text-align:right;vertical-align:top;">' +
    '          <span style="display:inline-block;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.3);color:#ffffff;font-size:10px;font-weight:700;letter-spacing:0.8px;padding:5px 10px;border-radius:999px;">' + statusLabel + '</span>' +
    '        </td>' +
    '      </tr></table>' +
    '    </div>' +
    '    <div style="padding:26px 28px;color:#0f172a;font-size:14px;line-height:1.6;">' +
    '      <p style="margin:0 0 18px;color:#334155;">Dear <strong>' + patientName + '</strong>,</p>' +
    '      <div style="background:' + badgeBg + ';border:1px solid ' + badgeBorder + ';border-radius:10px;padding:16px;text-align:center;">' +
    '        <div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:' + badgeText + ';opacity:0.85;">Your Token Number</div>' +
    '        <div style="margin-top:4px;font-size:32px;font-weight:800;color:' + badgeText + ';letter-spacing:0.5px;">#' + tokenNumber + '</div>' +
    '      </div>' +
           bodySection +
           buttonHtml +
    '      <div style="margin-top:26px;padding-top:16px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;text-align:center;">' +
    '        Please keep this token handy and arrive at your assigned counter when called.<br/>' +
    '        <span style="color:#94a3b8;">Automated notification from ' + clinicName + '</span>' +
    '      </div>' +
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
      name: data.clinicName || 'SmartQ Clinic',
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
    .createTextOutput('SmartQ Email Web App (Professional Template) is running.')
    .setMimeType(ContentService.MimeType.TEXT);
}
