import "server-only";

import { after } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import type Stripe from "stripe";
import { periodeProlongation, situationsDu } from "@/lib/acces";
import { finDelaiRetractation } from "@/lib/dates";
import { db, schema } from "@/lib/db";
import { envoyerConfirmationAchat, envoyerRemboursement } from "@/lib/email/automatiques";
import { experience } from "@/lib/experiences";
import { stripe } from "@/lib/stripe";

// Durée d'accès d'un achat : un an, prolongeable d'un an à 5,99 € (metadata.type « renouvellement »). Sans renonciation
// au droit de rétractation (metadata.renonciation_le absente), l'accès ne s'ouvre qu'à la fin du délai de 14 jours.
const unAn = 365 * 24 * 60 * 60 * 1000;

// Enregistre l'accès payé par une session Checkout (achat ou prolongation). Appelée par le webhook (qui fait foi) et
// par la page de retour (pour que la cliente n'attende pas) : `stripe_session_id` étant unique, le second appel ne crée
// rien. Renvoie le slug de l'expérience ouverte, ou null si la session n'ouvre rien.
export async function enregistrerAchat(session: Stripe.Checkout.Session): Promise<string | null> {
  // paiement différé encore en attente : l'accès s'ouvrira avec checkout.session.async_payment_succeeded
  if (session.payment_status === "unpaid") return null;

  const clerkUserId = session.client_reference_id;
  const slug = session.metadata?.experience;
  const e = slug ? experience(slug) : undefined;
  if (!clerkUserId || !e || e.prix === null) {
    console.error("Achat Stripe sans compte ou expérience reconnue", session.id);
    return null;
  }

  // prolongation : un an de plus à partir de la fin en cours (ou d'aujourd'hui si l'accès a pris fin)
  const renouvellement = session.metadata?.type === "renouvellement";
  let periode = renouvellement
    ? periodeProlongation((await situationsDu(clerkUserId)).get(e.slug)?.fin ?? null)
    : { debut: new Date(), fin: new Date(Date.now() + unAn) };

  // case de renonciation non cochée : rien ne s'ouvre avant la fin du délai de rétractation de 14 jours, compté depuis
  // la commande (création de la session). L'année d'accès part de cette ouverture. Une prolongation qui commence de
  // toute façon après le délai (accès encore en cours) n'est pas décalée.
  const renonciation = session.metadata?.renonciation_le;
  let ouvertureDifferee = false;
  if (!renonciation) {
    const ouverture = finDelaiRetractation(new Date(session.created * 1000));
    if (periode.debut < ouverture) {
      periode = { debut: ouverture, fin: new Date(ouverture.getTime() + unAn) };
      // l'expérience reste fermée jusque-là, sauf si un accès en cours la couvre déjà
      ouvertureDifferee = !(await situationsDu(clerkUserId)).get(e.slug)?.ouverte;
    }
  }
  const [ligne] = await db
    .insert(schema.acces)
    .values({
      clerkUserId,
      experience: e.slug,
      origine: renouvellement ? "renouvellement" : "achat",
      debut: periode.debut,
      fin: periode.fin,
      stripeSessionId: session.id,
      montantCentimes: session.amount_total,
      renonciationLe: renonciation ? new Date(renonciation) : null,
    })
    .onConflictDoNothing({ target: schema.acces.stripeSessionId })
    .returning();
  // première fois que ce paiement est enregistré : e-mail de confirmation, après la réponse (webhook ou page de retour)
  if (ligne) after(() => envoyerConfirmationAchat(ligne, session.customer_details?.email ?? session.customer_email, ouvertureDifferee));
  return e.slug;
}

// Paiement remboursé en entier (rétractation dans le délai de 14 jours, remboursement accordé par Link, geste commercial)
// ou litige perdu : la ligne d'accès payée par ce paiement est marquée remboursée et n'ouvre plus rien (lib/acces.ts),
// qu'elle soit déjà ouverte ou en attente de la fin du délai. Appelée par le webhook (charge.refunded,
// charge.dispute.closed). Un remboursement partiel ne change rien. Le lien se fait par le PaymentIntent : la session
// Checkout qui l'a créé porte l'identifiant gardé dans `acces.stripe_session_id`. Après un remboursement (pas un litige
// perdu, où la cliente a elle-même contesté le paiement auprès de sa banque), un e-mail la prévient que l'accès est fermé.
export async function enregistrerRemboursement(paymentIntent: string | null, motif: "remboursement" | "litige perdu"): Promise<void> {
  if (!paymentIntent) return;
  const { data: sessions } = await stripe().checkout.sessions.list({ payment_intent: paymentIntent, limit: 1 });
  const session = sessions[0];
  if (!session) {
    console.error("Remboursement Stripe sans session Checkout du site", paymentIntent);
    return;
  }
  const lignes = await db
    .update(schema.acces)
    .set({ rembourseLe: new Date() })
    .where(and(eq(schema.acces.stripeSessionId, session.id), isNull(schema.acces.rembourseLe)))
    .returning();
  if (motif === "remboursement") for (const ligne of lignes) after(() => envoyerRemboursement(ligne));
  console.log(`Accès clos après ${motif}`, session.id, lignes.length ? "ligne marquée remboursée" : "déjà fait ou ligne absente");
}
