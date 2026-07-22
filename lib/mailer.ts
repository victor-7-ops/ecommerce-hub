// Thin wrapper around Resend. In this portfolio demo, if RESEND_API_KEY is not
// set, sends are no-op'd and logged to the console instead — so the app runs
// end-to-end without any real email provider credentials.

interface SendEmailArgs {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: SendEmailArgs): Promise<{
  sent: boolean;
  mocked: boolean;
  id?: string;
}> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.log(`[mailer:mock] Would send "${subject}" to ${to}`);
    return { sent: true, mocked: true };
  }

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      from: "orders@ecommerce-hub-demo.dev",
      to,
      subject,
      html,
    });
    return { sent: true, mocked: false, id: result.data?.id };
  } catch (err) {
    console.error("[mailer] Failed to send email, falling back to mock:", err);
    return { sent: false, mocked: true };
  }
}

export function orderConfirmationEmail(orderId: string, customerName: string, total: number) {
  return {
    subject: `Order Confirmation — ${orderId.slice(0, 8).toUpperCase()}`,
    html: `<p>Hi ${customerName},</p><p>Thanks for your order! Your total is ₱${total.toFixed(
      2
    )}. We'll notify you when it ships.</p>`,
  };
}
