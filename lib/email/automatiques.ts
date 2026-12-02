import "server-only";

import { clerkClient } from "@clerk/nextjs/server";
import { and, eq, gt, gte, inArray, isNotNull, isNull, lt, lte, ne, notExists, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, schema } from "@/lib/db";
import { experience } from "@/lib/experiences";
import { envoyerEmail } from "./envoi";
import { emailBienvenue, emailConfirmationAchat, emailOuverture, emailRappelFin, emailRemboursement, emailSoutien } from "./modeles";

// Déclenchement des e-mails automatiques. Chaque e-mail a une référence unique (le compte, ou la ligne d'accès) :
// un même événement reçu deux fois n'envoie qu'un e-mail.

type Ligne = typeof schema.acces.$inferSelect;

async function coordonnees(clerkUserId: string) {
  const compte = await (await clerkClient()).users.getUser(clerkUserId);
  return { email: compte.primaryEmailAddress?.emailAddress ?? null, prenom: compte.firstName };
}

// Création du compte (webhook Clerk user.created)
export async function envoyerBienvenue(a: { clerkUserId: string; email: string; prenom: string | null }) {
  await envoyerEmail({ a: a.email, type: "bienvenue", reference: a.clerkUserId, clerkUserId: a.clerkUserId, contenu: emailBienvenue(a.prenom) });
}

// Achat ou prolongation enregistré (lib/achats.ts) ; l'adresse vient de Stripe si elle y est, sinon du compte.
// `ouvertureDifferee` : sans renonciation, l'accès ne s'ouvre qu'à la fin du délai de rétractation (ligne.debut).
export async function envoyerConfirmationAchat(ligne: Ligne, emailStripe: string | null | undefined, ouvertureDifferee: boolean) {
  const e = experience(ligne.experience);
  if (!e || !ligne.fin) return;
  const { email, prenom } = await coordonnees(ligne.clerkUserId);
  const a = emailStripe || email;
  if (!a) return;
  await envoyerEmail({
    a,
    type: ligne.origine === "renouvellement" ? "confirmation_prolongation" : "confirmation_achat",
    reference: ligne.id,
    clerkUserId: ligne.clerkUserId,
    contenu: emailConfirmationAchat({ prenom, experience: e, montantCentimes: ligne.montantCentimes, debut: ligne.debut, fin: ligne.fin, renonciationLe: ligne.renonciationLe, ouvertureDifferee, prolongation: ligne.origine === "renouvellement" }),
  });
}

// Remboursement total enregistré (lib/achats.ts) : la ligne d'accès vient d'être marquée remboursée. Une fois par ligne.
export async function envoyerRemboursement(ligne: Ligne) {
  const e = experience(ligne.experience);
  if (!e) return;
  const { email, prenom } = await coordonnees(ligne.clerkUserId);
  if (!email) return;
  await envoyerEmail({
    a: email,
    type: "remboursement",
    reference: ligne.id,
    clerkUserId: ligne.clerkUserId,
    contenu: emailRemboursement({
      prenom,
      experience: e,
      montantCentimes: ligne.montantCentimes,
      prolongation: ligne.origine === "renouvellement",
      pasEncoreOuvert: ligne.debut > (ligne.rembourseLe ?? new Date()),
    }),
  });
}

const jour = 24 * 60 * 60 * 1000;

// Tâche planifiée du matin : mot de soutien aux achats d'il y a au moins 15 jours, jamais encore envoyé.
// La fenêtre de 15 à 30 jours évite d'écrire à d'anciens achats si la tâche a été arrêtée un temps.
export async function envoyerSoutiens() {
  const maintenant = Date.now();
  const deja = alias(schema.emails, "deja");
  const lignes = await db
    .select({ acces: schema.acces })
    .from(schema.acces)
    // la référence d'un e-mail est du texte, l'identifiant d'un accès un uuid : comparaison après conversion
    .leftJoin(deja, and(eq(deja.type, "soutien"), eq(deja.reference, sql`${schema.acces.id}::text`)))
    .where(and(
      eq(schema.acces.origine, "achat"),
      isNull(schema.acces.rembourseLe),
      lte(schema.acces.debut, new Date(maintenant - 15 * jour)),
      gt(schema.acces.debut, new Date(maintenant - 30 * jour)),
      isNull(deja.id),
    ));

  let envoyes = 0;
  for (const { acces: ligne } of lignes) {
    const e = experience(ligne.experience);
    if (!e) continue;
    const { email, prenom } = await coordonnees(ligne.clerkUserId);
    if (!email) continue;
    await envoyerEmail({ a: email, type: "soutien", reference: ligne.id, clerkUserId: ligne.clerkUserId, contenu: emailSoutien({ prenom, experience: e }) });
    envoyes++;
  }
  return envoyes;
}

