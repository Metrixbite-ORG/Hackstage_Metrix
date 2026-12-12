import { notFound } from "next/navigation";
import { t } from "@/lib/i18n";
import { Notice } from "@/components/shared";

const DOCS = {
  terms: {
    title: t.legal.terms,
    sections: [
      ["Despre RISE", "RISE este o platformă care facilitează descoperirea și colaborarea dintre artiști, clienți și organizații din industria divertismentului. RISE nu este parte în contractele încheiate între utilizatori."],
      ["Conturi", "Un singur cont personal poate activa capabilități de talent sau poate administra organizații. Tranzacțiile comerciale și participarea la licențiere sunt rezervate persoanelor de cel puțin 18 ani."],
      ["Conținut", "Utilizatorii își păstrează drepturile asupra conținutului încărcat. Publicarea unei lucrări pe RISE nu acordă nimănui drepturi de utilizare comercială."],
      ["Plăți", "În versiunea actuală, plățile online nu sunt active. Termenii financiari se stabilesc direct între părți. Comisioanele afișate sunt orientative."],
      ["Inteligență artificială", "Funcțiile AI oferă sugestii pe care utilizatorul le verifică înainte de publicare. AI-ul nu ia decizii de angajare și nu trimite mesaje sau oferte în numele utilizatorilor."],
    ],
  },
  privacy: {
    title: t.legal.privacy,
    sections: [
      ["Date colectate", "Nume, adresă de e-mail, informațiile de profil pe care alegi să le completezi și conținutul încărcat."],
      ["Vizibilitate", "Adresa de e-mail și datele de contact nu sunt afișate public. Poți controla ce secțiuni ale profilului de talent sunt publice."],
      ["Procesare AI", "Când folosești funcții AI, textul introdus și informațiile publice relevante ale profilului pot fi trimise unui furnizor AI configurat, fără date private inutile."],
      ["Drepturile tale", "Poți solicita accesul, corectarea sau ștergerea datelor tale. Procedurile complete vor fi detaliate înainte de lansarea comercială."],
    ],
  },
} as const;

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const d = DOCS[doc as keyof typeof DOCS];
  if (!d) notFound();
  return (
    <div className="container-page max-w-3xl py-14">
      <h1 className="text-3xl font-extrabold tracking-tight">{d.title}</h1>
      <Notice tone="warning" className="mt-6">
        {t.legal.draftNotice}
      </Notice>
      <div className="mt-8 space-y-6">
        {d.sections.map(([h, body]) => (
          <section key={h}>
            <h2 className="font-bold">{h}</h2>
            <p className="mt-1 leading-relaxed text-ink-soft">{body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
