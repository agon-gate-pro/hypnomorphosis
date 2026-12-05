// Nettoyage des données de test avant le lancement : accès (table `acces`) et journal des e-mails (table `emails`)
// créés avant une date, c'est-à-dire du temps de l'instance Clerk de développement, dont les comptes n'existent pas
// en production. Compte d'abord, n'efface qu'avec --yes. Faire une sauvegarde de la base juste avant (branche Neon
// `sauvegarde-avant-prod-AAAA-MM-JJ`, voir docs/AVANCEMENT.md, check-list de mise en production).
// Lit DATABASE_URL_UNPOOLED dans .env.local sans l'afficher : agit sur la base de ce fichier (une seule base pour tous
// les environnements jusqu'au lancement).
//   node outils/nettoyage-lancement.cjs 2026-11-17          compte ce qui a été créé avant le 17 novembre 2026
//   node outils/nettoyage-lancement.cjs 2026-11-17 --yes    l'efface
//   node outils/nettoyage-lancement.cjs 2026-12-02T18:00Z    avant 18 h 00 UTC le 2 décembre
const fs = require("fs");
const { Client } = require("pg");

const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]),
);
if (!env.DATABASE_URL_UNPOOLED) throw new Error("DATABASE_URL_UNPOOLED absent de .env.local");

(async () => {
  const [dateTexte, confirmation] = process.argv.slice(2);
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?Z)?$/.test(dateTexte ?? ""))
    return console.log("usage : node outils/nettoyage-lancement.cjs AAAA-MM-JJ[THH:MMZ] [--yes]");
  // date seule : minuit à Paris (UTC+1 en hiver, +2 en été : la marge d'une heure ne gêne pas pour des données de test) ;
  // date et heure UTC (ex. 2026-12-02T18:00Z) quand des comptes de production ont été créés le même jour que des tests
  const avant = new Date(dateTexte.includes("T") ? dateTexte : `${dateTexte}T00:00:00+01:00`);

  const base = new Client({ connectionString: env.DATABASE_URL_UNPOOLED.replace(/sslmode=(require|prefer|verify-ca)\b/, "sslmode=verify-full") });
  await base.connect();
  try {
    const acces = await base.query(
      "select origine, count(*)::int as n, count(distinct clerk_user_id)::int as comptes from acces where cree_le < $1 group by origine order by origine",
      [avant],
    );
    const emails = await base.query("select type, count(*)::int as n from emails where cree_le < $1 group by type order by type", [avant]);
    console.log(`Créé avant le ${dateTexte} :`);
    console.log("  accès :", acces.rows.length ? acces.rows.map((r) => `${r.n} ${r.origine} (${r.comptes} compte(s))`).join(", ") : "aucun");
    console.log("  e-mails :", emails.rows.length ? emails.rows.map((r) => `${r.n} ${r.type}`).join(", ") : "aucun");
    const achats = acces.rows.filter((r) => r.origine !== "offert").reduce((t, r) => t + r.n, 0);
    if (achats) console.log(`  attention : ${achats} achat(s) ou prolongation(s) payé(s) dans le lot. Vérifier dans Stripe qu'il s'agit de paiements de test.`);

    if (confirmation !== "--yes") return console.log("Rien n'est effacé. Relancer avec --yes pour effacer.");
    await base.query("begin");
    const a = await base.query("delete from acces where cree_le < $1", [avant]);
    const e = await base.query("delete from emails where cree_le < $1", [avant]);
    await base.query("commit");
    console.log(`Effacé : ${a.rowCount} accès, ${e.rowCount} e-mails.`);
  } catch (erreur) {
    await base.query("rollback").catch(() => {});
    throw erreur;
  } finally {
    await base.end();
  }
})();
