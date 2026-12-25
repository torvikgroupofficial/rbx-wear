/**
 * RBX Wear order system (Google Apps Script).
 * Each order from the website becomes a row in this Google Sheet, its pictures are
 * saved in Google Drive, and an email with the pictures goes to the shop.
 * Setup steps are in SETUP.md.
 */
var SHOP_EMAIL = "";              // leave empty to use the Google account that owns the sheet
var FOLDER = "RBX Wear orders";   // Drive folder for the pictures
var MAX_PICTURES = 40;

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var o = JSON.parse(e.postData.contents);
    if (!/^[A-Z0-9-]{4,30}$/.test(o.id || "") || !text(o.name) || !/^03\d{9}$/.test(o.phone || "")) return reply({ok: false, error: "missing details"});
    if (o.type === "order" && (!text(o.address) || !text(o.city) || !text(o.items))) return reply({ok: false, error: "missing details"});
    lock.waitLock(20000);
    var isOrder = o.type === "order";
    var sheet = tab(isOrder ? "Orders" : "Messages", isOrder ?
      ["Order", "Time", "Name", "Mobile", "City", "Address", "Payment", "Items", "Total (Rs)", "Note", "Pictures", "Status"] :
      ["Message", "Time", "Name", "Mobile", "Text"]);
    // The same order sent twice (slow internet, second tap) is stored once
    if (sheet.getLastRow() > 1 && sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().some(function (r) { return r[0] === o.id; })) return reply({ok: true});

    if (!isOrder) {
      sheet.appendRow([o.id, new Date(), cell(o.name), "'" + o.phone, cell(o.note)]);
      mail("Message from " + text(o.name), "<p>" + html(o.name) + ", " + o.phone + "</p><p>" + html(o.note) + "</p>", []);
      return reply({ok: true});
    }
    var blobs = (o.pictures || []).slice(0, MAX_PICTURES).filter(function (p) { return /^data:image\/jpeg;base64,/.test(p.data || ""); }).map(function (p, i) {
      return {name: text(p.name), blob: Utilities.newBlob(Utilities.base64Decode(p.data.split(",")[1]), "image/jpeg", o.id + "-" + (i + 1) + ".jpg")};
    });
    var links = blobs.map(function (b) { return folder().createFile(b.blob).getUrl(); });
    sheet.appendRow([o.id, new Date(), cell(o.name), "'" + o.phone, cell(o.city), cell(o.address), cell(o.pay), cell(o.items), cell(o.total), cell(o.note), links.join("\n"), "New"]);

    // The order is safe in the sheet now, so a mail problem must not make the customer send it again
    try {
      mail("New order " + o.id + ", " + text(o.name) + ", " + text(o.city),
        "<h2>Order " + o.id + "</h2><p style='white-space:pre-line'>" + html(o.items) + "</p><p><b>Total: Rs. " + html(o.total) + "</b> (before delivery)</p>" +
        blobs.map(function (b, i) { return "<p>" + html(b.name) + "<br><img src='cid:p" + i + "' width='320'></p>"; }).join("") +
        "<p>" + html(o.name) + "<br>" + o.phone + " (<a href='https://wa.me/92" + o.phone.slice(1) + "'>open WhatsApp</a>)<br>" + html(o.address) + ", " + html(o.city) + "<br>Payment: " + html(o.pay) + (text(o.note) ? "<br>Note: " + html(o.note) : "") + "</p>", blobs);
    } catch (err) { console.error(err); }
    return reply({ok: true});
  } catch (err) {
    console.error(err);
    return reply({ok: false, error: "server"});
  } finally { lock.releaseLock(); }
}

function doGet() { return ContentService.createTextOutput("RBX Wear order system is running."); }
/** Run this once from the editor: Google asks for the permissions and a test email arrives. */
function setup() { tab("Orders", ["Order", "Time", "Name", "Mobile", "City", "Address", "Payment", "Items", "Total (Rs)", "Note", "Pictures", "Status"]); folder(); mail("RBX Wear order system is ready", "<p>New orders will arrive here.</p>", []); }

function tab(name, head) {
  var book = SpreadsheetApp.getActiveSpreadsheet(), s = book.getSheetByName(name);
  if (!s) { s = book.insertSheet(name); s.appendRow(head); s.setFrozenRows(1); }
  return s;
}
function folder() { var f = DriveApp.getFoldersByName(FOLDER); return f.hasNext() ? f.next() : DriveApp.createFolder(FOLDER); }
function mail(subject, body, blobs) {
  var images = {}; blobs.forEach(function (b, i) { images["p" + i] = b.blob; });
  MailApp.sendEmail({to: SHOP_EMAIL || Session.getEffectiveUser().getEmail(), subject: subject.replace(/[\r\n]+/g, " ").slice(0, 200), htmlBody: body, inlineImages: images});
}
function text(v) { return String(v === undefined || v === null ? "" : v).trim().slice(0, 4000); }
function cell(v) { v = text(v); return /^[=+\-@]/.test(v) ? "'" + v : v; }   // never let a customer's text run as a formula
function html(v) { return text(v).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
