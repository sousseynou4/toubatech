import { Resend } from 'resend';
import { render } from '@react-email/render';
import DiagnosticConfirmationEmail from '@/components/emails/DiagnosticConfirmation';
import TeamNotificationEmail from '@/components/emails/TeamNotification';
import CustomerMessageEmail, { type CustomerMessageEmailProps } from '@/components/emails/CustomerMessage';
import type { DiagnosticPayload } from './validation';

function getResend() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is missing — add it to .env.local');
  }
  return new Resend(apiKey);
}

// Expéditeur : une adresse du domaine toubatech.eu (vérifié chez Resend).
// L'adresse de test onboarding@resend.dev ne peut écrire qu'au propriétaire du compte Resend :
// avec elle, ni le client ni l'équipe ne reçoivent rien. On l'ignore donc si elle traîne dans la config.
const DEFAULT_FROM = 'contact@toubatech.eu';
const configuredFrom = process.env.RESEND_FROM_EMAIL?.trim();
if (configuredFrom?.endsWith('@resend.dev')) {
  console.warn(`[email] RESEND_FROM_EMAIL=${configuredFrom} est une adresse de test Resend : envoi depuis ${DEFAULT_FROM}`);
}
const FROM = configuredFrom && !configuredFrom.endsWith('@resend.dev') ? configuredFrom : DEFAULT_FROM;
const TEAM_EMAIL = process.env.RESEND_TEAM_NOTIFICATION_EMAIL;

interface SendDiagnosticEmailsArgs {
  reference: string;
  data: DiagnosticPayload;
  /** Frais notés sur la demande ; null : sur devis. */
  travelCents: number | null;
}

interface EmailResult {
  customerEmailId: string | null;
  teamEmailId: string | null;
  errors: string[];
}

/**
 * Send both the customer confirmation and the internal team notification.
 * Errors are collected (not thrown) so a partial failure doesn't fail
 * the whole API request — the diagnostic is already saved in DB.
 */
export async function sendDiagnosticEmails({
  reference,
  data,
  travelCents,
}: SendDiagnosticEmailsArgs): Promise<EmailResult> {
  const resend = getResend();
  const errors: string[] = [];
  let customerEmailId: string | null = null;
  let teamEmailId: string | null = null;

  // ── Customer confirmation ─────────────────────────────────────
  try {
    const html = await render(
      DiagnosticConfirmationEmail({
        reference,
        fullName: data.fullName,
        device: data.device,
        brand: data.brand,
        model: data.model,
        color: data.color,
        problems: data.problems,
        problemDetails: data.problemDetails,
        incident: data.incident,
        incidentDetails: data.incidentDetails,
        pickup: data.pickup,
        city: data.city,
        travelCents,
        preferredDate: data.preferredDate || '',
        preferredTime: data.preferredTime,
      })
    );
    const text = await render(
      DiagnosticConfirmationEmail({
        reference,
        fullName: data.fullName,
        device: data.device,
        brand: data.brand,
        model: data.model,
        color: data.color,
        problems: data.problems,
        problemDetails: data.problemDetails,
        incident: data.incident,
        incidentDetails: data.incidentDetails,
        pickup: data.pickup,
        city: data.city,
        travelCents,
        preferredDate: data.preferredDate || '',
        preferredTime: data.preferredTime,
      }),
      { plainText: true }
    );

    const result = await resend.emails.send({
      from: `TOUBA TECH <${FROM}>`,
      to: data.email,
      subject: `Votre demande est bien reçue · ${reference}`,
      html,
      text,
      reply_to: TEAM_EMAIL || undefined,
      tags: [
        { name: 'category', value: 'diagnostic_confirmation' },
        { name: 'reference', value: reference },
      ],
    });

    if (result.error) {
      errors.push(`customer: ${result.error.message}`);
    } else {
      customerEmailId = result.data?.id ?? null;
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'unknown';
    errors.push(`customer: ${msg}`);
  }

  // ── Team notification ─────────────────────────────────────────
  if (TEAM_EMAIL) {
    try {
      const html = await render(
        TeamNotificationEmail({
          reference,
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          device: data.device,
          brand: data.brand,
          model: data.model,
          color: data.color,
          problems: data.problems,
          problemDetails: data.problemDetails,
          incident: data.incident,
          incidentDetails: data.incidentDetails,
          pickup: data.pickup,
          city: data.city,
          travelCents,
          preferredDate: data.preferredDate || '',
          preferredTime: data.preferredTime,
          source: data.source,
        })
      );

      const urgent =
        data.problems.includes('oxydation') ||
        data.problems.includes('micro-soudure');

      const result = await resend.emails.send({
        from: `TOUBA TECH <${FROM}>`,
        to: TEAM_EMAIL,
        subject: `${urgent ? '⚠ ' : ''}${data.pickup === 'domicile' ? `Visite à domicile, ${data.city || 'commune à demander'}` : 'Nouvelle demande'} ${reference} — ${data.brand} ${data.model}`,
        html,
        reply_to: data.email,
        tags: [
          { name: 'category', value: 'team_notification' },
          { name: 'reference', value: reference },
        ],
      });

      if (result.error) {
        errors.push(`team: ${result.error.message}`);
      } else {
        teamEmailId = result.data?.id ?? null;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'unknown';
      errors.push(`team: ${msg}`);
    }
  }

  return { customerEmailId, teamEmailId, errors };
}

/**
 * Message de suivi écrit depuis l'admin, envoyé au client aux couleurs du site.
 * Renvoie l'id Resend ; lève une erreur si l'email n'est pas parti.
 */
export async function sendCustomerMessage(
  to: string,
  subject: string,
  props: CustomerMessageEmailProps
): Promise<string | null> {
  const email = CustomerMessageEmail(props);
  const result = await getResend().emails.send({
    from: `TOUBA TECH <${FROM}>`,
    to,
    subject,
    html: await render(email),
    text: await render(email, { plainText: true }),
    reply_to: TEAM_EMAIL || undefined,
    tags: [
      { name: 'category', value: 'customer_message' },
      { name: 'reference', value: props.reference },
    ],
  });
  if (result.error) throw new Error(result.error.message);
  return result.data?.id ?? null;
}
