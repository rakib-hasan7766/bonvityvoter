export function printVoterSlip(voter: any, size: "58mm" | "80mm" | "A4") {
  const w = window.open("", "_blank", "width=420,height=640");
  if (!w) return;
  const esc = (s: any) =>
    String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c] as string));
  const html = `<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8" /><title>ভোটার স্লিপ</title>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700&display=swap" rel="stylesheet">
<style>
@page { size: ${size === "A4" ? "A4" : `${size} auto`}; margin: ${size === "A4" ? "12mm" : "2mm"}; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Hind Siliguri', sans-serif; color: #0f172a; background: #fff; }
.slip { width: ${size === "58mm" ? "54mm" : size === "80mm" ? "76mm" : "170mm"}; margin: 0 auto; padding: ${size === "A4" ? "18px" : "6px"}; border: ${size === "A4" ? "2px solid #059669" : "1px dashed #64748b"}; border-radius: ${size === "A4" ? "10px" : "4px"}; }
.head { text-align: center; border-bottom: 1px dashed #64748b; padding-bottom: 5px; margin-bottom: 6px; }
.head h1 { font-size: ${size === "A4" ? "18px" : "12px"}; color: #047857; }
.head p { font-size: ${size === "A4" ? "12px" : "9px"}; color: #475569; }
.row { display: flex; justify-content: space-between; font-size: ${size === "A4" ? "14px" : "10px"}; padding: 2px 0; border-bottom: 1px dotted #e2e8f0; }
.row span:first-child { color: #64748b; }
.row span:last-child { font-weight: 700; text-align: right; max-width: 65%; }
.serial { font-size: ${size === "A4" ? "22px" : "15px"}; font-weight: 800; color: #059669; text-align: center; margin: 4px 0; }
.foot { text-align: center; margin-top: 6px; padding-top: 5px; border-top: 1px dashed #64748b; }
.foot p { font-size: ${size === "A4" ? "12px" : "9px"}; font-weight: 700; }
.foot small { font-size: ${size === "A4" ? "11px" : "8px"}; color: #475569; }
</style></head><body>
<div class="slip">
  <div class="head"><h1>বনভেটি ইউনিয়ন পরিষদ নির্বাচন ২০২৫</h1><p>প্রার্থী: মোঃ আব্দুল করিম • মেম্বার</p></div>
  <div class="serial">ক্রমিক নং: ${esc(voter.serial_no)}</div>
  <div class="row"><span>নাম</span><span>${esc(voter.name)}</span></div>
  <div class="row"><span>পিতা/স্বামী</span><span>${esc(voter.father_husband_name)}</span></div>
  <div class="row"><span>মাতা</span><span>${esc(voter.mother_name)}</span></div>
  <div class="row"><span>পেশা</span><span>${esc(voter.occupation || "-")}</span></div>
  <div class="row"><span>জন্ম তারিখ</span><span>${esc(voter.birth_date || "-")}</span></div>
  <div class="row"><span>পাড়া</span><span>${esc(voter.ward_name || "-")}</span></div>
  <div class="row"><span>ঠিকানা</span><span>${esc(voter.address_full || "")}</span></div>
  <div class="foot"><p>আপনার মূল্যবান ভোট দিন</p><small>তারিখ: ০১/০১/২০২৫ • সকাল ৮টা - বিকাল ৪টা</small></div>
</div>
<script>window.onload = () => window.print();</script>
</body></html>`;
  w.document.write(html);
  w.document.close();
}
