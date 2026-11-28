import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Apparitions from "@/components/Apparitions";
import DonneesStructurees from "@/components/DonneesStructurees";
import EnTete from "@/components/EnTete";
import FormulaireAchat from "@/components/FormulaireAchat";
import PiedDePage from "@/components/PiedDePage";
import { Icone } from "@/components/Icones";
import { experience, experiencesADecouvrir } from "@/lib/experiences";
import { metaPage, organisation, urlSite } from "@/lib/site";
import { achatOuvert } from "@/lib/stripe";
import { acheter } from "./actions";

const delai = (rang: number) => ({ "--delai": `${rang * 0.25}s` }) as CSSProperties;

// une page par expérience payante ; la découverte a son propre parcours (/inscription)
export const dynamicParams = false;
export function generateStaticParams() {
  return experiencesADecouvrir().map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps<"/experiences/[slug]">): Promise<Metadata> {
  const e = experience((await params).slug);
  if (!e) return {};
  return metaPage({
    titre: `${e.titre} · Expérience HypnoMorphosis`,
    description: `${e.resume} Une expérience d’hypnose de ${e.jours} jours à vivre chez soi : carnet à imprimer, 5 audios guidés et ${e.jours} exercices, par Bérénice, hypnothérapeute.`,
    chemin: `/experiences/${e.slug}`,
  });
}


// passages entre ** du brief, mis en valeur
function Paragraphe({ texte }: { texte: string }) {
  return <p>{texte.split("**").map((morceau, i) => (i % 2 ? <strong key={i}>{morceau}</strong> : morceau))}</p>;
}

// Textes de Bérénice, repris mot pour mot de son brief (docs/SITE INTERNET.pdf, section 5), typographie corrigée.
// L'achat s'ouvre quand les clés Stripe sont posées (lib/stripe.ts, lu à la construction du site) ; avant, bouton inactif.
export default async function FicheExperience({ params }: PageProps<"/experiences/[slug]">) {
  const e = experience((await params).slug);
  if (!e?.fiche || !e.prix) notFound();
  const { fiche } = e;
  const ouvert = achatOuvert();

  // l'expérience comme produit numérique de la marque, avec son prix
  const donnees = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${e.titre} · Expérience HypnoMorphosis`,
    description: `${e.resume} ${fiche.explorer[0].replaceAll("**", "")}`,
    image: `${urlSite}${e.couverture}`,
    url: `${urlSite}/experiences/${e.slug}`,
    brand: { "@type": "Brand", name: "HypnoMorphosis" },
    offers: {
      "@type": "Offer",
      price: e.prix.replace(/[^\d,.]/g, "").replace(",", "."),
      priceCurrency: "EUR",
      // précommande tant que l'achat n'est pas ouvert
      availability: ouvert ? "https://schema.org/InStock" : "https://schema.org/PreOrder",
      url: `${urlSite}/experiences/${e.slug}`,
      seller: { "@id": organisation["@id"] },
    },
  };

  // Un seul formulaire d'achat (case CGV et renonciation, puis paiement), en bas de la fiche, après la lecture ;
  // en haut, le prix et un bouton qui y descend (demande d'Alexis, 2026-11-28 : la case en double faisait trop).
  const achatBas = ouvert ? (
    <FormulaireAchat action={acheter.bind(null, e.slug)} prix={e.prix} />
  ) : (
    <div className="fiche-achat">
      <span className="prix">{e.prix}</span>
      <span className="btn btn-plein inactif" aria-disabled="true">Achat bientôt disponible</span>
    </div>
  );
  const achatHaut = ouvert ? (
    <div className="fiche-achat">
      <span className="prix">{e.prix}</span>
      <a className="btn btn-plein" href="#acheter">Acheter cette expérience</a>
    </div>
  ) : (
    achatBas
  );

  return (
    <>
      <DonneesStructurees donnees={donnees} />
      <EnTete />
      <main>
        <section className="fiche-ouverture grain">
          <div className="wrap">
            <div className="fiche-couv revele">
              <Image src={e.couverture} alt={`Couverture du carnet ${e.titre}`} fill sizes="(max-width: 820px) 80vw, 400px" priority />
            </div>
            <div className="revele" style={delai(1)}>
              <span className="caps">Expérience · {e.duree}</span>
              <h1>{e.titre}</h1>
              <p className="sous-titre">{e.resume}</p>
              {achatHaut}
            </div>
          </div>
        </section>

        <section className="histoire-recit fiche-recit">
          <div className="colonne revele">
            <h2 className="section">Vous vous reconnaîtrez peut-être…</h2>
            {fiche.reconnaitre.map((t) => <Paragraphe key={t} texte={t} />)}
            <h2 className="section">Ce que vous allez explorer</h2>
            {fiche.explorer.map((t) => <Paragraphe key={t} texte={t} />)}
            <h2 className="section">{fiche.retrouverTitre}</h2>
            {fiche.retrouver.map((t) => <Paragraphe key={t} texte={t} />)}
          </div>
        </section>

        <section className="fiche-details">
          <div className="wrap">
            <div className="revele">
              <h2 className="section">Votre expérience en un coup d’œil</h2>
              <ul className="acces">
                <li><Icone nom="sablier" /><span><b>{e.jours} jours</b> d’expérience</span></li>
                <li><Icone nom="carnet" /><span><b>Un cahier d’accompagnement{fiche.pages ? ` de ${fiche.pages} pages` : ""}</b> à imprimer ou à remplir sur tablette</span></li>
                <li><Icone nom="casque" /><span><b>5 expériences audio guidées</b></span></li>
                <li><Icone nom="plume" /><span><b>{e.jours} exercices</b>, un par jour</span></li>
                <li><Icone nom="spirale" /><span><b>Des expériences hypnotiques</b> et des exercices d’introspection</span></li>
              </ul>
            </div>
            <div className="revele" style={delai(1)}>
              <h2 className="section">Comment cela fonctionne&nbsp;?</h2>
              <ol className="etapes">
                <li><b>Vous achetez votre expérience</b><span>Après votre achat, vous recevez vos accès personnels à votre espace privé HypnoMorphosis.</span></li>
                <li><b>Vous téléchargez votre cahier</b><span>Votre cahier d’accompagnement est disponible dans votre espace. Vous pouvez l’imprimer ou l’ouvrir sur votre tablette, et y réaliser directement les différents exercices.</span></li>
                <li><b>Vous vivez l’expérience, jour après jour</b><span>Pendant {e.jours} jours, vous avancez à votre rythme à travers les exercices, les expériences hypnotiques et les audios guidés accessibles directement depuis votre espace privé.</span></li>
                <li><b>Vous laissez l’expérience faire son chemin</b><span>Chaque étape vous invite à expérimenter, observer et avancer progressivement au fil des {e.jours} jours.</span></li>
              </ol>
            </div>
          </div>
        </section>

        <section className="fiche-fin grain" id="acheter">
          <div className="wrap revele">
            <span className="caps">{e.titre} · {e.duree}</span>
            <p className="sous-titre">{e.resume}</p>
            {achatBas}
            <p className="essai">Envie d’essayer d’abord&nbsp;? <Link href="/inscription">L’expérience découverte est gratuite</Link></p>
          </div>
        </section>
      </main>
      <PiedDePage />
      <Apparitions />
    </>
  );
}
