import "server-only";

import { headers } from "next/headers";
import type { Experience } from "@/lib/experiences";
import { urlSite } from "@/lib/site";
import { stripe } from "@/lib/stripe";

// étiquette des sessions du site dans le tableau de bord Stripe (fiche ou Mon espace → Checkout)
const parcours = "hypnomorphosis-fiche-qtwbzmle";

// Code fiscal Stripe des expériences, obligatoire avec Managed Payments (doit figurer dans la liste des codes éligibles :
// docs.stripe.com/payments/managed-payments/eligibility). « On demand Online Courses - pre-recorded audio or audio visual
// content (streamed and downloadable) » : parcours guidé de plusieurs jours (audios enregistrés et carnet d'exercices),
// suivi depuis l'espace de la cliente, contenu à écouter et à télécharger, sans abonnement ni intervention humaine.
const codeFiscal = "txcd_20060258";

// Ouvre une page de paiement Stripe Checkout pour un achat (49 €) ou une prolongation (5,99 €) et renvoie son adresse,
// ou null si Stripe ne répond pas. L'accès est enregistré au retour par le webhook (lib/achats.ts). La date de la
// renonciation au droit de rétractation n'est gardée dans la session que si la case a été cochée : sans elle, l'accès
// s'ouvre à la fin du délai de 14 jours.
export async function ouvrirPaiement(a: {
  experience: Experience;
  type: "achat" | "renouvellement";
  montantCentimes: number;
  nom: string;
  description: string;
  clerkUserId: string;
  email: string | undefined;
  // case « accès immédiat et perte du droit de rétractation » cochée
  renonciation: boolean;
  // page où revenir si la cliente abandonne le paiement
  annulation: string;
}): Promise<string | null> {
  // adresse du site d'où part le paiement (production, prévisualisation ou local), pour y revenir ensuite
  const origine = (await headers()).get("origin") ?? urlSite;
  try {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      line_items: [{
        quantity: 1,
        // prix affichés TTC sur le site : la taxe calculée par Stripe selon le pays de la cliente est comprise dedans
        // (sans tax_behavior, Managed Payments l'ajouterait au prix)
        price_data: {
          currency: "eur",
          unit_amount: a.montantCentimes,
          tax_behavior: "inclusive",
          product_data: { name: a.nom, description: a.description, tax_code: codeFiscal },
        },
      }],
      client_reference_id: a.clerkUserId,
      customer_email: a.email,
      metadata: {
        experience: a.experience.slug,
        type: a.type,
        ...(a.renonciation ? { renonciation_le: new Date().toISOString() } : {}),
      },
      payment_intent_data: { metadata: { experience: a.experience.slug, type: a.type, clerk_user_id: a.clerkUserId } },
      // Managed Payments (accord de Bérénice, 2026-11-30) : la vente passe par Link (Stripe), qui calcule et reverse la
      // TVA du pays de la cliente, envoie reçus et factures et traite les demandes de remboursement. Pas de
      // payment_method_types, automatic_tax, invoice_creation ni descripteur de relevé : Stripe les fixe lui-même.
      managed_payments: { enabled: true },
      allow_promotion_codes: true,
      locale: "fr",
      success_url: `${origine}/espace/achat?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origine}${a.annulation}`,
      integration_identifier: parcours,
    });
    return session.url;
  } catch (erreur) {
    console.error("Session Stripe non créée", erreur instanceof Error ? erreur.message : erreur);
    return null;
  }
}
