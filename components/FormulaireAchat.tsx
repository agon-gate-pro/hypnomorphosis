"use client";

import { useActionState, useId, useState } from "react";
import Link from "next/link";
import type { EtatAchat } from "@/app/experiences/[slug]/actions";

// Bouton d'achat d'une fiche, ou de prolongation (Mon espace). La case confirme aussi la majorité (public adulte). La case (CGV et renonciation au droit de rétractation, texte de la spécification) n'est
// jamais cochée d'avance, et le bouton reste inactif tant qu'elle ne l'est pas ; l'action serveur la revérifie.
// Une seule fois par page (bas de la fiche, ou page de prolongation) ; useId garde un identifiant unique.
export default function FormulaireAchat({ action, prix, libelle = "Acheter cette expérience" }: { action: (etat: EtatAchat, donnees: FormData) => Promise<EtatAchat>; prix: string; libelle?: string }) {
  const [etat, envoyer, enCours] = useActionState(action, {});
  const [accord, setAccord] = useState(false);
  const id = useId();

  return (
    <form className="fiche-achat" action={envoyer}>
      <span className="prix">{prix}</span>
      <button className="btn btn-plein" type="submit" disabled={!accord || enCours}>{enCours ? "Un instant…" : libelle}</button>
      {/* ligne à part : la case passe toujours sous le prix et le bouton */}
      <div className="renonciation-ligne">
      <label className="renonciation" htmlFor={`${id}-renonciation`}>
        <input id={`${id}-renonciation`} type="checkbox" name="renonciation" value="oui" checked={accord} onChange={(e) => setAccord(e.target.checked)} />
        <span>
          J’ai 18 ans ou plus, j’accepte les <Link href="/cgv" target="_blank">conditions générales de vente</Link>. Je demande l’accès immédiat à mon
          expérience et je reconnais perdre mon droit de rétractation dès cet accès.
        </span>
      </label>
      </div>
      {etat.erreur && <p className="achat-erreur" role="alert">{etat.erreur}</p>}
    </form>
  );
}
