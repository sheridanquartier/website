/**
 * Zentrale Bildquellen der drei öffentlichen Wohnprojekte.
 *
 * Alle hier referenzierten Dateien sind vom Auftraggeber am 2026-12-03 zur
 * Verwendung freigegebene, optimierte AVIF-Derivate unter
 * `public/images/redesign/`. Die hochauflösenden Originale verbleiben lokal in
 * `Bilder/redesign-sources/` und werden weder importiert noch ausgeliefert.
 *
 * Die Bildtexte beschreiben ausschließlich visuell geprüfte Motive. Sie treffen
 * keine Aussagen über nicht dokumentierte Personen, Ereignisse oder Termine.
 */

export type ProjectKey = 'sheridan-junia' | 'wagnisshare' | 'wogenau'

export interface ProjectImage {
  src: string
  alt: string
  /** Sichtbare Kennzeichnung, z. B. für Architekturvisualisierungen. */
  label?: string
}

export interface ProjectAssetSet {
  hero: ProjectImage
  card: ProjectImage
  gallery: ProjectImage[]
}

export const projectAssets: Record<ProjectKey, ProjectAssetSet> = {
  'sheridan-junia': {
    hero: {
      src: '/images/redesign/sheridan-junia/sheridan-park-junia-abendansicht.avif',
      alt: 'Die Holzbauten von Sheridan Park & Junia mit beleuchteten Balkonen in der Abenddämmerung',
    },
    card: {
      src: '/images/redesign/sheridan-junia/sheridan-park-junia-abendansicht.avif',
      alt: 'Die Holzbauten von Sheridan Park & Junia mit beleuchteten Balkonen in der Abenddämmerung',
    },
    gallery: [
      {
        src: '/images/redesign/sheridan-junia/sheridan-park-junia-abendansicht.avif',
        alt: 'Die Holzbauten von Sheridan Park & Junia mit beleuchteten Balkonen in der Abenddämmerung',
      },
      {
        src: '/images/redesign/sheridan-junia/sheridan-park-junia-balkonfassade.avif',
        alt: 'Eckansicht eines Holzbaus von Sheridan Park & Junia mit vorspringenden Balkonen und einem Laubbaum im Vordergrund',
      },
      {
        src: '/images/redesign/sheridan-junia/sheridan-park-junia-innenhof.avif',
        alt: 'Durchgang in den Innenhof von Sheridan Park & Junia mit gepflastertem Weg, Holzpavillon und jungem Baum',
      },
      {
        src: '/images/redesign/sheridan-junia/sheridan-park-junia-balkone.avif',
        alt: 'Gestapelte Balkone an der Holzfassade von Sheridan Park & Junia mit bepflanzten Blumenkästen',
      },
      {
        src: '/images/redesign/sheridan-junia/sheridan-park-junia-fenster-herbst.avif',
        alt: 'Holzfassade von Sheridan Park & Junia mit gelb gerahmten Fenstern, eingerahmt von herbstlichem Laub',
      },
      {
        src: '/images/redesign/sheridan-junia/sheridan-park-junia-hof-abend.avif',
        alt: 'Abendlicher Innenhof von Sheridan Park & Junia mit Holzlamellen, beleuchtetem Durchgang und Pflastersteinen',
      },
    ],
  },
  wagnisshare: {
    hero: {
      src: '/images/redesign/wagnisshare/wagnisshare-abend-wohnhof.avif',
      alt: 'wagnisSHARE am Abend: Holzgebäude mit beleuchteten Balkonen, davor eine bepflanzte Gemeinschaftsfläche mit Feuerstelle',
    },
    card: {
      src: '/images/redesign/wagnisshare/wagnisshare-abend-wohnhof.avif',
      alt: 'wagnisSHARE am Abend: Holzgebäude mit beleuchteten Balkonen, davor eine bepflanzte Gemeinschaftsfläche mit Feuerstelle',
    },
    gallery: [
      {
        src: '/images/redesign/wagnisshare/wagnisshare-abend-wohnhof.avif',
        alt: 'wagnisSHARE am Abend: Holzgebäude mit beleuchteten Balkonen, davor eine bepflanzte Gemeinschaftsfläche mit Feuerstelle',
      },
      {
        src: '/images/redesign/wagnisshare/wagnisshare-fassade-balkone.avif',
        alt: 'Holzfassade von wagnisSHARE mit Balkonen, Markisen und bepflanzten Vorgärten',
      },
      {
        src: '/images/redesign/wagnisshare/wagnisshare-dachgarten-hochbeete.avif',
        alt: 'Dachgarten von wagnisSHARE mit Hochbeeten aus Cortenstahl und Personen bei der Gartenarbeit',
      },
      {
        src: '/images/redesign/wagnisshare/wagnisshare-eingang-fahrrad.avif',
        alt: 'Eingangsbereich von wagnisSHARE mit rundem Holzvordach, Fahrradständern und beleuchtetem Weg in der Abenddämmerung',
      },
      {
        src: '/images/redesign/wagnisshare/wagnisshare-kueche.avif',
        alt: 'Küche in einer Wohnung von wagnisSHARE mit hellen Schränken, Holzdecke und Esstisch',
      },
      {
        src: '/images/redesign/wagnisshare/wagnisshare-dachterrasse.avif',
        alt: 'Dachterrasse von wagnisSHARE mit Sonnenschirmen, Sitzplätzen und bepflanzten Hochbeeten',
      },
      {
        src: '/images/redesign/wagnisshare/wagnisshare-luftbild-quartier.avif',
        alt: 'Schrägluftbild von wagnisSHARE mit den drei Holzgebäuden, Dachterrassen und der umgebenden Nachbarschaft',
      },
      {
        src: '/images/redesign/wagnisshare/wagnisshare-dachpergola.avif',
        alt: 'Dachterrasse von wagnisSHARE mit Holzpergola, Hochbeeten und Sitzgelegenheiten',
      },
    ],
  },
  wogenau: {
    hero: {
      src: '/images/redesign/wogenau/wogenau-visualisierung-ansicht.avif',
      alt: 'Architekturvisualisierung von WOGENAU: viergeschossiger Holzbau mit begrüntem Vorplatz und gemeinschaftlichem Salon',
      label: 'Visualisierung',
    },
    card: {
      src: '/images/redesign/wogenau/wogenau-visualisierung-ansicht.avif',
      alt: 'Architekturvisualisierung von WOGENAU: viergeschossiger Holzbau mit begrüntem Vorplatz und gemeinschaftlichem Salon',
      label: 'Visualisierung',
    },
    gallery: [
      {
        src: '/images/redesign/wogenau/wogenau-herbstansicht.avif',
        alt: 'WOGENAU im Herbst: Wohngebäude mit rot-weiß gestreifter Fassade hinter Bäumen und einer Betonmauer',
      },
      {
        src: '/images/redesign/wogenau/wogenau-innenhof-treppen.avif',
        alt: 'Innenhof von WOGENAU mit offenen Treppen, Metallgeländern und roten Wohnungstüren',
      },
      {
        src: '/images/redesign/wogenau/wogenau-fassade-eingang.avif',
        alt: 'Eingangsbereich von WOGENAU mit rot-weiß gestreifter Fassade und Umzugskartons auf dem Vorplatz',
      },
      {
        src: '/images/redesign/wogenau/wogenau-treppenhaus.avif',
        alt: 'Treppenhaus von WOGENAU mit hellen Wänden, Holzfußboden und weißen Geländern',
      },
      {
        src: '/images/redesign/wogenau/wogenau-wohnraum.avif',
        alt: 'Leerer Wohnraum von WOGENAU mit Holzdecke und geöffneten Fenstertüren zum Balkon',
      },
      {
        src: '/images/redesign/wogenau/wogenau-balkon.avif',
        alt: 'Balkon von WOGENAU mit Holzdecke, Vorhang und Blick ins Grüne',
      },
    ],
  },
}
