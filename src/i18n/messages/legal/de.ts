import type { LegalContent } from ".";

export const legal: LegalContent = {
  privacy: {
    title: "Datenschutzerklärung",
    description: "Was ProofQR über Kontoinhaber und über Personen erhebt, die einen Code scannen, wozu, wie lange und wie du deine Rechte ausübst.",
    intro:
      "ProofQR erstellt QR-Codes. Diese Erklärung beschreibt, was wir erheben, warum, wie lange wir es aufbewahren, wer es für uns verarbeitet und wie du deine Rechte ausübst. Sie gilt für zwei Gruppen: Kontoinhaber und Personen, die einen mit ProofQR erstellten Code scannen.",
    sections: [
      {
        id: "accounts",
        heading: "Wenn du ein Konto hast",
        paragraphs: [
          "Wir speichern deine E-Mail-Adresse, deinen Anzeigenamen, dein Passwort (nur als Einweg-Hash), E-Mail und Kennung deines Google-Kontos, wenn du dich mit Google anmeldest, deine Einstellungen zur Zwei-Schritt-Bestätigung und deine Anmeldesitzungen.",
          "Wir speichern, was du erstellst: deine Codes, wohin sie führen und früher führten, deine gehosteten Seiten und hochgeladenen Dateien, deine Designs, Ordner und Kampagnenangaben sowie ein Protokoll sicherheitsrelevanter Aktionen in deinem Konto.",
          "Wir nutzen das, um den Dienst zu betreiben, dein Konto zu schützen und dir zu antworten. Wir verkaufen nichts davon und nutzen es nicht für Werbung.",
        ],
      },
      {
        id: "scans",
        heading: "Wenn du einen Code scannst",
        paragraphs: [
          "Beim Scan eines dynamischen Codes erfassen wir die Uhrzeit (auf die Minute), Land und Stadt, die unser Netzwerkanbieter aus der Verbindung ableitet, sowie Gerätetyp, Betriebssystem und Browser aus einem gekürzten User-Agent.",
          "Wir speichern nie deine IP-Adresse, deinen genauen Standort oder die Seite, von der du kommst. Um eindeutige Scans zu zählen, speichern wir einen schlüsselbasierten Hash deiner Netzwerkadresse; der Schlüssel wechselt täglich und wird nach zwei Tagen gelöscht, danach lässt sich der Hash nicht mehr auf dich zurückführen.",
          "Wenn du auf einer gehosteten Seite ein Formular absendest (Feedback oder Bewertung), speichern wir deinen Text, mit deinem Namen und deiner E-Mail, falls du sie angibst, für den Inhaber des Codes und 30 Tage lang einen schlüsselbasierten Hash deiner Netzwerkadresse, um Missbrauch zu begrenzen.",
        ],
      },
      {
        id: "visits",
        heading: "Wenn du unsere Website besuchst",
        paragraphs: [
          "Unsere öffentlichen Seiten (Startseite, Preise, Richtlinien und Ähnliches) zählen Besuche als anonyme Tagessummen pro Seite. Übertragen wird nur die Adresse der Seite, ohne ihre Abfrage; es wird kein Cookie gesetzt, keine IP-Adresse und keine Gerätekennung gespeichert, und Bots werden ignoriert. Sendet dein Browser Do Not Track oder Global Privacy Control, wird nichts gezählt.",
        ],
      },
      {
        id: "retention",
        heading: "Wie lange wir Daten aufbewahren",
        paragraphs: [
          "Einzelne Scans werden nach 13 Monaten gelöscht; Tagessummen und Städtezahlen bleiben, solange der Code besteht.",
          "Formulareingaben werden nach 24 Monaten gelöscht. Meldungen behalten den Netzwerk-Hash der meldenden Person bis 30 Tage nach ihrer Bearbeitung.",
          "Wenn du dein Konto löschst, enden deine Sitzungen sofort, deine Codes funktionieren nicht mehr und deine personenbezogenen Daten werden nach 30 Tagen gelöscht.",
        ],
      },
      {
        id: "processors",
        heading: "Wer Daten für uns verarbeitet",
        paragraphs: [
          "Cloudflare leitet unseren Datenverkehr, speichert hochgeladene Dateien, prüft Formulare auf Bots (Turnstile) und schützt unsere Verwaltungswerkzeuge. Ein E-Mail-Anbieter versendet unsere E-Mails. Google stellt die Anmeldung mit Google bereit und prüft Ziele mit Safe Browsing. Sobald es kostenpflichtige Tarife gibt, wickelt Stripe Zahlungen ab; vollständige Kartennummern sehen wir nie.",
          "Unsere Server und diese Anbieter können Daten außerhalb Vietnams speichern und verarbeiten. Wir wählen Anbieter, die sie auf einem mit unserem vergleichbaren Niveau schützen.",
        ],
      },
      {
        id: "cookies",
        heading: "Cookies und Browserspeicher",
        paragraphs: [
          "Wir setzen nur Cookies, die die Website zum Funktionieren braucht: eines, das dich angemeldet hält, kurzlebige für die Zwei-Schritt-Bestätigung und die Anmeldung mit Google sowie die Cookies, die unser Sicherheitsanbieter zum Schutz von Formularen setzt. Es gibt keine Werbe- oder Tracking-Cookies.",
          "Dein Browser merkt sich außerdem, dass du unseren Cookie-Hinweis gesehen hast, auf Wunsch die E-Mail deiner letzten Anmeldung und angefangene Arbeit beim Erstellen eines Codes. Das bleibt auf deinem Gerät.",
        ],
      },
      {
        id: "rights",
        heading: "Deine Rechte",
        paragraphs: [
          "Du kannst deine Daten im Konto einsehen und berichtigen, dein Konto jederzeit in den Einstellungen löschen und von uns eine Kopie deiner Daten, eine Berichtigung, eine Löschung oder eine Einschränkung der Verarbeitung verlangen.",
          "Schreib an {email}. Du kannst dich außerdem bei der Datenschutzbehörde deines Wohnorts beschweren.",
        ],
      },
      {
        id: "changes",
        heading: "Änderungen",
        paragraphs: [
          "Das Datum oben zeigt die geltende Fassung. Bei wesentlichen Änderungen informieren wir Kontoinhaber, bevor sie gelten.",
        ],
      },
    ],
  },
  terms: {
    title: "Nutzungsbedingungen",
    description: "Die Regeln für ProofQR: worauf du verlinken darfst, was wir bei Missbrauch tun dürfen und die Grenzen unserer Haftung.",
    intro:
      "Diese Bedingungen gelten, wenn du ProofQR nutzt, mit oder ohne Konto. Mit dem Erstellen eines Kontos oder dem Fortfahren mit Google akzeptierst du sie.",
    sections: [
      {
        id: "service",
        heading: "Der Dienst",
        paragraphs: [
          "ProofQR erstellt statische QR-Codes, die ohne uns funktionieren, sowie dynamische Codes und gehostete Seiten, die über unsere Server laufen, damit du sie nach dem Druck ändern und ihre Scans sehen kannst.",
        ],
      },
      {
        id: "account",
        heading: "Dein Konto",
        paragraphs: [
          "Gib eine echte E-Mail-Adresse an und schütze deine Anmeldedaten. Du bist für alles verantwortlich, was in deinem Konto geschieht. Sag uns sofort Bescheid, wenn du glaubst, dass jemand anderes Zugriff hat.",
        ],
      },
      {
        id: "use",
        heading: "Was du nicht tun darfst",
        paragraphs: [
          "Nutze ProofQR für nichts Rechtswidriges, Irreführendes oder Schädliches: kein Phishing, keine Schadsoftware, keine Betrugsmaschen, keine gefälschten Anmelde- oder Zahlungsseiten, keine Inhalte, die Rechte anderer verletzen oder in Vietnam bzw. dort, wo sie gezeigt werden, rechtswidrig sind.",
          "Versuche nicht, den Dienst zu stören, zu überlasten oder seine Grenzen und Schutzmaßnahmen zu umgehen.",
        ],
      },
      {
        id: "enforcement",
        heading: "Was wir tun dürfen",
        paragraphs: [
          "Wir prüfen Ziele mit Google Safe Browsing, und jeder kann einen Code melden. Wir dürfen einen Code oder eine Seite ohne Vorankündigung sperren, wenn sie gegen diese Bedingungen verstoßen oder Menschen gefährden; ein gesperrter Code zeigt einen Hinweis statt seines Ziels.",
          "Fordert uns eine zuständige Behörde auf, rechtswidrige Inhalte zu entfernen, handeln wir, in der Regel innerhalb von 24 Stunden. Wir dürfen Konten schließen, die wiederholt oder schwer gegen diese Bedingungen verstoßen.",
        ],
      },
      {
        id: "content",
        heading: "Deine Inhalte",
        paragraphs: [
          "Was du hochlädst und schreibst, bleibt deins. Du erlaubst uns, es zu speichern, den Personen zu zeigen, die deine Codes scannen, und es zu verarbeiten, soweit es für den Dienst nötig ist. Du bestätigst, dass du es nutzen darfst.",
        ],
      },
      {
        id: "warranty",
        heading: "Keine Gewährleistung, begrenzte Haftung",
        paragraphs: [
          "Wir arbeiten daran, dass ProofQR verfügbar ist und deine Codes funktionieren, stellen den Dienst aber so bereit, wie er ist, ohne Garantien. Prüfe jeden Code vor dem Druck.",
          "Soweit gesetzlich zulässig, haften wir nicht für mittelbare Schäden, entgangenen Gewinn oder Druckkosten, und unsere Gesamthaftung ist auf das begrenzt, was du uns in den letzten zwölf Monaten gezahlt hast.",
        ],
      },
      {
        id: "changes",
        heading: "Änderungen und anwendbares Recht",
        paragraphs: [
          "Wir können diese Bedingungen ändern; bei wesentlichen Änderungen informieren wir Kontoinhaber, bevor sie gelten. Es gilt das Recht Vietnams.",
        ],
      },
      {
        id: "trademark",
        heading: "Marke",
        paragraphs: ["QR Code ist eine eingetragene Marke der DENSO WAVE INCORPORATED."],
      },
    ],
  },
};
