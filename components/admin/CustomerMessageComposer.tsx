'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Send, Loader2, AlertCircle, Check } from 'lucide-react';
import { HOME_DELAY } from '@/lib/deplacement';
import { formatEuros } from '@/lib/invoice';
import { STATUS_LABELS, STATUS_ORDER, type DiagnosticStatus } from '@/lib/labels';
import { BUSINESS, GOOGLE_PROFILE } from '@/lib/site';

interface Template {
  label: string;
  subject: string;
  body: string;
  status?: DiagnosticStatus;
}

interface TemplateData {
  reference: string;
  device: string;
  aiDraft: string | null;
  price: number | null;
  travel: number | null;
  town: string | null; // null : la réparation ne se fait pas chez le client
  parcel: boolean;
  askColor: boolean;
}

const euros = (cents: number | null) => (cents === null ? '… €' : formatEuros(cents));

// Contrat conclu à distance : sans cette demande expresse, le client garde 14 jours pour se rétracter après la réparation.
const ORDER_TERMS =
  "Votre réponse « J'accepte » vaut commande avec obligation de paiement, aux conditions de toubatech.eu/cgv. Vous demandez la réparation sans attendre la fin du délai de rétractation de 14 jours, et vous reconnaissez perdre ce droit une fois la réparation terminée.";

/**
 * Devis à domicile : l'accord écrit AVANT la visite permet d'être payé sur place. Signé chez le client,
 * le contrat interdirait tout paiement pendant 7 jours (justice.fr, « Démarchage à domicile »).
 */
function homeQuote({ device, price, travel, town }: TemplateData): string {
  const total = price === null || travel === null ? null : price + travel;
  return `Votre ${device} peut être réparé chez vous.\n\nRéparation : ${euros(price)}, pièce et main-d'œuvre, garantie 12 mois\nDéplacement${town ? ` (${town})` : ''} : ${euros(travel)}\nTotal : ${euros(total)}, à payer une fois l'appareil réparé\n\nPour accepter, répondez « J'accepte » à ce message, avec votre adresse et un moment où vous êtes chez vous. Le technicien vient ${HOME_DELAY}, du lundi au samedi sauf jours fériés. Si la pièce doit être commandée, nous vous donnons la date avant de venir.\n\n${ORDER_TERMS}\n\nÀ bientôt,\nL'équipe TOUBA TECH`;
}

/** Devis par colis : le client accepte, puis envoie. Mondial Relay rembourse 25 € sans option, 500 € au plus (lu le 25/12/2026). */
function parcelQuote({ reference, device, price, travel }: TemplateData): string {
  const total = price === null || travel === null ? null : price + travel;
  return `Votre ${device} peut être réparé à distance, par colis.\n\nRéparation : ${euros(price)}, pièce et main-d'œuvre, garantie 12 mois\nRetour par colis, assurance comprise : ${euros(travel)}\nTotal : ${euros(total)}, à payer une fois l'appareil réparé, avant son retour\n\n1. Répondez « J'accepte » à ce message.\n2. Sauvegardez vos données, éteignez l'appareil et calez-le dans un carton solide, avec votre référence ${reference}.\n3. Envoyez-le depuis mondialrelay.fr, à votre charge. Destinataire : ${BUSINESS.name}, ${BUSINESS.telephoneDisplay}, ${BUSINESS.email}. Locker : …\n4. En payant l'envoi, prenez l'assurance qui couvre la valeur de l'appareil (500 € au plus) : sans elle, Mondial Relay ne rembourse que 25 €.\n\nBatterie gonflée ou abîmée : n'envoyez rien, appelez-nous au ${BUSINESS.telephoneDisplay}. Si l'examen de l'appareil change le prix, nous vous demandons votre accord avant de réparer.\n\n${ORDER_TERMS}\n\nÀ bientôt,\nL'équipe TOUBA TECH`;
}

