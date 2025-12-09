exports.handler = async (event) => {
  try {
    if (event.httpMethod !== "POST") {
      return { statusCode: 405, body: "Method Not Allowed" };
    }
    const data = JSON.parse(event.body || "{}");
    const {
      vendorName, unit, recipientEmail, invoiceNumber, poNumber,
      invoiceDate, creationDate, property, client, clientAddress,
      clientCityZip, comments, subtotal, items
    } = data;

    const itemsText = (items || [])
      .map((i, idx) => `#${idx + 1}: ${i.name||""} | Qty: ${i.qty||0} | Price: ${i.price||0} | Amount: ${i.amount||0}`)
      .join("\n");

    const textBody = `
Nueva factura desde el portal AQP:

Vendor: ${vendorName||""}
Unit: ${unit||""}
Propiedad: ${property||""}

Invoice:
  Número: ${invoiceNumber||""}
  PO: ${poNumber||""}
  Fecha Factura: ${invoiceDate||""}
  Fecha Creación: ${creationDate||""}

Cliente:
  ${client||""}
  ${clientAddress||""}
  ${clientCityZip||""}

Subtotal: $${(subtotal||0).toFixed(2)}

Line Items:
${itemsText || "Sin productos"}

Comentarios:
${comments || "N/A"}
`.trim();

    const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
    const FROM_EMAIL = process.env.FROM_EMAIL || "tucorreo@dominio.com";

    if (!SENDGRID_API_KEY) {
      return { statusCode: 500, body: "Falta configurar SENDGRID_API_KEY" };
    }

    const toEmail = recipientEmail || "destino@dominio.com";

    const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${SENDGRID_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: toEmail }], subject: `Nueva Invoice: ${invoiceNumber||"Sin número"}` }],
        from: { email: FROM_EMAIL, name: "AQP Vendor Portal" },
        content: [{ type: "text/plain", value: textBody }],
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return { statusCode: 500, body: "Error SendGrid: " + errText };
    }

    return { statusCode: 200, body: JSON.stringify({ ok: true }) };

  } catch (err) {
    return { statusCode: 500, body: "Server error" };
  }
};