// Tâche planifiée du matin : rappel quinze jours avant la fin d'un accès acheté, une fois par période.
// La ligne retenue est celle qui porte la fin de l'accès : aucune autre ligne de la même expérience ne va plus loin
// (prolongation déjà payée) ni n'est sans limite (accès offert). Après une prolongation, la nouvelle ligne aura son rappel.
export async function envoyerRappelsFin() {
  const maintenant = Date.now();
  const deja = alias(schema.emails, "deja");
  const autre = alias(schema.acces, "autre");
  const lignes = await db
    .select({ acces: schema.acces })
    .from(schema.acces)
    .leftJoin(deja, and(eq(deja.type, "rappel_fin"), eq(deja.reference, sql`${schema.acces.id}::text`)))
    .where(and(
      inArray(schema.acces.origine, ["achat", "renouvellement"]),
      isNull(schema.acces.rembourseLe),
      gt(schema.acces.fin, new Date(maintenant)),
      lte(schema.acces.fin, new Date(maintenant + 15 * jour)),
      isNull(deja.id),
      notExists(db.select({ id: autre.id }).from(autre).where(and(
        eq(autre.clerkUserId, schema.acces.clerkUserId),
        eq(autre.experience, schema.acces.experience),
        isNull(autre.rembourseLe),
        or(isNull(autre.fin), gt(autre.fin, schema.acces.fin)),
      ))),
    ));

  let envoyes = 0;
  for (const { acces: ligne } of lignes) {
    const e = experience(ligne.experience);
    if (!e || !ligne.fin) continue;
    const { email, prenom } = await coordonnees(ligne.clerkUserId);
    if (!email) continue;
    await envoyerEmail({ a: email, type: "rappel_fin", reference: ligne.id, clerkUserId: ligne.clerkUserId, contenu: emailRappelFin({ prenom, experience: e, fin: ligne.fin }) });
    envoyes++;
  }
  return envoyes;
}

// Tâche planifiée du matin : e-mail d'ouverture pour les achats et prolongations payés sans renonciation au droit de
// rétractation, une fois le délai de 14 jours écoulé (la ligne commence alors). Seulement si l'expérience était fermée
// juste avant : aucune autre ligne ne couvrait ce moment (une prolongation qui suit un accès en cours n'ouvre rien).
// Fenêtre de 30 jours, comme pour le soutien.
export async function envoyerOuvertures() {
  const maintenant = Date.now();
  const deja = alias(schema.emails, "deja");
  const autre = alias(schema.acces, "autre");
  const lignes = await db
    .select({ acces: schema.acces })
    .from(schema.acces)
    .leftJoin(deja, and(eq(deja.type, "ouverture"), eq(deja.reference, sql`${schema.acces.id}::text`)))
    .where(and(
      inArray(schema.acces.origine, ["achat", "renouvellement"]),
      isNotNull(schema.acces.stripeSessionId),
      isNull(schema.acces.renonciationLe),
      isNull(schema.acces.rembourseLe),
      lte(schema.acces.debut, new Date(maintenant)),
      gt(schema.acces.debut, new Date(maintenant - 30 * jour)),
      isNull(deja.id),
      notExists(db.select({ id: autre.id }).from(autre).where(and(
        eq(autre.clerkUserId, schema.acces.clerkUserId),
        eq(autre.experience, schema.acces.experience),
        ne(autre.id, schema.acces.id),
        isNull(autre.rembourseLe),
        lt(autre.debut, schema.acces.debut),
        or(isNull(autre.fin), gte(autre.fin, schema.acces.debut)),
      ))),
    ));

  let envoyes = 0;
  for (const { acces: ligne } of lignes) {
    const e = experience(ligne.experience);
    if (!e || !ligne.fin) continue;
    const { email, prenom } = await coordonnees(ligne.clerkUserId);
    if (!email) continue;
    await envoyerEmail({ a: email, type: "ouverture", reference: ligne.id, clerkUserId: ligne.clerkUserId, contenu: emailOuverture({ prenom, experience: e, fin: ligne.fin }) });
    envoyes++;
  }
  return envoyes;
}
