import type { Metadata } from "next";
import Link from "next/link";
import PageLegale, { Contact } from "@/components/PageLegale";
import { metaPage, societe } from "@/lib/site";

export const metadata: Metadata = metaPage({
  titre: "Conditions générales de vente · HypnoMorphosis",
  description: "Conditions de vente des expériences HypnoMorphosis : prix, paiement, accès d’un an, droit de rétractation.",
  chemin: "/cgv",
});

// Vente de contenus numériques par une société espagnole à des particuliers, surtout francophones.
// Paiement par Stripe Managed Payments depuis le 2026-11-30 (article 1) : PHI reste le vendeur, Sold Through Link, LLC
// encaisse, gère la TVA du pays de la cliente, les reçus, les factures et les questions de paiement.
// Rétractation (article 7) : délai de 14 jours ; renonciation facultative par case à cocher (directive 2011/83/UE,
// article 16 m) ; sans elle, l'expérience s'ouvre à la fin du délai. Modèle de formulaire : annexe I B de la directive.
export default function Cgv() {
  return (
    <PageLegale titre="Conditions générales de vente" miseAJour="30 novembre 2026">
      <h2>1. Le vendeur et le paiement</h2>
      <p>
        Les expériences HypnoMorphosis sont vendues par {societe.raisonSociale} ({societe.sigle}), {societe.adresse}, CIF{" "}
        {societe.cif} (voir les <Link href="/mentions-legales">mentions légales</Link>). Contact : <Contact email={societe.email} /> ou
        le <Link href="/contact">formulaire de contact</Link>. Le vendeur est responsable envers vous des expériences : leur
        contenu, leur accès, leur conformité à leur description et le traitement de vos réclamations.
      </p>
      <p>
        Le paiement est géré par Sold Through Link, LLC (« Link »), société du groupe Stripe, qui fournit au vendeur le service
        Stripe Managed Payments ; votre commande est indiquée « Sold through Link ». Link encaisse le paiement, qui apparaît
        sur votre relevé sous la forme « LINK.COM* » suivie du nom de la boutique, calcule, perçoit et reverse la TVA ou la
        taxe applicable dans votre pays, vous envoie votre reçu et votre facture, et répond aux questions sur le paiement. Ces
        opérations relèvent des{" "}
        <a href="https://stripe.com/fr/legal/consumer#sold-through-link-terms" target="_blank" rel="noopener">conditions de Link</a>{" "}
        (« Sold Through Link Terms »), présentées sur la page de paiement.
      </p>
      <p>
        Les présentes conditions s’appliquent à tout achat sur le site. Elles sont acceptées en cochant la case prévue avant le
        paiement.
      </p>

      <h2>2. Les expériences</h2>
      <p>
        Une expérience HypnoMorphosis est un contenu numérique : un carnet d’exercices au format PDF, à imprimer ou à remplir sur
        tablette, et des audios d’hypnose guidés, à écouter depuis votre espace personnel. Le contenu et la durée de chaque
        expérience sont décrits sur sa fiche.
      </p>
      <p>L’expérience découverte est gratuite et reste accessible avec un compte, sans limite de durée.</p>
      {/* public adulte confirmé par Bérénice le 2026-11-15 */}
      <p>Les expériences sont réservées aux personnes majeures (18 ans ou plus).</p>

      <h2>3. Le compte</h2>
      <p>
        Un compte est nécessaire pour recevoir l’expérience découverte et pour acheter une expérience. Il est personnel : vous
        êtes responsable de la confidentialité de vos accès et ne devez pas les partager.
      </p>
      <p>
        La création d’un compte et l’achat sont réservés aux personnes majeures. En créant un compte, vous confirmez avoir au
        moins 18 ans.
      </p>

      <h2>4. Les prix</h2>
      <p>
        Les prix sont indiqués en euros, toutes taxes comprises : la TVA ou la taxe applicable dans votre pays est incluse.
        Elle est calculée sur la page de paiement d’après votre adresse de facturation. Selon votre pays, cette page peut vous
        proposer de payer dans votre monnaie. Le prix applicable est celui affiché au moment de la commande. Des codes
        promotionnels peuvent être proposés ponctuellement ; ils se saisissent sur la page de paiement.
      </p>

      <h2>5. Commande et paiement</h2>
      <ul>
        <li>Sur la fiche de l’expérience, vous cliquez sur « Acheter cette expérience » depuis votre compte.</li>
        <li>
          Vous cochez la case par laquelle vous confirmez avoir 18 ans ou plus et accepter les présentes conditions. Vous
          pouvez aussi demander l’accès immédiat à l’expérience, en cochant une seconde case facultative (article 7).
        </li>
        <li>
          Vous payez sur la page sécurisée de Link (article 1). Vos données bancaires sont traitées par Stripe et Link et ne
          sont jamais conservées par le site.
        </li>
        <li>
          Le paiement confirmé, l’expérience s’ouvre dans votre espace personnel : tout de suite si vous avez demandé l’accès
          immédiat, sinon à la fin du délai de rétractation (article 7).
        </li>
      </ul>

      <h2>6. Accès et durée</h2>
      <p>
        L’accès à une expérience achetée est ouvert <strong>pour une durée d’un an</strong> à compter de son ouverture : dès le
        paiement confirmé si vous avez demandé l’accès immédiat, sinon à la fin du délai de rétractation (article 7). Au terme
        de cette année, l’accès peut être prolongé d’un an pour 5,99 € TTC.
      </p>
      <p>
        L’expérience est réservée à l’usage personnel et privé de la personne qui l’a achetée. Il est interdit de copier, de
        partager, de diffuser ou de revendre les audios, le carnet ou les accès.
      </p>
      <p>
        L’accès nécessite une connexion à Internet et un appareil récent (ordinateur, tablette ou téléphone). Nous faisons le
        nécessaire pour que le site reste disponible, sans pouvoir exclure des interruptions ponctuelles, notamment pour
        maintenance.
      </p>

      <h2>7. Droit de rétractation</h2>
      <p>
        Vous disposez d’un délai de <strong>14 jours</strong> pour vous rétracter d’un achat ou d’une prolongation, sans avoir à
        vous justifier ni à payer de pénalité. Le délai court à compter du jour de votre commande, qui n’est pas compté, et
        expire à la fin du quatorzième jour.
      </p>

      <h3>Si vous demandez l’accès immédiat</h3>
      <p>
        Avant le paiement, une case facultative, jamais cochée d’avance, vous permet de demander l’accès immédiat à
        l’expérience et de reconnaître que vous perdez votre droit de rétractation dès cet accès. Si vous la cochez,
        l’expérience s’ouvre dès le paiement confirmé et vous ne pouvez plus vous rétracter (article 16, point m, de la
        directive 2011/83/UE ; article 103, point m, de la loi espagnole de défense des consommateurs ; article L221-28, 13°,
        du Code de la consommation français). Cet accord est conservé avec votre achat et rappelé dans l’e-mail de
        confirmation.
      </p>

      <h3>Si vous ne la cochez pas</h3>
      <p>
        Vous gardez votre droit de rétractation. L’expérience ne s’ouvre dans votre espace qu’à la fin du délai de 14 jours ;
        la date d’ouverture est indiquée après le paiement, dans votre espace et dans l’e-mail de confirmation, et un e-mail
        vous prévient le jour venu.
      </p>

      <h3>Comment vous rétracter</h3>
      <p>
        Informez-nous de votre décision avant la fin du délai, par une déclaration claire : par e-mail à{" "}
        <Contact email={societe.email} /> ou par le <Link href="/contact">formulaire de contact</Link>. Vous pouvez utiliser le
        modèle ci-dessous, sans obligation. Nous vous remboursons la totalité du prix payé au plus tard 14 jours après avoir
        reçu votre demande, par le moyen de paiement utilisé lors de l’achat, sans frais. L’expérience ne s’ouvre pas.
      </p>
      <blockquote>
        <p>
          À l’attention de {societe.raisonSociale}, {societe.adresse}
          {societe.email ? <>, {societe.email}</> : null} :
        </p>
        <p>
          Je vous notifie par la présente ma rétractation du contrat portant sur l’expérience HypnoMorphosis suivante :
          [titre de l’expérience], commandée le [date].
        </p>
        <p>Nom : [votre nom]. Adresse e-mail du compte : [votre adresse]. Date : [date].</p>
      </blockquote>

      <h2>8. Avertissement santé</h2>
      <p>
        Les expériences ne constituent ni un diagnostic, ni un traitement médical ou psychologique, et ne remplacent pas l’avis
        d’un professionnel de santé. Avant d’acheter, prenez connaissance de l’<Link href="/avertissement">avertissement santé</Link>.
      </p>

      <h2>9. Réclamations</h2>
      <p>
        Pour toute question ou réclamation, écrivez-nous : <Contact email={societe.email} /> ou le{" "}
        <Link href="/contact">formulaire de contact</Link>. Nous vous répondons dans les meilleurs délais.
      </p>

      <h2>10. Droit applicable</h2>
      <p>
        Ces conditions sont soumises au droit espagnol. Si vous êtes consommateur et résidez dans un autre pays de l’Union
        européenne, vous gardez la protection des règles impératives de votre pays de résidence. À défaut d’accord amiable, le
        litige peut être porté devant les tribunaux compétents.
      </p>

      <h2>11. Données personnelles</h2>
      <p>
        Les données nécessaires à votre compte et à vos achats sont traitées comme décrit dans la page{" "}
        <Link href="/confidentialite">Confidentialité</Link>.
      </p>
    </PageLegale>
  );
}
