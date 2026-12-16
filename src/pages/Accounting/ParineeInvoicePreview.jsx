/* eslint-disable react/prop-types */
import numberToWordsIndian from "../../utils/NumbersToWords";

const fmtAmount = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const fmtDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-GB");
};

const clean = (value) => (value === null || value === undefined ? "" : String(value).trim());

const ParineeInvoicePreview = ({
  invoice,
  formData,
  billingConfig,
  siteInfo,
  unitDetails,
  camUnitConfigs,
  totals,
  paymentData,
  unitName,
}) => {
  const config = Array.isArray(billingConfig) ? billingConfig[0] || {} : billingConfig || {};
  const site = siteInfo || {};
  const bill = invoice || {};

  const invoiceDate = formData.invoice_date ? new Date(formData.invoice_date) : new Date();
  const periodYear = Number(formData.income_year || invoiceDate.getFullYear());
  const periodMonth = Number(formData.income_month || invoiceDate.getMonth() + 1);
  const periodDate = new Date(periodYear, periodMonth - 1, 1);
  const periodLabel = `${periodDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  })} to ${periodDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  })}`;

  const flatNo = clean(unitName || formData.unit_no || bill?.unit?.name || "Office") || "Office";
  const ownerName = clean(formData.customer_name) || "N/A";

  // Resolve area (same priority as before: CAM unit config, then unit details)
  const resolvedUnitId = formData.unit_id || unitDetails?.id || bill?.unit_id || bill?.unit?.id;
  const camConfig = (camUnitConfigs || []).find(
    (c) => String(c.unit_id) === String(resolvedUnitId)
  );
  const area =
    camConfig?.carpet_area_sqft ??
    unitDetails?.carpet_area_sqft ??
    unitDetails?.carpet_area ??
    unitDetails?.unit_configuration?.carpet_area ??
    "";

  const service =
    (formData.items || [])
      .map((item) => item.service_description || item.description)
      .filter((v) => clean(v))
      .filter((value, index, all) => all.indexOf(value) === index)
      .join(", ") || "Maintenance Charges";

  // Build line items to mirror backend parinee_bill_for_invoice
  const lineItems = (formData.items || []).map((item) => ({
    account:
      clean(item.service_description) ||
      clean(item.description) ||
      "Maintenance Charges",
    rate_comments: item.rate,
    hsn_sac: clean(item.hsn_sac_code),
    amount:
      item.taxable_value !== undefined && item.taxable_value !== ""
        ? Number(item.taxable_value)
        : Number(item.amount || 0),
  }));

  if (lineItems.length === 0 && Number(totals?.taxableValue || 0) > 0) {
    lineItems.push({ account: service, amount: Number(totals.taxableValue || 0) });
  }

  const cgst = Number(totals?.cgst || 0);
  const sgst = Number(totals?.sgst || 0);
  const igst = Number(totals?.igst || 0);
  if (cgst > 0) lineItems.push({ account: "Output Central GST", amount: cgst });
  if (sgst > 0) lineItems.push({ account: "Output State GST", amount: sgst });
  if (igst > 0) lineItems.push({ account: "Output Integrated GST", amount: igst });

  const currentTotal = Number(totals?.total || 0);
  // For preview (new/edited invoice) arrears/interest are not available; match
  // existing preview behavior (0) while keeping the backend's structure.
  const arrears = 0;
  const interest = 0;
  const payable = currentTotal + arrears + interest;

  // Company / header details (mirror backend fallbacks)
  const companyName =
    clean(config.billing_name) ||
    clean(config.company_name) ||
    clean(site.name) ||
    clean(bill?.site?.name) ||
    "PARINEE I";

  const address = [
    clean(config.address) || clean(site.address),
    [clean(config.city) || clean(site.city), clean(config.state) || clean(site.state), clean(config.pincode)]
      .filter((v) => v)
      .join(", "),
  ]
    .filter((v) => v)
    .join(", ");

  const email = clean(config.email) || clean(site.email_address) || clean(site.email);
  const phone = clean(config.phone) || clean(site.phone_number) || clean(site.phone_no) || clean(site.phone);

  const registrationNumber = clean(site.registration_no) || clean(config.registration_no);
  const panNumber = clean(config.pan_number) || clean(site.pan_number);
  const gstNumber = clean(config.gst_number) || clean(config.gst_no) || clean(site.gst_number) || clean(site.gst_no);

  const invoiceNumber =
    clean(formData.invoice_number) ||
    clean(bill?.invoice_number) ||
    `NGC/E/${periodYear}-${String(periodMonth).padStart(2, "0")}/${bill?.id || 1}`;

  // Bank details (mirror backend)
  const bank = {
    "Account Name": clean(config.favouring_name) || clean(config.company_name),
    "Bank Name": clean(config.bank_name) || clean(formData.bank_aic),
    Branch: clean(config.branch_name),
    "Account Number": clean(formData.bank_account) || clean(config.account_number),
    "IFSC Code": clean(formData.bank_ifsc) || clean(config.ifsc_code),
  };
  const bankEntries = Object.entries(bank).filter(([, v]) => clean(v));

  const footerText = clean(config.invoice_footer_text) || clean(config.footer_text);
  const terms = clean(config.terms_and_conditions) || clean(formData.terms_conditions);

  const formatRateComments = (value) => {
    if (value === null || value === undefined || value === "") return "";
    if (typeof value === "number" && !Number.isNaN(value)) return `Rs. ${fmtAmount(value)}`;
    const asNum = Number(value);
    if (typeof value === "string" && value.trim() !== "" && !Number.isNaN(asNum) && /^-?\d+(\.\d+)?$/.test(value.trim())) {
      return `Rs. ${fmtAmount(asNum)}`;
    }
    return String(value);
  };

  const amountInWords = (() => {
    try {
      const words = numberToWordsIndian(Math.round(payable));
      // Utility returns "X Rupees Only" - present nicely like backend (capitalized sentence)
      return words;
    } catch {
      return `${fmtAmount(payable)} Rupees`;
    }
  })();

  return (
    <div
      className="bg-white text-[#1f2937]"
      style={{ fontFamily: "Arial, Helvetica, sans-serif", fontSize: "10pt", lineHeight: 1.4 }}
    >
      <main className="w-full">
        {/* Company Header */}
        <header className="mb-[22px] border-b-2 border-[#1e3a5f] pb-3 text-center text-[9.5pt]" style={{ lineHeight: 1.45 }}>
          <h1 className="m-0 mb-[6px] text-[17pt] font-bold tracking-[0.2px] text-[#0f172a]" style={{ lineHeight: 1.2 }}>
            {companyName}
          </h1>
          {clean(site.name) ? (
            <div className="mb-[2px] font-semibold text-[#1e3a5f]">Site: {site.name}</div>
          ) : null}
          {email ? <div>Email ID: {email}</div> : null}
          {address ? <div>{address}</div> : null}
          {phone ? <div>Phone: {phone}</div> : null}
          <div className="mt-[5px] text-[9pt] font-semibold text-[#111827]">
            {registrationNumber ? <>Society Reg No: {registrationNumber} | </> : null}
            {panNumber ? <>PAN: {panNumber} | </> : null}
            GSTIN: {gstNumber || "Not configured"}
          </div>
        </header>

        {/* Invoice Information */}
        <section className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="m-0 mb-[3px] text-[15pt] font-bold text-[#0f172a]" style={{ lineHeight: 1.25 }}>
              Unit: {flatNo}
            </h2>
            <div className="text-[10.5pt] font-medium text-[#1f2937]">
              Kind Attn.: {ownerName}
            </div>
          </div>
          <dl className="m-0 grid grid-cols-[auto_auto] gap-x-2 gap-y-[2px] whitespace-nowrap text-right text-[9pt] text-[#1f2937]">
            <dt className="font-bold text-[#0f172a]">Invoice No:</dt>
            <dd className="m-0 font-medium">{invoiceNumber}</dd>
            <dt className="font-bold text-[#0f172a]">Invoice Date:</dt>
            <dd className="m-0 font-medium">{fmtDate(formData.invoice_date)}</dd>
            <dt className="font-bold text-[#0f172a]">Due Date:</dt>
            <dd className="m-0 font-medium">{formData.due_date ? fmtDate(formData.due_date) : "-"}</dd>
            <dt className="font-bold text-[#0f172a]">Invoice Period:</dt>
            <dd className="m-0 font-medium">{periodLabel}</dd>
          </dl>
        </section>

        {/* Invoice Items */}
        <table
          className="w-full border-collapse text-[9pt] text-[#111827]"
          style={{ tableLayout: "fixed", border: "1.5px solid #1e3a5f", fontVariantNumeric: "tabular-nums" }}
        >
          <colgroup>
            <col style={{ width: "35%" }} />
            <col style={{ width: "43%" }} />
            <col style={{ width: "9%" }} />
            <col style={{ width: "13%" }} />
          </colgroup>
          <thead>
            <tr>
              <th className="border border-[#162c48] bg-[#1e3a5f] px-[9px] py-2 text-left font-bold tracking-[0.2px] text-white">
                Accounts
              </th>
              <th className="border border-[#162c48] bg-[#1e3a5f] px-[9px] py-2 text-left font-bold tracking-[0.2px] text-white">
                Rate/Comments
              </th>
              <th className="border border-[#162c48] bg-[#1e3a5f] px-[9px] py-2 text-center font-bold tracking-[0.2px] text-white">
                HSN/SAC
              </th>
              <th className="border border-[#162c48] bg-[#1e3a5f] px-[9px] py-2 text-right font-bold tracking-[0.2px] text-white">
                Amount
                <br />
                (INR)
              </th>
            </tr>
          </thead>
          <tbody>
            {lineItems.map((row, index) => (
              <tr key={index} className={index % 2 === 1 ? "bg-[#eef4fb]" : ""}>
                <td className="border border-[#cbd5e1] px-[9px] py-[6px] align-top font-medium text-[#0f172a]" style={{ overflowWrap: "anywhere" }}>
                  {row.account || "Maintenance Charges"}
                </td>
                <td className="border border-[#cbd5e1] px-[9px] py-[6px] align-top text-[8.5pt] italic text-[#334155]" style={{ overflowWrap: "anywhere" }}>
                  {formatRateComments(row.rate_comments)}
                </td>
                <td className="border border-[#cbd5e1] px-[9px] py-[6px] text-center align-top text-[8.5pt] text-[#1f2937]">
                  {row.hsn_sac || ""}
                </td>
                <td className="border border-[#cbd5e1] px-[9px] py-[6px] text-right align-top font-medium text-[#0f172a] whitespace-nowrap">
                  {fmtAmount(row.amount)}
                </td>
              </tr>
            ))}

            <tr>
              <td
                colSpan={3}
                className="border border-[#cbd5e1] border-t-2 border-t-[#1e3a5f] border-b border-b-[#94a3b8] bg-[#e2e8f0] px-[9px] py-[7px] text-right text-[11.5pt] font-bold text-[#0f172a]"
              >
                Current Total
              </td>
              <td className="border border-[#cbd5e1] border-t-2 border-t-[#1e3a5f] border-b border-b-[#94a3b8] bg-[#e2e8f0] px-[9px] py-[7px] text-right text-[10pt] font-bold text-[#0f172a] whitespace-nowrap">
                {fmtAmount(currentTotal)}
              </td>
            </tr>

            <tr>
              <td
                colSpan={3}
                className="border border-[#cbd5e1] border-t-2 border-t-[#1e3a5f] border-b-2 border-b-[#1e3a5f] bg-[#dbeafe] px-[9px] py-2 text-right text-[12pt] font-bold text-[#0f172a]"
              >
                Payable
              </td>
              <td className="border border-[#cbd5e1] border-t-2 border-t-[#1e3a5f] border-b-2 border-b-[#1e3a5f] bg-[#dbeafe] px-[9px] py-2 text-right text-[10.5pt] font-bold text-[#0f172a] whitespace-nowrap">
                {fmtAmount(payable)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Amount in Words */}
        <div className="mt-2 border border-[#cbd5e1] bg-[#f8fafc] px-[10px] py-[6px] text-center text-[11pt] font-semibold text-[#0f172a]">
          {amountInWords}
        </div>

        {/* Footer */}
        {(footerText || terms || bankEntries.length > 0) && (
          <footer className="mt-6 text-[8.75pt] text-[#1f2937]" style={{ lineHeight: 1.5 }}>
            {footerText ? (
              <section className="mt-3 font-bold text-[#7f1d1d]" style={{ pageBreakInside: "avoid" }}>
                <p className="m-0 whitespace-pre-line">{footerText}</p>
              </section>
            ) : null}

            {terms ? (
              <section className="mt-3 border-t-[1.5px] border-[#cbd5e1] pt-[9px]" style={{ pageBreakInside: "avoid" }}>
                <h3 className="m-0 mb-[5px] text-[9.5pt] font-bold text-[#0f172a]">Terms &amp; Conditions</h3>
                <p className="m-0 whitespace-pre-line">{terms}</p>
              </section>
            ) : null}

            {bankEntries.length > 0 ? (
              <section
                className="mt-3 border-l-[3px] border-[#9a3412] bg-[#fff7ed] px-[10px] py-2 text-[#431407]"
                style={{ pageBreakInside: "avoid" }}
              >
                <h3 className="m-0 mb-[5px] text-[9.5pt] font-bold text-[#0f172a]">Payment Details</h3>
                {bankEntries.map(([label, value]) => (
                  <p key={label} className="my-[2px]">
                    <strong className="text-[#7c2d12]">{label}:</strong> {value}
                  </p>
                ))}
              </section>
            ) : null}
          </footer>
        )}
      </main>
    </div>
  );
};

export default ParineeInvoicePreview;
