/**
 * SmartQ — Google Apps Script Email Web App (Executive / High-Impact Clinic Template)
 *
 * Deploy as Web App:
 *   1. Open https://script.google.com and paste into Code.gs.
 *   2. Click Deploy -> Manage deployments -> Edit -> Version: New version -> Deploy.
 */

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHtmlEmail(data) {
  data = data || {};
  var type = (data.type || 'NOTIFICATION').toUpperCase();
  var clinicName = escapeHtml(data.clinicName || 'SmartQ Healthcare');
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
  var accentColor = isRx ? '#10b981' : '#3b82f6';
  var accentDark = isRx ? '#047857' : '#1d4ed8';
  var statusLabel = isRx ? 'CONSULTATION COMPLETED' : 'PRIORITY QUEUE PASS';
  var titleText = isRx ? 'OFFICIAL DIGITAL PRESCRIPTION' : 'OFFICIAL QUEUE TOKEN PASS';
  var ctaLabel = isRx ? 'VIEW & DOWNLOAD DIGITAL PRESCRIPTION' : 'TRACK LIVE QUEUE STATUS';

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
            '  <td style="padding:12px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13px;font-weight:700;width:40px;">' + (idx + 1) + '</td>' +
            '  <td style="padding:12px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px;font-weight:600;">' + escapeHtml(m) + '</td>' +
            '</tr>'
          );
        }).join('')
      : '<tr><td colspan="2" style="padding:14px;color:#64748b;font-size:13px;">No medicines prescribed.</td></tr>';

    bodySection =
      '<div style="margin-top:22px;background:#f8fafc;border-left:4px solid ' + accentColor + ';border-radius:6px;padding:16px 18px;">' +
      '  <div style="font-size:11px;font-weight:800;letter-spacing:1.2px;color:#475569;text-transform:uppercase;margin-bottom:10px;">Clinical Assessment</div>' +
      '  <table style="width:100%;border-collapse:collapse;font-size:13px;">' +
      '    <tr><td style="padding:6px 0;color:#64748b;width:130px;font-weight:600;">PATIENT</td><td style="padding:6px 0;color:#0f172a;font-weight:700;">' + patientName + '</td></tr>' +
      '    <tr><td style="padding:6px 0;color:#64748b;font-weight:600;">DIAGNOSIS</td><td style="padding:6px 0;color:#0f172a;font-weight:700;">' + diagnosis + '</td></tr>' +
      '    <tr><td style="padding:6px 0;color:#64748b;font-weight:600;">PHYSICIAN NOTES</td><td style="padding:6px 0;color:#334155;">' + notes + '</td></tr>' +
      '    <tr><td style="padding:6px 0;color:#64748b;font-weight:600;">COMPLETED AT</td><td style="padding:6px 0;color:#334155;font-weight:600;">' + escapeHtml(timestamp) + '</td></tr>' +
      '  </table>' +
      '</div>' +
      '<div style="margin-top:20px;">' +
      '  <div style="font-size:11px;font-weight:800;letter-spacing:1.2px;color:#0f172a;text-transform:uppercase;margin-bottom:8px;">Prescribed Medication (Rx)</div>' +
      '  <table style="width:100%;border-collapse:collapse;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;">' +
      '    <thead><tr style="background:#0f172a;color:#ffffff;">' +
      '      <th style="padding:10px 14px;text-align:left;font-size:11px;letter-spacing:0.8px;text-transform:uppercase;">#</th>' +
      '      <th style="padding:10px 14px;text-align:left;font-size:11px;letter-spacing:0.8px;text-transform:uppercase;">Medicine &amp; Dosage</th>' +
      '    </tr></thead>' +
      '    <tbody>' + medsRows + '</tbody>' +
      '  </table>' +
      '</div>';
  } else {
    bodySection =
      '<div style="margin-top:22px;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;">' +
      '  <div style="background:#0f172a;padding:10px 16px;font-size:11px;font-weight:800;letter-spacing:1.2px;color:#f8fafc;text-transform:uppercase;">Patient &amp; Queue Details</div>' +
      '  <table style="width:100%;border-collapse:collapse;font-size:14px;">' +
      '    <tr><td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:600;width:150px;">PATIENT NAME</td><td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:700;">' + patientName + '</td></tr>' +
      '    <tr><td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:600;">DEPARTMENT</td><td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:700;">' + department + '</td></tr>' +
      '    <tr><td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:600;">COUNTER</td><td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:700;">Counter ' + counter + '</td></tr>' +
      '    <tr><td style="padding:12px 16px;color:#64748b;font-weight:600;">ISSUED AT</td><td style="padding:12px 16px;color:#0f172a;font-weight:700;">' + escapeHtml(timestamp) + '</td></tr>' +
      '  </table>' +
      '</div>';
  }

  var buttonHtml = trackingUrl
    ? '<div style="margin-top:26px;">' +
      '  <a href="' + escapeHtml(trackingUrl) + '" style="display:block;text-align:center;background:' + accentDark + ';color:#ffffff;text-decoration:none;padding:15px 24px;border-radius:8px;font-weight:800;font-size:13px;letter-spacing:1px;text-transform:uppercase;">' + ctaLabel + '</a>' +
      '</div>'
    : '';

  return (
    '<div style="margin:0;padding:32px 16px;background:#e2e8f0;font-family:\'Segoe UI\',Roboto,Arial,sans-serif;">' +
    '  <div style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #cbd5e1;box-shadow:0 10px 25px rgba(15,23,42,0.12);">' +
    '    <div style="background:#0f172a;border-top:5px solid ' + accentColor + ';padding:26px 28px;color:#ffffff;">' +
    '      <table style="width:100%;border-collapse:collapse;"><tr>' +
    '        <td>' +
    '          <div style="font-size:12px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:' + accentColor + ';">' + clinicName + '</div>' +
    '          <h1 style="margin:6px 0 0;font-size:20px;font-weight:800;letter-spacing:0.5px;color:#ffffff;">' + titleText + '</h1>' +
    '        </td>' +
    '        <td style="text-align:right;vertical-align:top;">' +
    '          <span style="display:inline-block;background:' + accentColor + ';color:#0f172a;font-size:10px;font-weight:800;letter-spacing:1px;padding:6px 12px;border-radius:4px;">' + statusLabel + '</span>' +
    '        </td>' +
    '      </tr></table>' +
    '    </div>' +
    '    <div style="padding:28px;color:#0f172a;font-size:14px;line-height:1.6;">' +
    '      <div style="background:#0f172a;border-radius:10px;padding:22px;text-align:center;color:#ffffff;">' +
    '        <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#94a3b8;">ASSIGNED TOKEN NUMBER</div>' +
    '        <div style="margin-top:6px;font-size:46px;font-weight:900;color:' + accentColor + ';letter-spacing:1px;line-height:1.1;">#' + tokenNumber + '</div>' +
    '        <div style="margin-top:8px;font-size:12px;font-weight:600;color:#cbd5e1;letter-spacing:0.4px;">PROCEED TO COUNTER ' + counter + ' WHEN ANNOUNCED</div>' +
    '      </div>' +
           bodySection +
           buttonHtml +
    '      <div style="margin-top:26px;padding-top:16px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;text-align:center;letter-spacing:0.3px;">' +
    '        <strong>' + clinicName + '</strong> &bull; Automated Clinical Queue &amp; Prescription System' +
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
    var attachments = [];
    if (htmlBody) {
      var isRx = (data.type || '').toUpperCase() === 'PRESCRIPTION';
      var tok = String(data.tokenNumber || 'Pass').replace(/[^a-zA-Z0-9_-]/g, '');
      var pdfName = (isRx ? 'SmartQ_Prescription_' : 'SmartQ_Token_') + tok + '.pdf';
      var pdfBlob = Utilities.newBlob(htmlBody, 'text/html', pdfName).getAs('application/pdf');
      pdfBlob.setName(pdfName);
      attachments.push(pdfBlob);
    }

    MailApp.sendEmail({
      to: to,
      name: data.clinicName || 'SmartQ Healthcare',
      subject: subject,
      body: body || 'Please view the attached PDF or HTML email.',
      htmlBody: htmlBody || undefined,
      attachments: attachments.length ? attachments : undefined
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
    .createTextOutput('SmartQ Email Web App (Executive Template) is running.')
    .setMimeType(ContentService.MimeType.TEXT);
}
