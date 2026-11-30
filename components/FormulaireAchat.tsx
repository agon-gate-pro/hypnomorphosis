"use client";

import { useActionState, useId, useState } from "react";
import Link from "next/link";
import type { EtatAchat } from "@/app/experiences/[slug]/actions";

// Bouton d'achat d'une fiche, ou de prolongation. Deux cases, jamais cochées d'avance :
// - majorité et CGV, obligatoire : le bouton reste inactif tant qu'elle ne l'est pas ;
// - accès immédiat et perte du droit de rétractation, facultative. Non cochée, un avertissement prévient que
//   l'expérience ne s'ouvrira qu'à la fin du délai légal de 14 jours (lib/achats.ts).
// L'action serveur revérifie les deux. Une seule fois par page (bas de la fiche, ou page de prolongation) ; useId garde
// des identifiants uniques.
export default function FormulaireAchat({ action, prix, libelle = "Acheter cette expérience" }: { action: (etat: EtatAchat, donnees: FormData) => Promise<EtatAchat>; prix: string; libelle?: string }) {
  const [etat, envoyer, enCours] = useActionState(action, {});
  const [cgv, setCgv] = useState(false);
  const [renonciation, setRenonciation] = useState(false);
  const id = useId();

  return (
    <form className="fiche-achat" action={envoyer}>
      <span className="prix">{prix}</span>
      <button className="btn btn-plein" type="submit" disabled={!cgv || enCours}>{enCours ? "Un instant…" : libelle}</button>
      {/* ligne à part : les cases passent toujours sous le prix et le bouton */}
      <div className="renonciation-ligne">
        <div className="achat-cases">
          <label className="renonciation" htmlFor={`${id}-cgv`}>
            <input id={`${id}-cgv`} type="checkbox" name="cgv" value="oui" checked={cgv} onChange={(e) => setCgv(e.target.checked)} />
            <span>
              J’ai 18 ans ou plus et j’accepte les <Link href="/cgv" target="_blank">conditions générales de vente</Link>.
            </span>
          </label>
          <label className="renonciation" htmlFor={`${id}-renonciation`}>
            <input id={`${id}-renonciation`} type="checkbox" name="renonciation" value="oui" checked={renonciation} onChange={(e) => setRenonciation(e.target.checked)} aria-describedby={`${id}-delai`} />
            <span>
              Je souhaite accéder à mon expérience dès mon paiement validé. Je demande donc l’exécution immédiate du contrat et je
              reconnais perdre mon droit de rétractation dès cet accès.
            </span>
          </label>
          {/* toujours dans la page pour les lecteurs d'écran (aria-describedby), affiché seulement sans la case */}
          <p id={`${id}-delai`} className="achat-delai" role="status" hidden={renonciation}>
            Sans cette case, vous gardez votre droit de rétractation de 14 jours : votre expérience ne s’ouvrira dans votre
            espace qu’à la fin de ce délai légal, soit 14 jours après votre paiement.
          </p>
        </div>
      </div>
      {etat.erreur && <p className="achat-erreur" role="alert">{etat.erreur}</p>}
    </form>
  );
}
