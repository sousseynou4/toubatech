import { Body, Container, Head, Hr, Html, Img, Link, Preview, Section, Text } from '@react-email/components';
import { STATUS_LABELS, type DiagnosticStatus } from '@/lib/labels';
import { BUSINESS, FULL_ADDRESS, LEGAL, SITE_URL, absoluteUrl } from '@/lib/site';

/** Message de suivi envoyé au client depuis l'admin (fiche d'une demande). */
export interface CustomerMessageEmailProps {
  fullName: string;
  reference: string;
  device: string;
  problems: string;
  status: DiagnosticStatus;
  body: string;
}

// Couleurs en hex : les variables CSS ne marchent pas dans les clients mail.
const C = {
  ink: '#003366',
  ink400: '#2D5A8E',
  ink300: '#5C84B0',
  emerald: '#339966',
  emerald5: '#E8F5EE',
  bone: '#FAFAF7',
  mist: '#F0F0F0',
  border: '#E5E7EB',
};
const MONO = '"SF Mono", Menlo, Consolas, monospace';
const eyebrow = { fontSize: '10px', letterSpacing: '0.18em', textTransform: 'uppercase' as const, color: C.ink300, fontFamily: MONO, margin: 0 };

// Étapes montrées au client ; chaque statut interne pointe vers l'une d'elles.
const STEPS = ['Demande reçue', 'Diagnostic', 'Devis', 'Réparation', 'Prêt'];
const STEP_OF: Record<DiagnosticStatus, number> = {
  received: 0, analyzing: 1, quoted: 2, approved: 2, in_progress: 3, testing: 3, ready: 4, completed: 4, cancelled: -1,
};

