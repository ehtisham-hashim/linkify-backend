/**
 * Temporary email service stub for Step 3.
 * Will be replaced by the Nodemailer SMTP + Amazon SES adapter in Step 4.
 */
export const sendEmail = async ({ to, subject, text }) => {
  console.log(`[Email Stub] To: ${to} | Subject: ${subject}\n${text}`);
  return { provider: "stub", messageId: "stub-local" };
};
