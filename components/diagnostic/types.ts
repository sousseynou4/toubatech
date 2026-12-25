export type DeviceType = 'smartphone' | 'tablette' | 'pc-portable' | 'console' | 'autre';

// Les clés sont celles de la base et de lib/validation.ts ; seuls les libellés peuvent changer ici.
export const DEVICE_OPTIONS: { key: DeviceType; label: string }[] = [
  { key: 'smartphone', label: 'Téléphone' },
  { key: 'tablette', label: 'Tablette' },
  { key: 'pc-portable', label: 'PC portable' },
  { key: 'console', label: 'Console' },
  { key: 'autre', label: 'Autre' },
];

// Brand catalogue per device type — extend over time
export const BRAND_CATALOG: Record<DeviceType, string[]> = {
  smartphone: ['Apple', 'Samsung', 'Google', 'Xiaomi', 'OnePlus', 'Huawei', 'Sony', 'Honor', 'Oppo', 'Autre'],
  tablette: ['Apple', 'Samsung', 'Lenovo', 'Microsoft', 'Huawei', 'Autre'],
  'pc-portable': ['Apple', 'Dell', 'HP', 'Lenovo', 'Asus', 'Acer', 'MSI', 'Microsoft', 'Razer', 'Autre'],
  console: ['Nintendo', 'Sony', 'Microsoft', 'Steam Deck', 'Autre'],
  autre: ['Autre'],
};

export const PROBLEM_OPTIONS = [
  { key: 'ecran', label: 'Écran cassé' },
  { key: 'vitre-arriere', label: 'Vitre arrière cassée' },
  { key: 'batterie', label: 'Batterie faible' },
  { key: 'charge', label: 'Ne charge plus' },
  { key: 'oxydation', label: "Contact avec l'eau" },
  { key: 'micro-soudure', label: 'Carte mère' },
  { key: 'logiciel', label: 'Problème logiciel' },
  { key: 'autre', label: 'Autre panne' },
];

/** Suggestions seulement : le client peut écrire « Bleu Pacifique ». */
export const COLORS = ['Noir', 'Blanc', 'Bleu', 'Rouge', 'Vert', 'Rose', 'Violet', 'Jaune', 'Or', 'Argent', 'Gris', 'Titane'];

export const INCIDENT_OPTIONS = [
  { key: 'aucun', label: 'Rien de particulier' },
  { key: 'chute', label: 'Une chute' },
  { key: 'eau', label: 'Un contact avec un liquide' },
  { key: 'reparation-anterieure', label: 'Une réparation déjà tentée' },
];

export const PICKUP_OPTIONS = [
  { key: 'domicile', label: 'Chez moi' },
  { key: 'siege', label: "À l'atelier de Lorient" },
  { key: 'point-relais', label: 'À distance, par colis' },
];