export default function CustomerMessageEmail({
  fullName = 'Client',
  reference = 'TT-260510-XXXX',
  device = 'Smartphone · Apple iPhone 13',
  problems = 'Écran cassé',
  status = 'quoted',
  body = 'Bonjour,\n\nVotre appareil est prêt.',
}: CustomerMessageEmailProps) {
  const current = STEP_OF[status];
  return (
    <Html lang="fr">
      <Head />
      <Preview>{`${STATUS_LABELS[status]} · ${reference} — ${body.slice(0, 90)}`}</Preview>
      <Body style={{ backgroundColor: C.bone, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif', margin: 0, padding: 0 }}>
        <Container style={{ maxWidth: '560px', margin: '0 auto', padding: '24px 16px' }}>
          {/* En-tête : logo du site */}
          <Section style={{ backgroundColor: '#FFFFFF', padding: '22px 32px', borderRadius: '16px 16px 0 0', border: `1px solid ${C.border}`, borderBottom: `3px solid ${C.emerald}` }}>
            <table cellPadding={0} cellSpacing={0} style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tr>
                <td style={{ width: '44px', verticalAlign: 'middle' }}>
                  <Link href={SITE_URL}>
                    <Img src={absoluteUrl('/apple-icon.png')} width="36" height="36" alt="TOUBA TECH" style={{ borderRadius: '9px', display: 'block' }} />
                  </Link>
                </td>
                <td style={{ verticalAlign: 'middle' }}>
                  <Text style={{ fontSize: '16px', fontWeight: 600, color: C.ink, margin: 0, letterSpacing: '-0.01em' }}>
                    TOUBA <span style={{ color: C.emerald }}>TECH</span>
                  </Text>
                </td>
                <td style={{ verticalAlign: 'middle', textAlign: 'right' }}>
                  <Text style={eyebrow}>Suivi de réparation</Text>
                </td>
              </tr>
            </table>
          </Section>

          <Section style={{ backgroundColor: '#FFFFFF', padding: '32px', borderLeft: `1px solid ${C.border}`, borderRight: `1px solid ${C.border}` }}>
            <span style={{ display: 'inline-block', padding: '4px 10px', backgroundColor: C.emerald5, borderRadius: '999px', color: C.emerald, fontSize: '11px', letterSpacing: '0.14em', textTransform: 'uppercase', fontFamily: MONO, fontWeight: 500 }}>
              {STATUS_LABELS[status]}
            </span>

            <Text style={{ fontSize: '22px', fontWeight: 500, color: C.ink, margin: '20px 0 0 0', letterSpacing: '-0.02em' }}>
              Bonjour {fullName.split(' ')[0]},
            </Text>
            <Text style={{ fontSize: '15px', color: C.ink, lineHeight: 1.65, margin: '12px 0 0 0', whiteSpace: 'pre-line' }}>
              {/* Certaines messageries ne rendent pas une adresse cliquable d'elles-mêmes. */}
              {body.split(/(https:\/\/\S*[^\s.,;:!?)»])/).map((part, i) =>
                i % 2 ? <Link key={i} href={part} style={{ color: C.ink, textDecoration: 'underline', wordBreak: 'break-all' }}>{part.replace('https://', '')}</Link> : part
              )}
            </Text>

            {/* Avancement */}
            {current >= 0 && (
              <Section style={{ marginTop: '28px' }}>
                <Text style={{ ...eyebrow, marginBottom: '12px' }}>Où en est votre appareil</Text>
                <table cellPadding={0} cellSpacing={0} style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <tr>
                    {STEPS.map((step, i) => (
                      <td key={step} style={{ width: '20%', textAlign: 'center', verticalAlign: 'top', padding: '0 2px' }}>
                        <div style={{ height: '6px', borderRadius: '3px', backgroundColor: i <= current ? C.emerald : C.border }} />
                        <Text style={{ fontSize: '11px', lineHeight: 1.3, margin: '8px 0 0 0', color: i === current ? C.ink : C.ink300, fontWeight: i === current ? 600 : 400 }}>
                          {step}
                        </Text>
                      </td>
                    ))}
                  </tr>
                </table>
              </Section>
            )}

            {/* Dossier */}
            <Section style={{ marginTop: '28px', padding: '18px 20px', backgroundColor: C.bone, borderRadius: '12px', border: `1px solid ${C.border}` }}>
              <Text style={eyebrow}>Votre dossier</Text>
              <Text style={{ fontSize: '18px', fontWeight: 600, color: C.ink, margin: '6px 0 0 0', fontFamily: MONO }}>{reference}</Text>
              <Text style={{ fontSize: '13px', color: C.ink400, margin: '8px 0 0 0', lineHeight: 1.5 }}>
                {device}
                <br />
                {problems}
              </Text>
            </Section>

            <Hr style={{ borderColor: C.border, margin: '28px 0 20px 0' }} />

            {/* Contact */}
            <Text style={{ fontSize: '14px', color: C.ink, margin: 0, lineHeight: 1.7 }}>
              <strong style={{ color: C.emerald }}>Une question ?</strong> Répondez simplement à cet email, ou appelez-nous au{' '}
              <Link href={`tel:${BUSINESS.telephone}`} style={{ color: C.ink, textDecoration: 'underline', whiteSpace: 'nowrap' }}>{BUSINESS.telephoneDisplay}</Link>.
              <br />
              Atelier : {FULL_ADDRESS}
            </Text>
          </Section>

          {/* Pied de page */}
          <Section style={{ backgroundColor: C.mist, padding: '20px 32px', borderRadius: '0 0 16px 16px', border: `1px solid ${C.border}`, borderTop: 'none' }}>
            <Text style={{ fontSize: '12px', color: C.ink400, margin: 0, lineHeight: 1.6, textAlign: 'center' }}>
              <Link href={SITE_URL} style={{ color: C.ink400 }}>TOUBA TECH</Link> · Réparation & reconditionné · Lorient
            </Text>
            <Text style={{ fontSize: '11px', color: C.ink300, margin: '6px 0 0 0', lineHeight: 1.5, textAlign: 'center' }}>
              {LEGAL.ownerWithStatus} · SIRET {LEGAL.siret} · {BUSINESS.email}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
