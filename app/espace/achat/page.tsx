import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type Stripe from "stripe";
import { auth } from "@clerk/nextjs/server";
import EnTete from "@/components/EnTete";
import PiedDePage from "@/components/PiedDePage";
import { situationsDu } from "@/lib/acces";
import { enregistrerAchat } from "@/lib/achats";
import { dateLongue } from "@/lib/dates";
import { experience } from "@/lib/experiences";
import { stripe } from "@/lib/stripe";

export const metadata: Metadata = { title: "Merci · HypnoMorphosis", robots: { index: false } };

// Retour de la page de paiement Stripe. Le webhook ouvre l'accès ; cette page l'enregistre aussi (sans doublon)
// pour que la cliente trouve son expérience ouverte tout de suite, même si le webhook arrive après elle. Sans
// renonciation au droit de rétractation, elle annonce la date d'ouverture (fin du délai de 14 jours).
export default async function RetourAchat({ searchParams }: PageProps<"/espace/achat">) {
  const { userId } = await auth.protect();
  const { session_id: idSession } = await searchParams;
  if (typeof idSession !== "string" || !idSession.startsWith("cs_")) notFound();

  let session: Stripe.Checkout.Session;
  try {
    session = await stripe().checkout.sessions.retrieve(idSession);
  } catch {
    notFound();
  }
  // une session ne se lit que par le compte qui l'a payée
  if (session.client_reference_id !== userId) notFound();

  const ouverte = await enregistrerAchat(session);
  const e = experience(session.metadata?.experience ?? "");
  const prolongation = session.metadata?.type === "renouvellement";
  const situation = ouverte ? (await situationsDu(userId)).get(ouverte) : undefined;
  const fin = situation?.fin ?? null;
  // payée sans renonciation au droit de rétractation : ouverture à la fin du délai de 14 jours
  const ouvertureLe = situation?.ouvertureLe ?? null;

  return (
    <>
      <EnTete />
      <main className="espace">
        <section className="espace-tete grain">
          <div className="wrap">
            <span className="caps">Merci</span>
            {ouverte && e && ouvertureLe ? (
              <>
                <h1>{e.titre} <em>vous attend</em></h1>
                <p>
                  Votre paiement est confirmé. Comme vous avez choisi de garder votre droit de rétractation, votre expérience
                  s’ouvrira dans votre espace le <b>{dateLongue(ouvertureLe)}</b>, à la fin du délai légal de 14 jours. Vous
                  recevrez un e-mail ce jour-là.
                </p>
                <div className="espace-actions">
                  <Link className="btn btn-plein" href="/espace">Mon espace</Link>
                </div>
              </>
            ) : ouverte && e && prolongation ? (
              <>
                <h1>{e.titre} <em>est prolongée</em></h1>
                <p>Votre accès est prolongé{fin ? ` jusqu’au ${dateLongue(fin)}` : ""}. Vous retrouvez votre carnet et vos audios dans votre espace.</p>
                <div className="espace-actions">
                  <Link className="btn btn-plein" href={`/espace/experiences/${e.slug}`}>Retrouver mon expérience</Link>
                  <Link className="lien-discret" href="/espace">Mon espace</Link>
                </div>
              </>
            ) : ouverte && e ? (
              <>
                <h1>{e.titre} <em>est ouverte</em></h1>
                <p>Votre expérience vous attend dans votre espace, pour un an. Prenez le temps de vous installer avant de commencer.</p>
                <div className="espace-actions">
                  <Link className="btn btn-plein" href={`/espace/experiences/${e.slug}`}>Commencer mon expérience</Link>
                  <Link className="lien-discret" href="/espace">Mon espace</Link>
                </div>
              </>
            ) : (
              <>
                <h1>Paiement <em>en cours</em></h1>
                <p>Votre paiement est en cours de confirmation. Votre expérience s’ouvrira dans votre espace dès qu’il sera validé.</p>
                <div className="espace-actions">
                  <Link className="btn btn-plein" href="/espace">Mon espace</Link>
                </div>
              </>
            )}
          </div>
        </section>
      </main>
      <PiedDePage />
    </>
  );
}