function templates(data: TemplateData): Template[] {
  const { reference, device, aiDraft, price, town, parcel, askColor } = data;
  const list: Template[] = [
    {
      label: 'Devis',
      status: 'quoted',
      subject: `Votre devis · ${reference}`,
      body:
        town !== null
          ? homeQuote(data)
          : parcel
          ? parcelQuote(data)
          : `Nous avons étudié votre demande concernant votre ${device}.\n\nPré-diagnostic : …\nTarif proposé : ${euros(price)}, pièce et main-d'œuvre, garantie 12 mois.\n\nLe prix définitif vous est confirmé après examen de l'appareil, et nous n'intervenons jamais sans votre accord. Répondez simplement à ce message pour valider : nous conviendrons ensemble du rendez-vous.\n\nÀ bientôt,\nL'équipe TOUBA TECH`,
    },
    {
      label: askColor ? 'Demander la couleur' : 'Question',
      subject: `Une précision sur votre demande · ${reference}`,
      body: `Pour vous proposer un prix juste pour votre ${device}, nous avons besoin d'une précision :\n\n${askColor ? 'De quelle couleur est-il ? La pièce à commander en dépend.' : '…'}\n\nRépondez simplement à ce message. Merci !\n\nL'équipe TOUBA TECH`,
    },
    {
      label: 'Réparation en cours',
      status: 'in_progress',
      subject: `Réparation en cours · ${reference}`,
      body: `Bonne nouvelle : la réparation de votre ${device} a commencé. Nous vous prévenons dès qu'il est prêt.\n\nÀ bientôt,\nL'équipe TOUBA TECH`,
    },
    {
      label: 'Appareil prêt',
      status: 'ready',
      subject: `Votre ${device} est prêt · ${reference}`,
      body: `Votre ${device} est réparé et a passé nos tests de fonctionnement. ${parcel ? 'Dès votre paiement reçu, nous vous le renvoyons par Mondial Relay, avec le numéro de suivi.' : `Vous pouvez venir le récupérer à l'atelier ; pensez à votre référence ${reference}.`}\n\nÀ très vite,\nL'équipe TOUBA TECH`,
    },
    {
      // Google interdit d'offrir quelque chose contre un avis, ou de n'en demander qu'aux clients contents.
      label: 'Demander un avis',
      status: 'completed',
      subject: `Votre avis sur la réparation · ${reference}`,
      body: `Merci de nous avoir confié votre ${device}.\n\nPouvez-vous dire sur Google comment la réparation s'est passée ? Une phrase suffit, avec un compte Google :\n${GOOGLE_PROFILE}/review\n\nDites ce que vous en pensez vraiment, en bien ou en mal : cela aide les habitants du coin à choisir.\n\nVotre réparation est garantie 12 mois. Au moindre souci, répondez à ce message.\n\nMerci,\nL'équipe TOUBA TECH`,
    },
  ];
  if (aiDraft) list.unshift({ label: '✦ Proposition IA', status: 'quoted', subject: `Votre devis · ${reference}`, body: aiDraft });
  return list;
}

/** Écrire au client depuis la fiche : email aux couleurs du site + mise à jour du statut, ou SMS s'il n'a pas donné d'email. */
export function CustomerMessageComposer({
  diagnosticId,
  email,
  phone,
  currentStatus,
  ...data
}: {
  diagnosticId: string;
  email: string;
  phone: string;
  currentStatus: DiagnosticStatus;
} & TemplateData) {
  const { reference } = data;
  const router = useRouter();
  const [subject, setSubject] = useState(`Votre demande ${reference}`);
  const [body, setBody] = useState('');
  const [status, setStatus] = useState<DiagnosticStatus>(currentStatus);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  function apply(t: Template) {
    setSubject(t.subject);
    setBody(t.body);
    setStatus(t.status ?? currentStatus);
    setResult(null);
  }

  async function send() {
    if (!window.confirm(`Envoyer ce message à ${email} ?`)) return;
    setSending(true);
    setResult(null);
    try {
      const res = await fetch(`/api/admin/diagnostics/${diagnosticId}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, body, status }),
      });
      const json = await res.json().catch(() => ({}));
      // Session expirée : le middleware redirige vers la page de connexion (200 en HTML, sans ok).
      if (!res.ok || !json.ok) throw new Error(json.error ?? 'Session expirée : reconnectez-vous puis réessayez.');
      setResult({ ok: true, text: [`Message envoyé à ${json.sentTo}.`, ...(json.warnings ?? [])].join(' ') });
      setBody('');
      router.refresh();
    } catch (err) {
      setResult({ ok: false, text: err instanceof Error ? err.message : 'Envoi impossible.' });
    } finally {
      setSending(false);
    }
  }

  const field = 'w-full rounded-xl border border-ink/12 bg-bone px-4 py-2.5 text-[14px] text-ink placeholder:text-ink-300 focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {templates(data).map((t) => (
          <button
            key={t.label}
            type="button"
            onClick={() => apply(t)}
            className="rounded-full border border-ink/12 px-3 py-1 text-xs text-ink-600 transition-colors hover:border-ink/30 hover:text-ink"
          >
            {t.label}
          </button>
        ))}
      </div>

      {email && (
        <label className="block">
          <span className="font-mono text-[10px] tracking-[0.18em] text-ink-400 uppercase">Objet</span>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} className={`mt-1.5 ${field}`} />
        </label>
      )}

      <label className="block">
        <span className="font-mono text-[10px] tracking-[0.18em] text-ink-400 uppercase">Message (après « Bonjour {'<prénom>'}, »)</span>
        <textarea
          rows={9}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={5000}
          placeholder="Choisissez un modèle ci-dessus ou écrivez votre message…"
          className={`mt-1.5 resize-y leading-relaxed ${field}`}
        />
      </label>

      {email ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <label className="block sm:w-64">
            <span className="font-mono text-[10px] tracking-[0.18em] text-ink-400 uppercase">Statut du dossier après envoi</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as DiagnosticStatus)} className={`mt-1.5 ${field}`}>
              {STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                  {s === currentStatus ? ' (actuel)' : ''}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={send}
            disabled={sending || subject.trim().length < 3 || body.trim().length < 10}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-5 py-2.5 text-sm text-bone transition-colors hover:bg-ink-700 disabled:opacity-50"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Envoyer au client
          </button>
        </div>
      ) : (
        <a
          // « ?& » : iPhone attend « & », Android attend « ? »
          href={`sms:${phone.replace(/[^\d+]/g, '')}?&body=${encodeURIComponent(`Bonjour,\n\n${body}`)}`}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-5 py-2.5 text-sm text-bone transition-colors hover:bg-ink-700"
        >
          <Send className="h-4 w-4" aria-hidden="true" /> Envoyer par SMS
        </a>
      )}

      {result && (
        <p
          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
            result.ok ? 'border-emerald/30 bg-emerald/5 text-ink' : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {result.ok ? <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald" /> : <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />}
          {result.text}
        </p>
      )}

      <p className="text-xs leading-relaxed text-ink-500">
        {email
          ? "Le client reçoit un email aux couleurs de TOUBA TECH : logo, référence du dossier, appareil, avancement de la réparation et vos coordonnées. Il peut répondre directement à l'email."
          : "Ce client n'a pas donné d'email. Le bouton ouvre le message dans les SMS de votre téléphone ; changez ensuite le statut en haut de la page."}
      </p>
    </div>
  );
}
