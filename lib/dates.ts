// Dates affichées sur le site et dans les e-mails : « 14 novembre 2027 », à l'heure de Paris
export const dateLongue = (d: Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(d);

const fuseau = "Europe/Paris"; // même heure que Madrid (société) et que la France

// Minuit (heure de Paris) du jour donné, en tenant compte de l'heure d'été
function minuitParis(annee: number, mois: number, jour: number): Date {
  const approche = Date.UTC(annee, mois - 1, jour);
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: fuseau, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(new Date(approche))
      .map((x) => [x.type, Number(x.value)]),
  );
  const ecart = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - approche;
  return new Date(approche - ecart);
}

// Fin du délai légal de rétractation de 14 jours d'un contrat conclu à la date donnée : le jour de la conclusion ne
// compte pas et le délai court jusqu'à la fin du 14e jour (art. L221-19 du Code de la consommation, art. 9 de la directive
// 2011/83/UE, art. 104 du TRLGDCU espagnol). Renvoie minuit au début du 15e jour, heure de Paris : le moment où un
// contenu acheté sans renonciation peut s'ouvrir.
export function finDelaiRetractation(conclusion: Date): Date {
  const [annee, mois, jour] = new Intl.DateTimeFormat("en-CA", { timeZone: fuseau, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(conclusion)
    .split("-")
    .map(Number);
  return minuitParis(annee, mois, jour + 15);
}
